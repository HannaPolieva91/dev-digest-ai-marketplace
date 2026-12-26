# Releases

Each plugin has its own version and its own tags. `plugin.json` is the only place where the version
is written.

## Which number to raise

| Change | Version |
|---|---|
| Wording, a bug fix, fewer tokens with the same behaviour | patch: `1.0.0` → `1.0.1` |
| A new agent, skill or option; a stricter result that existing users can accept | minor: `1.0.0` → `1.1.0` |
| A component renamed or removed; a changed file format, default path or minimum Claude Code | major: `1.0.0` → `2.0.0` |

If a dependency gets a major version, its consumers need a release that widens the range.

## Release a plugin

1. In a pull request, raise `version`, add a dated entry to `CHANGELOG.md`, and check
   `COMPATIBILITY.md`. For a behaviour change, add the eval result.
2. Merge it after review. Wait until `validate` is green on that commit on `main`.
3. Read the changelog, the commit SHA and the eval result once more. You are about to tag exactly
   this commit.
4. Tag it, from the plugin folder. Dependencies first, then the plugins that use them:
   `engineering-paved-path`, `research-tools`, `architecture-review`, `sdd-engineering`.

   ```bash
   git switch main && git pull --ff-only
   cd plugins/<name>
   claude plugin tag --dry-run
   claude plugin tag --push
   ```

The tag is `<name>--v<version>`. Claude Code resolves a range such as `^1.0.0` against these tags,
so a missing tag means a consumer gets the current copy from `main` instead of a release.

Never move or reuse a tag. Release a new version.

## Update an installed plugin

```bash
claude plugin marketplace update dev-digest-ai-marketplace
claude plugin update sdd-engineering@dev-digest-ai-marketplace --scope project
claude plugin list --json
```

The first command only refreshes the catalog. Until the second one runs, the installed version does
not change. Restart the session or run `/reload-plugins` afterwards.

## Release channels

| Channel | Marketplace name | Branch | Content |
|---|---|---|---|
| latest | `dev-digest-ai-marketplace` | `main` | Every release |
| stable | `dev-digest-ai-marketplace-stable` | `stable` | The last release that proved itself in a real project |

The names differ because Claude Code identifies a marketplace by name. In the stable catalog every
plugin is pinned to a full commit SHA, so a push to any branch cannot change what stable users get.

To move `stable`, change the pinned SHAs in `.claude-plugin/marketplace.json` on the `stable` branch
in a pull request. Do it only after the new version has worked in a real project.

## Roll back

There is no rollback command. You switch the installation to the stable channel. The commands are
for a plugin installed with `--scope project`; use the same scope you installed with.

**1. Note what is installed and keep plugin data**

```bash
claude plugin list --json > plugins-before.json
```

`claude plugin uninstall` deletes the plugin's persistent data folder unless you pass `--keep-data`.
Specs, plans and lessons are files in your repository and are not affected.

**2. Remove the current channel, then install from stable**

```bash
claude plugin uninstall sdd-engineering@dev-digest-ai-marketplace --scope project --keep-data
claude plugin uninstall architecture-review@dev-digest-ai-marketplace --scope project --keep-data
claude plugin uninstall research-tools@dev-digest-ai-marketplace --scope project --keep-data
claude plugin uninstall engineering-paved-path@dev-digest-ai-marketplace --scope project --keep-data
claude plugin marketplace add HannaPolieva91/dev-digest-ai-marketplace#stable --scope project
claude plugin install sdd-engineering@dev-digest-ai-marketplace-stable --scope project
```

Remove all four, in this order. Plugins with the same name from two channels would offer the same agents twice.

**3. Check**

```bash
claude plugin list --json
```

The version is the stable one and no entry has an error. Run `/reload-plugins` or start a new
session, then ask for a small spec.

**4. Return to latest** after a fixed version is out: uninstall the `-stable` plugins the same way
and install from `dev-digest-ai-marketplace` again.
