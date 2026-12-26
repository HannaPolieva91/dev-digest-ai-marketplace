# Research Tools

One read-only agent, `research-tools:researcher`. It finds a fact in the repository or on the public
web and returns it with evidence: `file:line` or a URL. What it cannot confirm goes to a "Not found"
section.

## Install

```bash
claude plugin marketplace add HannaPolieva91/dev-digest-ai-marketplace --scope project
claude plugin install research-tools@dev-digest-ai-marketplace --scope project
```

## Use

Ask for it by name, or let another workflow send it one question:

> Use research-tools:researcher to find where request timeouts are configured.

If the question is unclear, it returns "Clarification needed" instead of guessing.

## Limits

It cannot edit files or run commands. It is told not to put code, secrets or internal names into a
web query. That is an instruction, not a technical barrier: if your policy forbids web access, deny
`WebSearch` and `WebFetch` in your settings.

## Owner and licence

Owner: [@HannaPolieva91](https://github.com/HannaPolieva91). MIT.
