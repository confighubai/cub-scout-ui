import { GitTreePayload, OwnershipTreePayload, RuntimeTreePayload } from '../types/cubScout';

export type SampleName = 'ownership' | 'runtime' | 'git';

export const ownershipSample: OwnershipTreePayload = {
  command: 'tree',
  subtype: 'ownership',
  groups: [
    {
      owner: 'Flux',
      displayMeta: { maxItems: 2, totalItems: 2 },
      items: [
        {
          id: { kind: 'Deployment', namespace: 'api', name: 'backend' },
          ownerRef: { kind: 'Kustomization', namespace: 'flux-system', name: 'api-apps' },
        },
        {
          id: { kind: 'Deployment', namespace: 'web', name: 'frontend' },
          ownerRef: { kind: 'Kustomization', namespace: 'flux-system', name: 'web-apps' },
        },
      ],
    },
    {
      owner: 'ArgoCD',
      displayMeta: { maxItems: 1, totalItems: 1 },
      items: [
        {
          id: { kind: 'StatefulSet', namespace: 'payments', name: 'ledger-db' },
          ownerRef: { kind: 'Application', namespace: 'argocd', name: 'payments' },
        },
      ],
    },
    {
      owner: 'Native',
      displayMeta: { maxItems: 1, totalItems: 1 },
      items: [
        {
          id: { kind: 'Deployment', namespace: 'default', name: 'debug-manual' },
          ownerRef: null,
        },
      ],
    },
  ],
  summary: {
    totalResources: 4,
    byOwner: {
      Flux: 2,
      ArgoCD: 1,
      Native: 1,
    },
  },
};

export const runtimeSample: RuntimeTreePayload = [
  {
    name: 'payment-api',
    namespace: 'ecommerce',
    kind: 'Deployment',
    owner: 'Flux',
    status: '3/3 ready',
    replicaSets: [
      {
        name: 'payment-api-7d4b8c',
        status: '3/3',
        pods: [
          { name: 'payment-api-7d4b8c-abc12', status: 'Running', node: 'node-a' },
          { name: 'payment-api-7d4b8c-def34', status: 'Running', node: 'node-b' },
          { name: 'payment-api-7d4b8c-xyz99', status: 'Running', node: 'node-c' },
        ],
      },
    ],
  },
  {
    name: 'frontend',
    namespace: 'ecommerce',
    kind: 'Deployment',
    owner: 'Flux',
    status: '2/2 ready',
    replicaSets: [
      {
        name: 'frontend-5a9c7f',
        status: '2/2',
        pods: [
          { name: 'frontend-5a9c7f-11111', status: 'Running', node: 'node-a' },
          { name: 'frontend-5a9c7f-22222', status: 'Running', node: 'node-b' },
        ],
      },
    ],
  },
];

export const gitSample: GitTreePayload = {
  gitRepositories: [
    {
      name: 'platform-config',
      namespace: 'flux-system',
      url: 'https://github.com/acme/platform-config',
    },
    {
      name: 'payments-config',
      namespace: 'flux-system',
      url: 'https://github.com/acme/payments-config',
    },
  ],
  argoApplications: [
    {
      name: 'payments-dev',
      namespace: 'argocd',
      repoURL: 'https://github.com/acme/argo-workloads',
      path: 'apps/payments/dev',
      generatedByApplicationSet: 'payments-generator',
    },
    {
      name: 'platform-root',
      namespace: 'argocd',
      repoURL: 'https://github.com/acme/platform-apps',
      path: 'root',
    },
  ],
  applicationSets: [
    {
      name: 'payments-generator',
      namespace: 'argocd',
      repoURL: 'https://github.com/acme/argo-workloads',
      path: 'apps/payments/{{env}}',
      generatorTypes: ['git', 'list'],
      generatedApplications: ['payments-dev', 'payments-prod'],
    },
  ],
};

export const samples: Record<SampleName, unknown> = {
  ownership: ownershipSample,
  runtime: runtimeSample,
  git: gitSample,
};

export const sampleLabels: Record<SampleName, string> = {
  ownership: 'tree ownership',
  runtime: 'tree runtime',
  git: 'tree git',
};
