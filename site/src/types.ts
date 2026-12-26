export const KINDS = ['plugin', 'skill', 'agent', 'command', 'hook', 'mcp'] as const;
export type Kind = (typeof KINDS)[number];

export type Release = { version: string; date: string; notes: string };
export type FeedItem = Release & { plugin: string; displayName: string };

type Shared = {
  id: string;
  name: string;
  displayName: string;
  description: string;
  keywords: string[];
  plugin: string;
  pluginName: string;
  version: string;
  author: string;
  updated: string;
  install: string;
  github: string;
  body: string;
  invocation: string;
  tools: string[];
};

export type PluginEntry = Shared & {
  kind: 'plugin';
  owner: { name: string; url?: string };
  license: string;
  claudeCode: string;
  compatibility: string;
  dependencies: { name: string; version: string }[];
  components: string[];
  changelog: Release[];
};

export type ComponentEntry = Shared & {
  kind: Exclude<Kind, 'plugin'>;
  manualOnly: boolean;
  model?: string;
};

export type Entry = PluginEntry | ComponentEntry;

export type Catalog = {
  marketplace: { name: string; description: string; owner: string; repository: string };
  entries: Entry[];
  releases: FeedItem[];
  stats: Record<Kind, number>;
};
