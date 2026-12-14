import React, { useCallback, useRef, useState } from 'react';
import { useAppDispatch, useAppSelector } from 'redux/store/hooks';

import {
  builderAddNode,
  builderNodeDeselected,
  builderNodeSelected,
  builderOpenComposite,
  builderSetEdges,
  builderSetNodes,
  builderSetSelectedNodes,
  builderUpdateStatusText,
} from 'redux/actions';

import ReactFlow, {
  Background,
  Connection,
  Controls,
  EdgeChange,
  MiniMap,
  NodeChange,
  Panel,
  addEdge,
  applyEdgeChanges,
  applyNodeChanges,
} from 'reactflow';

import Box from '@mui/material/Box';
import { useTheme } from '@mui/material/styles';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import dagre from 'dagre';
import BuilderEngine from './../BuilderEngine';
import GroupContextMenu from './../GroupContextMenu';
import NodeContextMenu from './../NodeContextMenu';
import SelectionContextMenu from './../SelectionContextMenu';

import { Edge, Node } from 'NodeMap/scene/Flow'; // Custom Node definition
import { edgeTypes, nodeTypes } from './ModuleTypes';

import 'reactflow/dist/style.css';
import './flow.css';

import * as styles from './flow.module.css';

const proOptions = {
  hideAttribution: true,
};

const getLayoutedElements = (
  nodes: Node[],
  edges: Edge[],
  direction = 'LR',
  node_spacing_x = 150,
  node_spacing_y = 50,
) => {
  // Typical node size for spacing
  const nodeWidth = node_spacing_x;
  const nodeHeight = node_spacing_y;

  // Allow dagre to determine layout
  const dagreGraph = new dagre.graphlib.Graph();
  dagreGraph.setDefaultEdgeLabel(() => ({}));
  dagreGraph.setGraph({
    rankdir: direction,
    marginx: 20,
    marginy: 20,
  });
  nodes.forEach((node) => {
    dagreGraph.setNode(node.id, { width: nodeWidth, height: nodeHeight });
  });
  edges.forEach((edge) => {
    dagreGraph.setEdge(edge.source, edge.target);
  });
  dagre.layout(dagreGraph);

  // Assign calculated positions to nodes
  const newnodes = nodes.map((node) => {
    const nodeWithPosition = dagreGraph.node(node.id);
    const newnode = JSON.parse(JSON.stringify(node));
    newnode.position = {
      x: nodeWithPosition.x - nodeWidth / 2,
      y: nodeWithPosition.y - nodeHeight / 2,
    };
    return newnode;
  });

  return newnodes;
};

