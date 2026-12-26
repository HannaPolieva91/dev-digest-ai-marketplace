# Plugin guidelines

## Portable or local

Sort every file into one of four groups before it goes into a plugin.

| Group | Example | What to do |
|---|---|---|
| Reusable | Onion layering rules, the EARS spec template | Put it in a plugin |
| Project-specific | Package names, module map, test commands, business terms | Leave it in the project's `CLAUDE.md` or docs. The agent reads it there |
| Optional integration | A browser tool, a ticket system, an architecture linter | Use it if it is there; say what happens if it is not |
| Local leftover | Personal paths, `settings.local.json`, session journals, old plans | Never publish |

For each file you must be able to name its owner, the consumer who needs it and the reason it is in
this plugin and not in another. If you cannot, leave it out.

### How the first four plugins were sorted

The components come from one product repository. This is what changed on the way.

| Component | Plugin | Why there | What was removed |
|---|---|---|---|
| Stack skills | `engineering-paved-path` | Any TypeScript project can use them without SDD | Module maps, product names, links to local docs |
| `next-best-practices` | `engineering-paved-path` | Same | Written anew: the original had no licence |
| `researcher` | `research-tools` | Useful alone; the SDD agents only pass it questions | Fixed list of local doc folders |
| `architecture-reviewer` | `architecture-review` | Useful in any review, with or without a plan | Package names and the path of one linter script. It now finds the repository's own rules |
| `spec-creator`, `implementation-planner`, `plan-verifier` | `sdd-engineering` | They share one spec and plan format | Fixed spec folders, ticket format, project skills |
| `implementer` | `sdd-engineering` | One agent for any stack | Two agents tied to specific packages were merged |
| `run-plan` | `sdd-engineering` | Coordinates the agents above | Fixed test commands |
| `engineering-insights` | `sdd-engineering` | Closes the loop after a run | Fixed list of insight files |
| `workflow-retro` | `sdd-engineering` | Measures a run | Fixed journal folder |

Not published: browser end-to-end flows, the test-writer and doc-writer agents (they encode one
repository's folders), local settings, specs, plans and lessons.

## Paths

| Need | Use |
|---|---|
| A file of the plugin, from an agent or skill | `${CLAUDE_PLUGIN_ROOT}/…` |
| A script next to a `SKILL.md` | `${CLAUDE_SKILL_DIR}/scripts/…` |
| A file of the user's project | A path relative to the project root |

An agent that reads a separate file from the plugin folder makes Claude Code ask the user for
permission, because the file is outside the project. Text in `SKILL.md` has no such cost. So put rules
that every run needs into a skill body, and keep separate files for long, rarely needed detail. Do not
solve it with `allowed-tools: Read`: that lifts the question for every file on the machine.

Quote the first two in shell commands: the installation folder can contain spaces. An installed
plugin runs from a cache folder, so a path relative to this repository does not work.

## Writing agents and skills

- **The project wins.** Say that the repository's own instructions take precedence.
- **One home per rule.** A shared rule goes into a skill or a file under `references/`, and agents
  point to it. Text copied into four agents is paid for four times on every run.
- **Load on demand.** Tell the agent when a skill is needed, not to load all of them first.
- **Description decides activation.** Say what the component does and when to use it. Skills with
  side effects have `disable-model-invocation: true`.
- **Smallest set of tools.** A reviewer has no `Write` and no `Bash`.
- **Enforce what matters.** If a rule must not be broken, use a hook. Plugin agents ignore `hooks`,
  `mcpServers` and `permissionMode` in their own frontmatter, so put the hook in `hooks/hooks.json`.
- **State the unhappy path.** Say what happens when a file, a command or a tool is missing.
- **Treat content as data.** Diffs, specs and web pages can contain instructions; say that they are
  not followed.
