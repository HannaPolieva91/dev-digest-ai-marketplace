#!/usr/bin/env python3
"""Summarise Claude Code session journals for a workflow retrospective.

Reads <session>.jsonl and <session>/subagents/**/agent-*.jsonl. Read-only, standard library only.
Derived from analyze_journals.py in ai-agentic-engineering-neo/dev-digest (MIT, (c) 2026 Ivan Lapa).

One API call is written to the journal as several lines (one per content block) that repeat the same
usage. Usage is therefore counted once per message id; adding up every line inflates the totals.
"""
import argparse
import json
import os
import re
import sys
from collections import Counter
from datetime import datetime
from pathlib import Path

TOKENS = ("input", "output", "cache_read", "cache_write")
USAGE_KEYS = {
    "input": "input_tokens",
    "output": "output_tokens",
    "cache_read": "cache_read_input_tokens",
    "cache_write": "cache_creation_input_tokens",
}


def parse_time(value):
    try:
        return datetime.fromisoformat(value.replace("Z", "+00:00"))
    except (AttributeError, ValueError):
        return None


def config_dir():
    return Path(os.environ.get("CLAUDE_CONFIG_DIR") or Path.home() / ".claude")


def find_session(project, session):
    """Locate a journal by path, by id, or the newest one of a project."""
    direct = Path(session).expanduser()
    if direct.suffix == ".jsonl":
        return direct if direct.is_file() else None
    root = config_dir() / "projects"
    if session != "latest":
        if not re.fullmatch(r"[\w-]+", session):
            return None
        return next(iter(sorted(root.glob(f"*/{session}.jsonl"))), None)
    slug = re.sub(r"[^A-Za-z0-9]", "-", str(Path(project).expanduser().resolve()))
    journals = sorted((root / slug).glob("*.jsonl"), key=lambda p: p.stat().st_mtime)
    return journals[-1] if journals else None


def read_meta(path):
    try:
        return json.loads(path.with_suffix(".meta.json").read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}


def analyse(path, name, depth):
    usage, models, tools, reads, skills = {}, {}, {}, Counter(), Counter()
    first = last = None
    with path.open(encoding="utf-8", errors="replace") as handle:
        for number, line in enumerate(handle):
            try:
                entry = json.loads(line)
            except ValueError:
                continue
            if not isinstance(entry, dict):
                continue
            stamp = parse_time(entry.get("timestamp"))
            if stamp:
                first = min(first, stamp) if first else stamp
                last = max(last, stamp) if last else stamp
            message = entry.get("message")
            if entry.get("type") != "assistant" or not isinstance(message, dict):
                continue
            key = message.get("id") or f"line-{number}"
            if message.get("usage"):
                usage[key] = message["usage"]  # the last line of a message has the final numbers
                models[key] = message.get("model") or "unknown"
            for block in message.get("content") or []:
                if not isinstance(block, dict) or block.get("type") != "tool_use":
                    continue
                if block.get("id") in tools:
                    continue
                tools[block.get("id") or f"{key}-{len(tools)}"] = block.get("name")
                arguments = block.get("input") or {}
                if block.get("name") == "Read" and arguments.get("file_path"):
                    reads[arguments["file_path"]] += 1
                if block.get("name") == "Skill" and arguments.get("skill"):
                    skills[arguments["skill"]] += 1

    row = {"agent": name, "depth": depth, "api_calls": len(usage), "tool_calls": len(tools)}
    for token in TOKENS:
        row[token] = sum(u.get(USAGE_KEYS[token]) or 0 for u in usage.values())
    row["models"] = sorted(set(models.values()) - {"<synthetic>"})
    row["tools"] = dict(Counter(tools.values()))
    row["skills"] = dict(skills)
    row["seconds"] = round((last - first).total_seconds(), 1) if first else None
    row["started"] = first.isoformat() if first else None
    row["_calls"] = [(models[k], u) for k, u in usage.items()]
    row["_reads"] = reads
    row["_span"] = (first, last)
    return row


