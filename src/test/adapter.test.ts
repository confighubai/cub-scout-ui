import { describe, expect, it } from 'vitest';

import { gitSample, ownershipSample, runtimeSample } from '../data/samples';
import { parseCubScoutPayload } from '../lib/cubScoutAdapter';

describe('parseCubScoutPayload', () => {
  it('parses ownership payload', () => {
    const parsed = parseCubScoutPayload(ownershipSample);
    expect(parsed.kind).toBe('tree-ownership');
    expect(parsed.nodes.length).toBeGreaterThan(0);
  });

  it('parses runtime payload', () => {
    const parsed = parseCubScoutPayload(runtimeSample);
    expect(parsed.kind).toBe('tree-runtime');
    expect(parsed.metrics.find((metric) => metric.label === 'Workloads')?.value).toBe('2');
  });

  it('parses git payload', () => {
    const parsed = parseCubScoutPayload(gitSample);
    expect(parsed.kind).toBe('tree-git');
    expect(parsed.nodes[0]?.children.length).toBe(2);
  });

  it('rejects unknown payload shape', () => {
    expect(() => parseCubScoutPayload({ hello: 'world' })).toThrow(
      /Unsupported cub-scout JSON shape/,
    );
  });
});
