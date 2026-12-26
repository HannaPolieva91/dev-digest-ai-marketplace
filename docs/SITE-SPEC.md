# Catalog site specification

A static catalog of this marketplace on GitHub Pages. A visitor finds a plugin, skill or agent,
reads what it does and copies the install command.

## Out of scope

No backend, accounts, ratings, comments, download counters or analytics. The site makes no request
to another host. It cannot show how many people use a plugin, and it does not pretend to.

## Data

`scripts/build-index.mjs` reads the repository and writes `site/public/`. The files are generated in
CI and are not committed.

| Source | Used for |
|---|---|
| `.claude-plugin/marketplace.json` | The list of plugins, marketplace name and owner |
| `plugins/*/.claude-plugin/plugin.json` | Version, description, author, keywords, dependencies |
| `README.md`, `CHANGELOG.md`, `COMPATIBILITY.md` of a plugin | Detail page, release feed, minimum Claude Code |
| Frontmatter and body of skills, agents and commands; `hooks.json`; `.mcp.json` | Component pages |
| `git log` | Date of the last change |

| Output | Content |
|---|---|
| `index.json` | `marketplace` and `entries[]` |
| `releases.json` | Changelog entries of all plugins, newest first |
| `stats.json` | Number of entries of each kind |
| `bodies/*.md` | README of a plugin, or body of a component |

### Fields of an entry

| Field | In | Meaning |
|---|---|---|
| `id` | all | `plugin:<name>` or `<kind>:<plugin>/<name>` |
| `kind` | all | `plugin`, `skill`, `agent`, `command`, `hook`, `mcp` |
| `name`, `displayName`, `description`, `keywords` | all | Search and cards. A component has the keywords of its plugin |
| `plugin`, `pluginName`, `version`, `author`, `updated` | all | The plugin it belongs to |
| `install` | all | The command to copy. A component installs with its plugin |
| `github`, `body` | all | Source on GitHub; path of the Markdown file |
| `invocation`, `manualOnly`, `tools`, `model` | components | How to call it and what it may use |
| `owner`, `license`, `claudeCode`, `compatibility`, `dependencies`, `components`, `changelog` | plugins | Detail page |

## Routes

Routes are in the URL hash, so a page can be reloaded on GitHub Pages without server rules.

| Route | Page |
|---|---|
| `#/` | Search field, keywords, numbers, latest releases, browse by kind |
| `#/search?q=&kind=&keyword=&author=&sort=` | Results with filters. The URL holds the whole state |
| `#/plugin/<name>` | Plugin detail |
| `#/artifact/<id>` | Component detail. The id is URL-encoded |
| `#/whats-new` | All releases |
| `#/getting-started` | How to add the marketplace, install and update |

An unknown route, plugin or artifact shows "not found" with a link to the catalog.

## Search

- MiniSearch in the browser over `name`, `displayName`, `description`, `keywords` and the Markdown
  body (README or `SKILL.md`). Name matches weigh most, body matches least.
- Prefix and fuzzy matching. All words of the query must match.
- Bodies load after the page is shown. Until then search covers the other fields; if they fail to
  load, it stays that way and the page says so.
- Filters: kind and keyword (several values, any of them), author (one value). Sort: relevance,
  name, last updated.
- `⌘K` or `Ctrl+K` opens a quick jump with the keyboard.

## Plugin page

Name, version, minimum Claude Code, owner, licence, last change; install command; contents by kind;
dependencies with their ranges and links; README; compatibility; changelog; link to GitHub.

**Copy install** copies exactly the text shown, for example
`/plugin install sdd-engineering@dev-digest-ai-marketplace`. The confirmation appears only if the
browser really copied it. Otherwise the page asks the user to copy the text by hand.

## Rendering and safety

Markdown comes from pull requests, so it is untrusted. `marked` turns it into HTML and DOMPurify
cleans that HTML every time before it reaches the page. There is no other place that inserts HTML.
A Content Security Policy allows scripts, styles, fonts and requests from the site itself only.

## Quality

- Works at 360 px width, by keyboard only, and in a light and a dark theme.
- The interface is in Ukrainian. Plugin texts stay in their own language.
- Empty catalog, no results, loading and failed loading each have their own message.
- No request to another host: fonts are part of the build.

## Build and publish

`validate.yml` builds the index and the site for every pull request. `pages.yml` builds them again
after a merge to `main` and publishes `site/dist`.
