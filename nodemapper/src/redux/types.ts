import { Edge, Node } from 'NodeMap/scene/Flow';

export interface IWorkflowParameter {
  type: 'string' | 'number' | 'boolean' | 'file' | 'folder' | 'select';
  default?: unknown;
  description?: string;
  required?: boolean;
  options?: string[];
}

export interface ISceneTab {
  id: string;
  title: string;
  parentId?: string;
  parentNodeId?: string;
  readonly: boolean;
  nodes: Node[];
  edges: Edge[];
  source?: Record<string, unknown>;
  repoRoot?: string;
  parameters?: Record<string, unknown>;
}

enum ConfigPaneDisplay {
  None = '',
  Settings = 'settings',
  Node = 'node',
}

export { ConfigPaneDisplay };
