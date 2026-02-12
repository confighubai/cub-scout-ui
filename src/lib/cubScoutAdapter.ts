import {
  ExplorerModel,
  ExplorerNode,
  GitTreePayload,
  OwnershipTreePayload,
  RuntimeTreePayload,
} from '../types/cubScout';

const OWNER_ORDER = ['Flux', 'ArgoCD', 'Helm', 'ConfigHub', 'Native'];

const isRecord = (value: unknown): value is Record<string, unknown> => {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
};

const toIdSegment = (value: string | number): string => {
  return String(value).replace(/[^a-zA-Z0-9_-]+/g, '-').toLowerCase();
};

const buildId = (...parts: Array<string | number>): string => {
  return parts.map(toIdSegment).join('__');
};

const sortOwners = (byOwner: Array<[string, number]>) => {
  return byOwner.sort((left, right) => {
    const leftIndex = OWNER_ORDER.indexOf(left[0]);
    const rightIndex = OWNER_ORDER.indexOf(right[0]);

    if (leftIndex === -1 && rightIndex === -1) {
      return left[0].localeCompare(right[0]);
    }
    if (leftIndex === -1) {
      return 1;
    }
    if (rightIndex === -1) {
      return -1;
    }

    return leftIndex - rightIndex;
  });
};

const isOwnershipTreePayload = (payload: unknown): payload is OwnershipTreePayload => {
  if (!isRecord(payload)) {
    return false;
  }

  return (
    payload.command === 'tree' &&
    payload.subtype === 'ownership' &&
    Array.isArray(payload.groups)
  );
};

const isRuntimeTreePayload = (payload: unknown): payload is RuntimeTreePayload => {
  if (!Array.isArray(payload)) {
    return false;
  }

  return payload.every((entry) => {
    if (!isRecord(entry)) {
      return false;
    }

    return (
      typeof entry.name === 'string' &&
      typeof entry.namespace === 'string' &&
      typeof entry.kind === 'string'
    );
  });
};

const isGitTreePayload = (payload: unknown): payload is GitTreePayload => {
  if (!isRecord(payload)) {
    return false;
  }

  return (
    Array.isArray(payload.gitRepositories) &&
    Array.isArray(payload.argoApplications) &&
    Array.isArray(payload.applicationSets)
  );
};

const buildOwnershipModel = (payload: OwnershipTreePayload): ExplorerModel => {
  const groups = payload.groups.map((group, groupIndex) => {
    const children: ExplorerNode[] = group.items.map((item, itemIndex) => {
      const ownerRefChildren: ExplorerNode[] = item.ownerRef
        ? [
            {
              id: buildId(
                'ownership',
                group.owner,
                item.id.namespace,
                item.id.kind,
                item.id.name,
                itemIndex,
                'owner-ref',
              ),
              label: `${item.ownerRef.namespace}/${item.ownerRef.name}`,
              subtitle: item.ownerRef.kind,
              details: item.ownerRef,
              children: [],
            },
          ]
        : [];

      return {
        id: buildId(
          'ownership',
          group.owner,
          item.id.namespace,
          item.id.kind,
          item.id.name,
          itemIndex,
        ),
        label: `${item.id.namespace}/${item.id.name}`,
        subtitle: item.id.kind,
        details: item,
        children: ownerRefChildren,
      };
    });

    return {
      id: buildId('ownership', group.owner, groupIndex),
      label: group.owner,
      subtitle: `${group.displayMeta.totalItems} resources`,
      details: {
        owner: group.owner,
        displayMeta: group.displayMeta,
      },
      children,
    };
  });

  const byOwner = payload.summary?.byOwner
    ? sortOwners(Object.entries(payload.summary.byOwner))
    : [];
  const ownershipMetrics = byOwner.slice(0, 4).map(([owner, count]) => ({
    label: owner,
    value: String(count),
  }));

  return {
    kind: 'tree-ownership',
    title: 'Tree Ownership',
    metrics: [
      {
        label: 'Total resources',
        value: String(payload.summary?.totalResources ?? 0),
      },
      ...ownershipMetrics,
    ],
    nodes: groups,
  };
};

const buildRuntimeModel = (payload: RuntimeTreePayload): ExplorerModel => {
  const namespaceMap = new Map<string, RuntimeTreePayload>();
  let podCount = 0;

  for (const entry of payload) {
    const entries = namespaceMap.get(entry.namespace) ?? [];
    entries.push(entry);
    namespaceMap.set(entry.namespace, entries);
  }

  const namespaces = Array.from(namespaceMap.entries())
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([namespace, entries], namespaceIndex) => {
      const workloadNodes: ExplorerNode[] = entries
        .sort((left, right) => left.name.localeCompare(right.name))
        .map((entry, entryIndex) => {
          const replicaSetNodes: ExplorerNode[] = (entry.replicaSets ?? []).map((replicaSet) => {
            const podNodes: ExplorerNode[] = (replicaSet.pods ?? []).map((pod, podIndex) => {
              podCount += 1;
              return {
                id: buildId('runtime', namespace, entry.name, replicaSet.name, pod.name, podIndex),
                label: pod.name,
                subtitle: pod.status,
                details: pod,
                children: [],
              };
            });

            return {
              id: buildId('runtime', namespace, entry.name, replicaSet.name),
              label: replicaSet.name,
              subtitle: replicaSet.status,
              details: replicaSet,
              children: podNodes,
            };
          });

          return {
            id: buildId('runtime', namespace, entry.name, entryIndex),
            label: entry.name,
            subtitle: `${entry.kind} • ${entry.status} • ${entry.owner}`,
            details: entry,
            children: replicaSetNodes,
          };
        });

      return {
        id: buildId('runtime', namespace, namespaceIndex),
        label: namespace,
        subtitle: `${workloadNodes.length} workloads`,
        details: {
          namespace,
          workloads: workloadNodes.length,
        },
        children: workloadNodes,
      };
    });

  return {
    kind: 'tree-runtime',
    title: 'Tree Runtime',
    metrics: [
      { label: 'Namespaces', value: String(namespaceMap.size) },
      { label: 'Workloads', value: String(payload.length) },
      { label: 'Pods', value: String(podCount) },
    ],
    nodes: namespaces,
  };
};

