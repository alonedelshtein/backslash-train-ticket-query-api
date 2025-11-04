/* eslint-disable @typescript-eslint/no-unsafe-return */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
import { Test, TestingModule } from '@nestjs/testing';
import { QueryService } from './query.service';
import type { QueryDto } from './query.dto';

describe('QueryService', () => {
  let service: QueryService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [QueryService],
    }).compile();

    service = module.get<QueryService>(QueryService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('runQuery without filters returns non-empty paths and valid stats', () => {
    const body: QueryDto = {} as unknown as QueryDto;
    const res = service.runQuery(body);

    expect(Array.isArray(res.paths)).toBe(true);
    expect(res.paths.length).toBeGreaterThan(0);

    expect(res.subgraph).toBeDefined();
    expect(Array.isArray(res.subgraph.nodes)).toBe(true);
    expect(Array.isArray(res.subgraph.edges)).toBe(true);

    expect(res.stats.pathCount).toBe(res.paths.length);
    expect(res.stats.nodeCount).toBe(res.subgraph.nodes.length);
    expect(res.stats.edgeCount).toBe(res.subgraph.edges.length);
  });

  it('startPublic filter ensures all paths start at public services', () => {
    const body: QueryDto = {
      filters: { startPublic: true },
    } as unknown as QueryDto;
    const res = service.runQuery(body);

    expect(res.paths.length).toBeGreaterThan(0);
    for (const p of res.paths) {
      expect(p.length).toBeGreaterThan(0);
      const startNode = p[0];
      const node = (service as any).graph.nodeNameToNode.get(startNode);
      expect(!!node?.publicExposed).toBe(true);
    }
  });

  it('endInSink filter ensures all paths end in a sink', () => {
    const body: QueryDto = {
      filters: { endInSink: true },
    } as unknown as QueryDto;
    const res = service.runQuery(body);

    expect(res.paths.length).toBeGreaterThan(0);
    for (const p of res.paths) {
      const endNode = p[p.length - 1];
      const node = (service as any).graph.nodeNameToNode.get(endNode);
      expect(['rds', 'sqs']).toContain(node?.kind);
    }
  });

  it('hasVulnerability filter ensures each path contains at least one vulnerable node', () => {
    const body: QueryDto = {
      filters: { hasVulnerability: true },
    } as unknown as QueryDto;
    const res = service.runQuery(body);

    expect(res.paths.length).toBeGreaterThan(0);
    for (const p of res.paths) {
      const nodes = p.map((n) => (service as any).graph.nodeNameToNode.get(n));
      const hasVuln = nodes.some(
        (n) =>
          Array.isArray(n?.vulnerabilities) && n!.vulnerabilities!.length > 0,
      );
      expect(hasVuln).toBe(true);
    }
  });

  it('combining filters reduces or equals the number of paths', () => {
    const base = service.runQuery({} as unknown as QueryDto);
    const withPublic = service.runQuery({
      filters: { startPublic: true },
    } as unknown as QueryDto);
    const withSink = service.runQuery({
      filters: { endInSink: true },
    } as unknown as QueryDto);
    const withVuln = service.runQuery({
      filters: { hasVulnerability: true },
    } as unknown as QueryDto);

    const combined = service.runQuery({
      filters: { startPublic: true, endInSink: true, hasVulnerability: true },
    } as unknown as QueryDto);

    expect(withPublic.paths.length).toBeLessThanOrEqual(base.paths.length);
    expect(withSink.paths.length).toBeLessThanOrEqual(base.paths.length);
    expect(withVuln.paths.length).toBeLessThanOrEqual(base.paths.length);
    expect(combined.paths.length).toBeLessThanOrEqual(withPublic.paths.length);
    expect(combined.paths.length).toBeLessThanOrEqual(withSink.paths.length);
    expect(combined.paths.length).toBeLessThanOrEqual(withVuln.paths.length);
  });

  it('test limit by capping path count', () => {
    const limit = 5;
    const res = service.runQuery({ options: { limit } } as unknown as QueryDto);
    expect(res.paths.length).toBeLessThanOrEqual(limit);
    expect(res.stats.pathCount).toBe(res.paths.length);
  });

  it('test maxDepth by limiting path lengths', () => {
    const maxDepth = 2;
    const res = service.runQuery({
      options: { maxDepth, limit: 100 },
    } as unknown as QueryDto);

    expect(res.paths.length).toBeGreaterThan(0);
    for (const p of res.paths) {
      expect(p.length).toBeLessThanOrEqual(maxDepth + 1);
    }
  });

  it('test subgraph and returned paths alignment', () => {
    const res = service.runQuery({} as unknown as QueryDto);

    const seenNodes = new Set<string>();
    const seenEdges = new Set<string>();
    for (const p of res.paths) {
      for (const n of p) seenNodes.add(n);
      for (let i = 0; i < p.length - 1; i++)
        seenEdges.add(`${p[i]}->${p[i + 1]}`);
    }

    expect(res.subgraph.nodes.length).toBe(seenNodes.size);
    expect(res.subgraph.edges.length).toBe(seenEdges.size);
  });
});