const Flow = () => {
  const dispatch = useAppDispatch();
  const nodes = useAppSelector((state) => state.builder.nodes);
  const edges = useAppSelector((state) => state.builder.edges);
  const layout = useAppSelector((state) => state.settings.layout_direction);
  const edge_type = useAppSelector((state) => state.settings.edge_type);
  const node_spacing_x = useAppSelector((state) => state.settings.node_spacing_x);
  const node_spacing_y = useAppSelector((state) => state.settings.node_spacing_y);
  const snapToGrid = useAppSelector((state) => state.settings.snap_to_grid);
  const activeTab = useAppSelector((state) =>
    state.builder.tabs.find((tab) => tab.id === state.builder.activeTabId),
  );
  const readOnly = activeTab?.readonly ?? false;
  const theme = useTheme();
  const [reactFlowInstance, setReactFlowInstance] = useState(null);
  const [interactive] = useState(true);
  const [showNodeContextMenu, setShowNodeContextMenu] = useState(null);
  const [showSelectionContextMenu, setShowSelectionContextMenu] = useState(null);
  const [showGroupContextMenu, setShowGroupContextMenu] = useState(null);
  const ref = useRef(null);

  const onNodesChange = (changes: NodeChange[]) => {
    if (readOnly) return;
    // Allow node removal to be handled by onNodesDelete
    if (changes.some((change) => change.type === 'remove')) {
      return;
    }
    // Otherwise, apply changes to nodes
    dispatch(builderSetNodes(applyNodeChanges(changes, nodes)));
  };

  const onEdgesChange = (changes: EdgeChange[]) => {
    if (readOnly) return;
    dispatch(builderSetEdges(applyEdgeChanges(changes, edges)));
  };

  const onConnect = (connection: Connection) => {
    if (readOnly) return;
    dispatch(builderSetEdges(addEdge({ ...connection, type: edge_type }, edges)));
  };

  const closeContextMenus = () => {
    setShowNodeContextMenu(null);
    setShowGroupContextMenu(null);
    setShowSelectionContextMenu(null);
  };

  const onNodeClick = (event: React.MouseEvent, node: Node) => {
    closeContextMenus();
    dispatch(builderNodeSelected(node));
  };

  const onNodeDoubleClick = (event: React.MouseEvent, node: Node) => {
    event.stopPropagation();
    const entry = node.data.config as Record<string, unknown>;
    if (entry.composite) dispatch(builderOpenComposite(node.id));
  };

  const positionContextMenu = (event: React.MouseEvent) => {
    // Position context menu; right-align if it is too close to the edge of the pane
    const pane = ref.current.getBoundingClientRect();
    return {
      top: event.clientY - pane.top < pane.height - 200 && event.clientY - pane.top,
      bottom:
        event.clientY - pane.top >= pane.height - 200 && pane.height - (event.clientY - pane.top),
      left: event.clientX - pane.left < pane.width - 200 && event.clientX - pane.left,
      right:
        event.clientX - pane.left >= pane.width - 200 && pane.width - (event.clientX - pane.left),
    };
  };

  const onNodeContextMenu = (event: React.MouseEvent, node: Node) => {
    // Prevent native context menu from showing
    event.preventDefault();
    if (readOnly) return;
    // Close module parameters pane (if open)
    dispatch(builderNodeDeselected());
    // Open relevant context menu
    if (node.type === 'group') {
      setShowGroupContextMenu({ id: node.id, ...positionContextMenu(event) });
    } else {
      setShowNodeContextMenu({ id: node.id, ...positionContextMenu(event) });
    }
  };

  const onNodesDelete = (removed_nodes: Node[]) => {
    if (readOnly) return;
    // Strip any active links to the removed nodes
    // Close module parameters pane (if open)
    dispatch(builderNodeDeselected());
    console.log('Removed nodes: ', removed_nodes);
  };

  const onPaneClick = useCallback(() => {
    console.debug('Node pane click');
    // Close context menus (if open)
    closeContextMenus();
    // Close module parameters pane (if open)
    dispatch(builderNodeDeselected());
  }, [dispatch]);

  const onDrop = (event) => {
    event.preventDefault();
    if (readOnly) return;
    const type = event.dataTransfer.getData('flow-diagram-node');
    // check if the dropped element is valid
    if (typeof type === 'undefined' || !type) {
      return;
    }
    const app = BuilderEngine.Instance;
    const data = JSON.parse(event.dataTransfer.getData('flow-diagram-node'));
    const point = reactFlowInstance.screenToFlowPosition({
      x: event.clientX,
      y: event.clientY,
    });
    if (!data.source) {
      dispatch(builderUpdateStatusText('Only v2 modules with an explicit source can be added.'));
      return;
    }
    const color = BuilderEngine.GetModuleTypeColor(data.type as string);
    const module_name = data.name as string;
    const newnode = {
      id: app.getUniqueNodeID(nodes),
      type: 'standard',
      data: {
        color,
        config: { ...data, name: app.EnsureUniqueName(module_name, nodes) },
      },
      position: point,
    } as Node;
    dispatch(builderAddNode(newnode));
    dispatch(builderUpdateStatusText('Module loaded.'));
    document.body.style.cursor = 'default';
  };

  const onDragOver = (event) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  };

  const onLayout = useCallback(
    (direction) => {
      const newnodes = getLayoutedElements(nodes, edges, direction, node_spacing_x, node_spacing_y);
      dispatch(builderSetNodes(newnodes));
    },
    [nodes, edges, dispatch],
  );

  // ***********************************************************************************
  // Selection context menu

  const handleSelectionContextMenu = (event) => {
    event.preventDefault();

    // Check if the right-click happened on the selection box
    if (event.target.closest('.react-flow__nodesselection')) {
      setShowSelectionContextMenu({ ...positionContextMenu(event) });
    }
  };

  const closeSelectionContextMenu = () => {
    setShowSelectionContextMenu(null);
  };

  const onSelectionChange = ({ nodes }) => {
    dispatch(builderSetSelectedNodes(nodes));
  };

  // ***********************************************************************************

  return (
    <Box
      sx={{ width: '100%', height: '100%' }}
      onContextMenu={handleSelectionContextMenu}
      onClick={closeSelectionContextMenu}
    >
      <ReactFlow
        ref={ref}
        className={styles.Canvas}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        nodes={nodes}
        edges={edges}
        onInit={setReactFlowInstance}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onNodeClick={onNodeClick}
        onNodeDoubleClick={onNodeDoubleClick}
        onNodeContextMenu={onNodeContextMenu}
        onNodesDelete={onNodesDelete}
        onPaneClick={onPaneClick}
        onDrop={onDrop}
        onDragOver={onDragOver}
        onSelectionChange={onSelectionChange}
        proOptions={proOptions}
        snapToGrid={snapToGrid}
        nodesDraggable={!readOnly}
        nodesConnectable={!readOnly}
      >
        <MiniMap
          pannable
          zoomable
          style={{
            width: 110,
            height: 70,
            backgroundColor: theme.palette.background.paper,
            border: `1px solid ${theme.palette.divider}`,
            borderRadius: 6,
          }}
          maskColor={theme.palette.action.disabledBackground}
          nodeColor={theme.palette.primary.main}
        />
        <Controls showInteractive={interactive} />
        <Background />
        <Panel position="top-right">
          <Button
            id="buttonReactflowArrange"
            onClick={() => onLayout(layout)}
            variant="contained"
            size="small"
          >
            Arrange
          </Button>
        </Panel>
        <Panel position="bottom-center">
          <Typography variant="caption" color="textSecondary">
            Shift-click to select multiple elements
          </Typography>
        </Panel>
        {
          /* Node context menu */
          showNodeContextMenu && <NodeContextMenu onClick={onPaneClick} {...showNodeContextMenu} />
        }
        {
          /* Selection context menu */
          showSelectionContextMenu && (
            <SelectionContextMenu onClick={onPaneClick} {...showSelectionContextMenu} />
          )
        }
        {
          /* Group context menu */
          showGroupContextMenu && (
            <GroupContextMenu onClick={onPaneClick} {...showGroupContextMenu} />
          )
        }
      </ReactFlow>
    </Box>
  );
};

export default Flow;