const buildGitModel = (payload: GitTreePayload): ExplorerModel => {
  const repoNodes: ExplorerNode[] = payload.gitRepositories.map((repo, index) => ({
    id: buildId('git', 'repo', repo.namespace, repo.name, index),
    label: `${repo.namespace}/${repo.name}`,
    subtitle: repo.url,
    details: repo,
    children: [],
  }));

  const appNodes: ExplorerNode[] = payload.argoApplications.map((app, index) => {
    const lineageChildren: ExplorerNode[] = [];

    if (app.generatedByApplicationSet) {
      lineageChildren.push({
        id: buildId('git', 'app', app.namespace, app.name, index, 'generated-by'),
        label: app.generatedByApplicationSet,
        subtitle: 'generated by ApplicationSet',
        details: { generatedByApplicationSet: app.generatedByApplicationSet },
        children: [],
      });
    }

    if (app.parentApplication) {
      lineageChildren.push({
        id: buildId('git', 'app', app.namespace, app.name, index, 'parent'),
        label: app.parentApplication,
        subtitle: 'child of Application',
        details: { parentApplication: app.parentApplication },
        children: [],
      });
    }

    return {
      id: buildId('git', 'app', app.namespace, app.name, index),
      label: `${app.namespace}/${app.name}`,
      subtitle: app.path || '.',
      details: app,
      children: lineageChildren,
    };
  });

  const appSetNodes: ExplorerNode[] = payload.applicationSets.map((appSet, index) => {
    const generatedApps = (appSet.generatedApplications ?? []).map((applicationName, appIndex) => ({
      id: buildId('git', 'appset', appSet.namespace, appSet.name, index, applicationName, appIndex),
      label: applicationName,
      subtitle: 'generated app',
      details: { application: applicationName },
      children: [],
    }));

    return {
      id: buildId('git', 'appset', appSet.namespace, appSet.name, index),
      label: `${appSet.namespace}/${appSet.name}`,
      subtitle: (appSet.generatorTypes ?? []).join(', ') || 'generators unknown',
      details: appSet,
      children: generatedApps,
    };
  });

  return {
    kind: 'tree-git',
    title: 'Tree Git',
    metrics: [
      { label: 'GitRepositories', value: String(payload.gitRepositories.length) },
      { label: 'Argo Applications', value: String(payload.argoApplications.length) },
      { label: 'ApplicationSets', value: String(payload.applicationSets.length) },
    ],
    nodes: [
      {
        id: buildId('git', 'repos'),
        label: 'Flux GitRepositories',
        subtitle: String(payload.gitRepositories.length),
        details: { count: payload.gitRepositories.length },
        children: repoNodes,
      },
      {
        id: buildId('git', 'apps'),
        label: 'Argo Applications',
        subtitle: String(payload.argoApplications.length),
        details: { count: payload.argoApplications.length },
        children: appNodes,
      },
      {
        id: buildId('git', 'appsets'),
        label: 'Argo ApplicationSets',
        subtitle: String(payload.applicationSets.length),
        details: { count: payload.applicationSets.length },
        children: appSetNodes,
      },
    ],
  };
};

export const parseCubScoutPayload = (payload: unknown): ExplorerModel => {
  if (isOwnershipTreePayload(payload)) {
    return buildOwnershipModel(payload);
  }

  if (isRuntimeTreePayload(payload)) {
    return buildRuntimeModel(payload);
  }

  if (isGitTreePayload(payload)) {
    return buildGitModel(payload);
  }

  throw new Error(
    'Unsupported cub-scout JSON shape. Supported: tree ownership, tree runtime, tree git.',
  );
};

export const buildNodeIndex = (nodes: ExplorerNode[]): Map<string, ExplorerNode> => {
  const index = new Map<string, ExplorerNode>();
  const visit = (node: ExplorerNode) => {
    index.set(node.id, node);
    node.children.forEach(visit);
  };

  nodes.forEach(visit);
  return index;
};

export const filterNodes = (nodes: ExplorerNode[], search: string): ExplorerNode[] => {
  const query = search.trim().toLowerCase();
  if (!query) {
    return nodes;
  }

  return nodes
    .map((node) => {
      const filteredChildren = filterNodes(node.children, query);
      const labelMatch = node.label.toLowerCase().includes(query);
      const subtitleMatch = node.subtitle?.toLowerCase().includes(query) ?? false;

      if (labelMatch || subtitleMatch || filteredChildren.length > 0) {
        return {
          ...node,
          children: filteredChildren,
        };
      }

      return null;
    })
    .filter((node): node is ExplorerNode => node !== null);
};

export const collectExpandedNodeIds = (nodes: ExplorerNode[]): string[] => {
  const ids: string[] = [];

  const visit = (node: ExplorerNode) => {
    ids.push(node.id);
    node.children.forEach(visit);
  };

  nodes.forEach(visit);
  return ids;
};
