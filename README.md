# dev-digest-ai-marketplace

A Claude Code plugin marketplace for engineering teams. It has four plugins that can be installed
into any repository.

| Plugin | What it gives you | Depends on |
|---|---|---|
| [`sdd-engineering`](plugins/sdd-engineering) | Spec → plan → implementation → verification | the three below |
| [`architecture-review`](plugins/architecture-review) | A read-only architecture reviewer | `engineering-paved-path` |
| [`research-tools`](plugins/research-tools) | A read-only researcher for code and the web | none |
| [`engineering-paved-path`](plugins/engineering-paved-path) | Fourteen shared engineering skills | none |

Browse them in the [catalog](https://hannapolieva91.github.io/dev-digest-ai-marketplace/).

## Install

Run in the repository where you want the plugins:

```bash
claude plugin marketplace add HannaPolieva91/dev-digest-ai-marketplace --scope project
claude plugin install sdd-engineering@dev-digest-ai-marketplace --scope project
claude plugin list --json
```

The three dependencies are installed with it. `--scope project` records the choice in
`.claude/settings.json`, so the rest of the team gets it from Git.

## Update

These are two separate steps. The first refreshes the catalog; the second moves an installed plugin
to a new version.

```bash
claude plugin marketplace update dev-digest-ai-marketplace
claude plugin update sdd-engineering@dev-digest-ai-marketplace --scope project
```

To go back to the previous version, see [RELEASES.md](docs/RELEASES.md#roll-back).

## Work on this repository

```bash
npm ci
npm run check
npm run build:index
cd site && npm ci && npm run build && npm run preview
```

| Document | Read it when you want to |
|---|---|
| [CONTRIBUTING.md](CONTRIBUTING.md) | Change or add a plugin |
| [PLUGIN-GUIDELINES.md](docs/PLUGIN-GUIDELINES.md) | Decide what belongs in a plugin |
| [RELEASES.md](docs/RELEASES.md) | Release, update or roll back |
| [SECURITY.md](docs/SECURITY.md) | Report a problem or handle a bad release |
| [SITE-SPEC.md](docs/SITE-SPEC.md) | Change the catalog site |
| [COST-BASELINE.md](docs/COST-BASELINE.md) | See what a run costs and how it was measured |

MIT. See [LICENSE](LICENSE) and [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
