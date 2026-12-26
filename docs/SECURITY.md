# Security

A plugin runs with the permissions of the person who installed it. Its hooks and scripts execute on
their machine, and its text steers an agent that can edit files. Review a change here as you would
review code.

## Report a problem

Use [private vulnerability reporting](https://github.com/HannaPolieva91/dev-digest-ai-marketplace/security/advisories/new).
Do not open a public issue for a vulnerability.

## Not allowed in this repository

- Secrets: keys, tokens, passwords, `.env` files, private URLs. This includes examples; write
  `<your-token>`.
- Credentials in a manifest, hook or MCP configuration. A plugin that needs one declares
  `userConfig` and the user supplies the value.
- Absolute paths to someone's machine, and personal data such as e-mail addresses.
- Session journals, transcripts and eval results. They can contain private code.
- Code that is downloaded and executed at run time.
- Network calls from a hook or script. The current plugins make none.

`npm run check` looks for secrets and absolute paths. It catches known patterns only, so the
reviewer still has to look.

## What the plugins can do

| Component | Access |
|---|---|
| `researcher`, `architecture-reviewer`, `plan-verifier` | Read only. `researcher` can also read the public web |
| `spec-creator`, `implementation-planner` | Write Markdown, limited by a hook to `specs/` and `plans/` |
| `implementer` | Edit files and run commands, under your permission settings |
| `guard-write.mjs` | Runs before each file edit and reads its path. If it cannot decide for the two agents above, it blocks |
| `collect-diff.mjs` | Runs read-only `git` commands |
| `analyze_journals.py` | Reads local session journals. Runs only when you start `workflow-retro` |

## After a dangerous release

1. **Stop the spread.** Revert the change on `main`. Users who have not updated are then safe.
2. **Tell users what to run now.** Open a security advisory with the affected versions and:

   ```bash
   claude plugin disable <plugin>@dev-digest-ai-marketplace --scope project
   ```

3. **Release a fix** with a higher patch version. Installed copies stay on the bad version until the
   version changes, so a revert alone does not reach them.
4. **Point `stable` at the last good commit** if it had already moved.
   See [RELEASES.md](RELEASES.md#release-channels).
5. **If a secret leaked, revoke it first.** Deleting it from Git does not help: clones and caches
   keep it.
6. **Do not move or reuse the bad tag.** Name the bad version in the changelog of the fix.
7. **Add a check** that would have caught it.