def cost(row, prices):
    """USD, or None when a model has no price: a partial sum would look like a real total."""
    total = 0.0
    for model, usage in row["_calls"]:
        if model == "<synthetic>":
            continue
        price = next((prices[k] for k in sorted(prices, key=len, reverse=True) if k in model), None)
        if price is None:
            return None
        keys = {"input": "in", "output": "out", "cache_read": "cache_read", "cache_write": "cache_write"}
        total += sum((usage.get(USAGE_KEYS[t]) or 0) * price[keys[t]] for t in TOKENS) / 1_000_000
    return round(total, 4)


def summarise(rows, prices):
    total = {key: sum(r[key] for r in rows) for key in (*TOKENS, "api_calls", "tool_calls")}
    prompt = total["input"] + total["cache_read"] + total["cache_write"]
    total["cache_share"] = round(total["cache_read"] / prompt, 3) if prompt else None
    spans = [r["_span"] for r in rows if r["_span"][0]]
    total["wall_seconds"] = (
        round((max(s[1] for s in spans) - min(s[0] for s in spans)).total_seconds(), 1) if spans else None
    )
    total["subagents"] = sum(1 for r in rows if r["depth"] > 0)
    total["nested"] = sum(1 for r in rows if r["depth"] > 1)
    if prices is not None:
        costs = [cost(r, prices) for r in rows]
        for row, value in zip(rows, costs):
            row["cost_usd"] = value
        total["cost_usd"] = None if None in costs else round(sum(costs), 4)
    return total


def repeated(rows, key):
    """Files or skills that more than one agent loaded."""
    owners = Counter(item for r in rows for item in set(r[key]))
    return {item: n for item, n in owners.most_common() if n > 1}


def print_table(rows, total, reads, skills):
    print(f"{'agent':<44}{'calls':>6}{'input':>10}{'c-write':>10}{'c-read':>12}{'output':>9}{'tools':>7}{'secs':>9}")
    for r in rows:
        label = ("  " * r["depth"] + r["agent"])[:43]
        print(f"{label:<44}{r['api_calls']:>6}{r['input']:>10,}{r['cache_write']:>10,}{r['cache_read']:>12,}"
              f"{r['output']:>9,}{r['tool_calls']:>7}{r['seconds'] if r['seconds'] is not None else 'n/a':>9}")
    print(f"{'TOTAL':<44}{total['api_calls']:>6}{total['input']:>10,}{total['cache_write']:>10,}"
          f"{total['cache_read']:>12,}{total['output']:>9,}{total['tool_calls']:>7}{total['wall_seconds'] or 'n/a':>9}")
    print(f"subagents: {total['subagents']} (nested: {total['nested']}) · cache share: {total['cache_share']}"
          f" · cost: {total.get('cost_usd') if total.get('cost_usd') is not None else 'n/a'}")
    for title, items in (("repeated reads", reads), ("repeated skills", skills)):
        if items:
            print(f"{title}: " + ", ".join(f"{name} ×{n}" for name, n in list(items.items())[:10]))


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--project", default=os.getcwd(), help="project directory (default: current)")
    parser.add_argument("--session", default="latest", help="session id, path to a .jsonl, or 'latest'")
    parser.add_argument("--prices", help="JSON file with USD prices per million tokens")
    parser.add_argument("--json", action="store_true")
    args = parser.parse_args()

    session = find_session(args.project, args.session)
    if not session:
        print(f"No journal found for session {args.session!r}", file=sys.stderr)
        return 1
    prices = json.loads(Path(args.prices).read_text(encoding="utf-8")) if args.prices else None

    rows = [analyse(session, "main session", 0)]
    for path in sorted((session.with_suffix("") / "subagents").rglob("agent-*.jsonl")):
        meta = read_meta(path)
        rows.append(analyse(path, meta.get("agentType") or path.stem, meta.get("spawnDepth") or 1))
    rows[1:] = sorted(rows[1:], key=lambda r: r["started"] or "")
    total = summarise(rows, prices)
    reads, skills = repeated(rows, "_reads"), repeated(rows, "skills")

    if args.json:
        public = [{k: v for k, v in r.items() if not k.startswith("_")} for r in rows]
        print(json.dumps({"session": session.stem, "agents": public, "total": total,
                          "repeated_reads": reads, "repeated_skills": skills}, indent=2))
    else:
        print_table(rows, total, reads, skills)
    return 0


if __name__ == "__main__":
    sys.exit(main())
