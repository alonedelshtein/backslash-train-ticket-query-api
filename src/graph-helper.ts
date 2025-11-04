import { BuiltGraph, GraphNode, InputGraph } from './types';

export function buildGraph(data: InputGraph): BuiltGraph {
  const nodeNameToNode = new Map<string, GraphNode>();
  for (const n of data.nodes) nodeNameToNode.set(n.name, n);

  const nodeToFirstNeighbors = new Map<string, string[]>();
  const addEdge = (from: string, to: string) => {
    if (!nodeToFirstNeighbors.has(from)) nodeToFirstNeighbors.set(from, []);
    nodeToFirstNeighbors.get(from)!.push(to);
  };

  for (const e of data.edges) {
    const tos = Array.isArray(e.to) ? e.to : [e.to];
    for (const t of tos) addEdge(e.from, t);
  }

  return {
    nodeNameToNode: nodeNameToNode,
    nodeToFirstNeighbors: nodeToFirstNeighbors,
  };
}

export function isSink(node?: GraphNode): boolean {
  if (!node) return false;
  return ['rds', 'sqs'].includes(node.kind);
}

export function isPublic(node?: GraphNode): boolean {
  return !!node?.publicExposed;
}

export function hasVulnerabilities(node?: GraphNode): boolean {
  return (
    Array.isArray(node?.vulnerabilities) && node.vulnerabilities.length > 0
  );
}
