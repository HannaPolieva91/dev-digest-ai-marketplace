# Contributing

## Plugin structure

```text
plugins/<name>/
├── .claude-plugin/plugin.json   # source of truth: name, version, dependencies
├── README.md  CHANGELOG.md  COMPATIBILITY.md
├── agents/<agent>.md
├── skills/<skill>/SKILL.md      # plus references/ and scripts/ the skill needs
├── hooks/hooks.json             # only if a rule must be enforced, not just asked for
└── evals/<case>/                # required for a plugin that changes behaviour
```

Only `plugin.json` goes into `.claude-plugin/`. A plugin cannot read files outside its own folder
after installation, so do not link to `../other-plugin`.

## Manifest fields

`plugin.json` must have `name`, `version`, `description`, `author`, `homepage`, `repository`,
`license` and `keywords`. `displayName` is recommended; `dependencies` is required when the plugin
refers to another plugin.

`.claude-plugin/marketplace.json` has only `name` and `source` for each plugin. Do not repeat the
version or the description there: two copies drift apart.

## Dependencies

- Refer to a component of another plugin by its full name: `engineering-paved-path:zod`.
- Every plugin you refer to is in `dependencies` with a caret range such as `^1.0.0`.
- No cycles. `engineering-paved-path` and `research-tools` depend on nothing.
- Do not copy a skill from another plugin. Depend on it.
- A new or widened dependency needs a reason in the pull request.

## Checks

```bash
npm ci
npm run check
claude plugin validate .
claude plugin validate ./plugins/<name>
```

`npm run check` runs the repository rules (manifests, namespaced references, dependency graph,
absolute paths, secrets) and the script tests.

Load your copy without installing it:

```bash
claude --plugin-dir ./plugins
```

If you changed how an agent or skill behaves, run the evals. They call the model and cost money, so
CI does not run them:

```bash
claude plugin eval . --eval-dir plugins/sdd-engineering/evals --scaffold --allow-tools Write Edit Bash --no-publish --max-cost-usd 20
```

## Pull request checklist

- [ ] One purpose. A behaviour change and a refactoring are two pull requests.
- [ ] The component is portable: see [the four groups](docs/PLUGIN-GUIDELINES.md#portable-or-local).
- [ ] `version` is higher and `CHANGELOG.md` has an entry with today's date.
- [ ] `COMPATIBILITY.md` is still true.
- [ ] `npm run check` and `claude plugin validate .` pass.
- [ ] A behaviour change has an eval that fails without it. The result is in the pull request.
- [ ] Adapted files are listed in `THIRD_PARTY_NOTICES.md` with their licence.
- [ ] An owner from `CODEOWNERS` approved it.
