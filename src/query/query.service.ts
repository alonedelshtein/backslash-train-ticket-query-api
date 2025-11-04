/* eslint-disable @typescript-eslint/unbound-method */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
import { Injectable } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import {
  buildGraph,
  hasVulnerabilities,
  isPublic,
  isSink,
} from '../graph-helper';
import type { BuiltGraph, InputGraph } from '../types';
import { QueryDto } from './query.dto';

@Injectable()
export class QueryService {
  private graph: BuiltGraph;

  constructor() {
    const DATA_PATH = path.join(process.cwd(), 'data', 'train-ticket-be.json');
    const raw = fs.readFileSync(DATA_PATH, 'utf-8');
    const input: InputGraph = JSON.parse(raw);
    this.graph = buildGraph(input);
  }

  private getAllPaths(
    graph: BuiltGraph,
    maxDepth: number,
    limit: number,
    starts: string[],
  ): string[][] {
    const results: string[][] = [];

    const dfsTraversal = (node: string, path: string[], depth: number) => {
      if (results.length >= limit) return;
      if (depth > maxDepth) return;

      const nexts = graph.nodeToFirstNeighbors.get(node) || [];
      const isEndOfPath = nexts.length === 0 || depth === maxDepth;

      if (isEndOfPath) {
        results.push([...path]);
        return;
      }

      for (const nxt of nexts) {
        if (path.includes(nxt)) continue;
        path.push(nxt);
        dfsTraversal(nxt, path, depth + 1);
        path.pop();
        if (results.length >= limit) break;
      }
    };

    for (const s of starts) {
      if (!graph.nodeNameToNode.has(s)) continue;
      dfsTraversal(s, [s], 0);
      if (results.length >= limit) break;
    }
    return results;
  }

  private pathHasVulnerability(path: string[], graph: BuiltGraph): boolean {
    return path.some((n) => hasVulnerabilities(graph.nodeNameToNode.get(n)));
  }

  private pathStartsPublic(path: string[], graph: BuiltGraph): boolean {
    const first = graph.nodeNameToNode.get(path[0]);
    return isPublic(first);
  }

  private pathEndsInSink(path: string[], graph: BuiltGraph): boolean {
    const last = graph.nodeNameToNode.get(path[path.length - 1]);
    return isSink(last);
  }

  runQuery(body: QueryDto) {
    const { filters, options } = body;
    const maxDepth = options?.maxDepth ?? 10;
    const limit = options?.limit ?? 100;

    const allServices = [...this.graph.nodeNameToNode.values()].filter(
      (n) => n.kind === 'service',
    );
    const starts = filters?.startPublic
      ? allServices.filter((n) => !!n.publicExposed).map((n) => n.name)
      : allServices.map((n) => n.name);

    const allPaths = this.getAllPaths(this.graph, maxDepth, limit, starts);

    const predicates: ((path: string[], graph: BuiltGraph) => boolean)[] = [];
    if (filters?.startPublic) {
      predicates.push(this.pathStartsPublic);
    }
    if (filters?.endInSink) {
      predicates.push(this.pathEndsInSink);
    }
    if (filters?.hasVulnerability) {
      predicates.push(this.pathHasVulnerability);
    }

    const filteredPaths = predicates.length
      ? allPaths.filter((path) =>
          predicates.every((fn) => fn(path, this.graph)),
        )
      : allPaths;

    const nodeSet = new Set<string>();
    const edgeSet = new Set<string>();
    for (const path of filteredPaths) {
      path.forEach((n) => nodeSet.add(n));
      for (let i = 0; i < path.length - 1; i++)
        edgeSet.add(`${path[i]}->${path[i + 1]}`);
    }

    const nodes = [...nodeSet].map((n) => this.graph.nodeNameToNode.get(n)!);
    const edges = [...edgeSet].map((e) => {
      const [from, to] = e.split('->');
      return { from, to };
    });

    return {
      paths: filteredPaths,
      subgraph: { nodes, edges },
      stats: {
        pathCount: filteredPaths.length,
        nodeCount: nodes.length,
        edgeCount: edges.length,
      },
    };
  }
}
