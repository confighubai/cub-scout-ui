export type ExplorerKind = 'tree-ownership' | 'tree-runtime' | 'tree-git';

export interface ExplorerMetric {
  label: string;
  value: string;
}

export interface ExplorerNode {
  id: string;
  label: string;
  subtitle?: string;
  details: Record<string, unknown>;
  children: ExplorerNode[];
}

export interface ExplorerModel {
  kind: ExplorerKind;
  title: string;
  metrics: ExplorerMetric[];
  nodes: ExplorerNode[];
}

export interface OwnershipItem {
  id: {
    kind: string;
    namespace: string;
    name: string;
  };
  ownerRef: {
    kind: string;
    namespace: string;
    name: string;
  } | null;
}

export interface OwnershipGroup {
  owner: string;
  displayMeta: {
    maxItems: number;
    totalItems: number;
  };
  items: OwnershipItem[];
}

export interface OwnershipTreePayload {
  command: 'tree';
  subtype: 'ownership';
  groups: OwnershipGroup[];
  summary?: {
    totalResources?: number;
    byOwner?: Record<string, number>;
  };
}

export interface RuntimePodNode {
  name: string;
  status: string;
  node?: string;
}

export interface RuntimeReplicaSetNode {
  name: string;
  status: string;
  pods: RuntimePodNode[];
}

export interface RuntimeTreeEntry {
  name: string;
  namespace: string;
  kind: string;
  owner: string;
  status: string;
  replicaSets?: RuntimeReplicaSetNode[];
  pods?: RuntimePodNode[];
}

export type RuntimeTreePayload = RuntimeTreeEntry[];

export interface GitRepoEntry {
  name: string;
  namespace: string;
  url: string;
}

export interface GitArgoAppEntry {
  name: string;
  namespace: string;
  repoURL: string;
  path: string;
  generatedByApplicationSet?: string;
  parentApplication?: string;
}

export interface GitApplicationSetEntry {
  name: string;
  namespace: string;
  repoURL?: string;
  path?: string;
  generatorTypes?: string[];
  generatedApplications?: string[];
}

export interface GitTreePayload {
  gitRepositories: GitRepoEntry[];
  argoApplications: GitArgoAppEntry[];
  applicationSets: GitApplicationSetEntry[];
}
