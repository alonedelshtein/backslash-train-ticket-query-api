/* eslint-disable @typescript-eslint/no-redundant-type-constituents */
export type Vulnerability = {
  file: string;
  severity: 'low' | 'medium' | 'high' | string;
  message: string;
  metadata?: Record<string, unknown>;
};

export type NodeKind = 'service' | 'rds' | 'sqs' | string;

export interface GraphNode {
  name: string;
  kind: NodeKind;
  language?: string;
  path?: string;
  publicExposed?: boolean;
  vulnerabilities?: Vulnerability[];
  metadata?: Record<string, unknown>;
}

export interface GraphEdge {
  from: string;
  to: string | string[];
}

export interface InputGraph {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

export interface BuiltGraph {
  nodeNameToNode: Map<string, GraphNode>;
  nodeToFirstNeighbors: Map<string, string[]>;
}

export interface QueryOptions {
  maxDepth?: number;
  limit?: number;
}

export interface QueryFilters {
  startPublic?: boolean;
  endInSink?: boolean;
  hasVulnerability?: boolean;
}

export interface QueryRequest {
  filters?: QueryFilters;
  options?: QueryOptions;
}

export interface QueryResult {
  paths: string[][];
  subgraph: { nodes: GraphNode[]; edges: { from: string; to: string }[] };
  stats: { pathCount: number; nodeCount: number; edgeCount: number };
}
