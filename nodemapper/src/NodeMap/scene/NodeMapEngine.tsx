import { Edge } from 'reactflow';
import { Node } from './Flow';

export default class NodeMapEngine {
  public QueryAndLoadTextFile(onLoad: (result) => void) {
    // Opens a file dialog, then executes readerEvent
    const input = document.createElement('input');
    input.type = 'file';
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files[0];
      const reader = new FileReader();
      reader.readAsText(file, 'UTF-8');
      reader.onload = (readerEvent) => onLoad(readerEvent.target.result);
    };
    input.click();
  }

  public Download(filename, text) {
    const element = document.createElement('a');
    element.setAttribute('href', 'data:text/plain;charset=utf-8,' + encodeURIComponent(text));
    element.setAttribute('download', filename);
    element.style.display = 'none';
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  }

  public getNodeName(node: Node): string {
    return node.data.config.name;
  }

  public setNodeName(node: Node, newname: string) {
    node.data.config.name = newname;
  }

  public setNodeColor(node: Node, newcolor: string, nodes: Node[]) {
    const newnode = JSON.parse(JSON.stringify(node));
    newnode.data.color = newcolor;
    return nodes.map((item) => {
      if (item.id === node.id) return newnode;
      return item;
    });
  }

  public getNodeByName(name: string, nodes): Node {
    let returnNode = null;
    nodes.forEach((item) => {
      if (item.data.config.name === name) returnNode = item;
    });
    return returnNode;
  }

  public getNodePropertiesAsJSON(node): Record<string, undefined> {
    return node.data.config;
  }

  public setNodePropertiesAsJSON(node, json) {
    node.data.config = json;
  }

  public getNodePropertiesAsStr(node: Node): string {
    return JSON.stringify(this.getNodePropertiesAsJSON(node));
  }

  public getNodeColor(node: Node): string {
    return node.data.color;
  }

  public getNodeType(node: Node): string {
    return node.data.config.type;
  }

  public getNodeNameFromID(id: string, nodes: Node[]): string {
    const node = nodes.find((item) => item.id === id);
    return node ? node.data.config.name : id;
  }

  public GetLeafNodeNames(nodes: Node[], edges: Edge[]): string[] {
    const source_ids = edges.map((edge) => edge.source);
    const leaf_node_names = nodes
      .map((node) => node.id)
      .filter((id) => !source_ids.includes(id))
      .map((id) => this.getNodeNameFromID(id, nodes));
    return leaf_node_names;
  }

  public DoesNodeNameClash(name: string, nodes: Node[]): boolean {
    return nodes.map((node) => node.data.config.name).includes(name);
  }

  public GetUniqueName(name: string, nodes: Node[]): string {
    // Adds a postfix to the name to make it unique
    // Note: this function always adds a postfix, use EnsureUniqueName to
    //       preserve existing name if possible
    let nodePostfix = 0;
    while (this.DoesNodeNameClash(name + '_' + ++nodePostfix, nodes));
    return (name += '_' + nodePostfix);
  }

  public EnsureUniqueName(name: string, nodes: Node[]): string {
    // Preserves existing name if no clashes, otherwise adds a postfix
    if (this.DoesNodeNameClash(name, nodes)) return this.GetUniqueName(name, nodes);
    return name;
  }

  public getNodePosition(node) {
    return node.position;
  }

  public getUniqueNodeID(elements: Node[]): string {
    const ids = elements.map((element) => element.id);
    let id = 0;
    while (ids.includes('n' + id.toString())) id++;
    return 'n' + id.toString();
  }

  public getUniqueEdgeID(elements: Edge[]): string {
    const ids = elements.map((element) => element.id);
    let id = 0;
    while (ids.includes('e' + id.toString())) id++;
    return 'e' + id.toString();
  }

  public GetSceneJSON(
    nodes: Node[],
    edges: Edge[],
    parameters: Record<string, unknown> = {},
  ): Record<string, unknown> {
    const sceneNodes = nodes
      .filter((node) => node.type !== 'group')
      .map((node) => {
        const entry = node.data.config as Record<string, unknown>;
        const config = entry.config as Record<string, unknown> | undefined;
        const values = { ...((config?.config ?? {}) as Record<string, unknown>) };
        delete values.ports;
        return {
          id: node.id,
          type: entry.type === 'source' ? 'source' : 'module',
          name: entry.name,
          source: entry.source,
          config: values,
          position: node.position,
          parentId: node.parentId,
          'x-ui': {
            data: node.data,
            style: node.style,
            extent: node.extent,
            width: node.width,
            height: node.height,
          },
        };
      });
    const groups = nodes
      .filter((node) => node.type === 'group')
      .map((node) => ({
        id: node.id,
        name: (node.data.config as Record<string, unknown>)?.name ?? node.id,
        parentId: node.parentId,
        'x-ui': {
          data: node.data,
          style: node.style,
          position: node.position,
          extent: node.extent,
          width: node.width,
          height: node.height,
        },
      }));
    return {
      schema_version: 2,
      parameters,
      nodes: sceneNodes,
      edges: edges.map((edge) => ({
        id: edge.id,
        source: edge.source,
        target: edge.target,
        sourceHandle: edge.sourceHandle ?? undefined,
        targetHandle: edge.targetHandle ?? undefined,
        type: edge.type ?? undefined,
      })),
      groups,
    };
  }

  public CheckNodeDependencies(node: Node, edges: Edge[]): string {
    const entry = node.data.config as Record<string, unknown>;
    const config = entry.config as Record<string, unknown> | undefined;
    const moduleConfig = config?.config as Record<string, unknown> | undefined;
    const ports = (entry.ports ?? moduleConfig?.ports ?? []) as Array<Record<string, unknown>>;
    for (const port of ports) {
      if (port.optional === true) continue;
      const ref = String(port.ref ?? '');
      if (!edges.some((edge) => edge.target === node.id && edge.targetHandle === ref)) {
        return 'missing';
      }
    }
    return 'ok';
  }

  public static GetModuleTypeColor(type: string): string {
    let color = '';
    switch (type) {
      case 'disabled': {
        color = '#8b8c89';
        break;
      }
      case 'source': {
        color = '#44aa44';
        break;
      }
      case 'module': {
        color = '#006daa';
        break;
      }
      case 'connector': {
        color = 'rgb(0,255,192)';
        break;
      }
      case 'terminal': {
        color = 'rgb(192,0,255)';
        break;
      }
      default: {
        color = 'rgb(128,128,128)';
        break;
      }
    }
    return color;
  }
}
