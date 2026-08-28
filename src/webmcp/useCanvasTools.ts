import type { XYPosition } from '@xyflow/react'
import { useFlowStore } from '../store/flowStore'
import type { FlowNode, FlowNodeType } from '../nodes/types'
import { toolResult } from './types'
import { useWebMCPTool } from './useWebMCPTool'

/*
 * Registers the canvas as a set of WebMCP tools. Every tool calls the
 * exact same Zustand actions the UI uses — no parallel logic — so an
 * agent and a human are editing one shared graph.
 *
 * There is no separate context channel in the current WebMCP spec, so
 * each `description` carries what the agent needs: the five node types
 * and the decision-handle convention.
 */

const NODE_TYPES: FlowNodeType[] = [
  'start_end',
  'process',
  'decision',
  'io',
  'note',
]

const TYPES_SENTENCE =
  'Valid node types: "start_end" (rounded pill; data.variant is "start" or "end"), ' +
  '"process" (rectangle; optional data.description), ' +
  '"decision" (diamond; optional data.condition; has two source handles "yes" and "no"), ' +
  '"io" (parallelogram; optional data.description), ' +
  '"note" (dashed box, annotation only — cannot be connected).'

function serializeFlow() {
  const { nodes, edges } = useFlowStore.getState()
  return {
    nodes: nodes.map((n) => {
      const data = n.data as Record<string, unknown>
      const { label, lastEditedBy: _b, lastEditedAt: _a, ...config } = data
      return {
        id: n.id,
        type: n.type,
        label,
        config,
        position: n.position,
      }
    }),
    edges: edges.map((e) => ({
      id: e.id,
      source: e.source,
      target: e.target,
      sourceHandle: e.sourceHandle ?? null,
      targetHandle: e.targetHandle ?? null,
    })),
  }
}

const findNode = (id: unknown): FlowNode | undefined =>
  useFlowStore.getState().nodes.find((n) => n.id === id)

export function useCanvasTools() {
  useWebMCPTool({
    name: 'get_flow_state',
    description:
      'Return the entire flowchart as { nodes, edges }. Each node has id, ' +
      'type, label, config (type-specific fields like description / ' +
      'condition / variant), and position {x,y}. Each edge has id, source, ' +
      'target, and sourceHandle/targetHandle (sourceHandle is "yes" or ' +
      '"no" for edges leaving a decision node, otherwise null). Call this ' +
      'first and after any change to see current state. ' +
      TYPES_SENTENCE,
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    execute: () => toolResult(serializeFlow()),
  })

  useWebMCPTool({
    name: 'add_node',
    description:
      'Add a new node to the canvas. ' +
      TYPES_SENTENCE +
      ' `label` is the visible title. `position` is optional canvas ' +
      'coordinates {x,y}; omit to drop at the origin and move it later ' +
      'with move_node. Returns { success, nodeId }.',
    inputSchema: {
      type: 'object',
      properties: {
        type: { type: 'string', enum: NODE_TYPES },
        label: { type: 'string' },
        position: {
          type: 'object',
          properties: { x: { type: 'number' }, y: { type: 'number' } },
          required: ['x', 'y'],
        },
      },
      required: ['type', 'label'],
      additionalProperties: false,
    },
    execute: (args) => {
      const type = args.type as FlowNodeType
      const label = args.label as string
      const position = args.position as XYPosition | undefined
      const nodeId = useFlowStore
        .getState()
        .addNode(type, position, { label })
      return toolResult({ success: true, nodeId })
    },
  })

  useWebMCPTool({
    name: 'connect_nodes',
    description:
      'Draw a directed edge from one node to another (source → target). ' +
      'For a decision node source, pass sourceHandle "yes" or "no" to pick ' +
      'the branch; leave it out for any other node type. Note nodes cannot ' +
      'be connected. If either node id no longer exists the call returns ' +
      '{ success: false, error } rather than throwing. Returns ' +
      '{ success: true } on success.',
    inputSchema: {
      type: 'object',
      properties: {
        sourceId: { type: 'string' },
        targetId: { type: 'string' },
        sourceHandle: { type: 'string', enum: ['yes', 'no'] },
      },
      required: ['sourceId', 'targetId'],
      additionalProperties: false,
    },
    execute: (args) => {
      const sourceId = args.sourceId as string
      const targetId = args.targetId as string
      const sourceHandle = (args.sourceHandle as string | undefined) ?? null

      if (!findNode(sourceId)) {
        return toolResult(
          { success: false, error: `Source node "${sourceId}" not found.` },
          true,
        )
      }
      if (!findNode(targetId)) {
        return toolResult(
          { success: false, error: `Target node "${targetId}" not found.` },
          true,
        )
      }
      useFlowStore.getState().addEdge(sourceId, targetId, sourceHandle)
      return toolResult({ success: true })
    },
  })

  useWebMCPTool({
    name: 'move_node',
    description:
      'Reposition a node. `position` is absolute canvas coordinates ' +
      '{x,y} (same space as get_flow_state positions and node width/height ' +
      '~160–200px). Returns { success: false, error } if the node id does ' +
      'not exist, otherwise { success: true }.',
    inputSchema: {
      type: 'object',
      properties: {
        nodeId: { type: 'string' },
        position: {
          type: 'object',
          properties: { x: { type: 'number' }, y: { type: 'number' } },
          required: ['x', 'y'],
        },
      },
      required: ['nodeId', 'position'],
      additionalProperties: false,
    },
    execute: (args) => {
      const nodeId = args.nodeId as string
      const position = args.position as XYPosition
      if (!findNode(nodeId)) {
        return toolResult(
          { success: false, error: `Node "${nodeId}" not found.` },
          true,
        )
      }
      useFlowStore.getState().moveNode(nodeId, position)
      return toolResult({ success: true })
    },
  })

  useWebMCPTool({
    name: 'update_node_config',
    description:
      'Merge fields into a node\'s data. Use "label" to rename; ' +
      '"description" for process/io; "condition" for decision (the text ' +
      'shown under the diamond, e.g. "latency > 2s"); "variant" ("start" ' +
      'or "end") for start_end. Only the keys you pass are changed. ' +
      'Returns { success: false, error } if the node id does not exist, ' +
      'otherwise { success: true }.',
    inputSchema: {
      type: 'object',
      properties: {
        nodeId: { type: 'string' },
        config: { type: 'object', additionalProperties: true },
      },
      required: ['nodeId', 'config'],
      additionalProperties: false,
    },
    execute: (args) => {
      const nodeId = args.nodeId as string
      const config = (args.config ?? {}) as Partial<FlowNode['data']>
      if (!findNode(nodeId)) {
        return toolResult(
          { success: false, error: `Node "${nodeId}" not found.` },
          true,
        )
      }
      useFlowStore.getState().updateNodeConfig(nodeId, config)
      return toolResult({ success: true })
    },
  })

  useWebMCPTool({
    name: 'delete_node',
    description:
      'Remove a node and every edge attached to it. Returns ' +
      '{ success: false, error } if the node id does not exist, otherwise ' +
      '{ success: true }.',
    inputSchema: {
      type: 'object',
      properties: { nodeId: { type: 'string' } },
      required: ['nodeId'],
      additionalProperties: false,
    },
    execute: (args) => {
      const nodeId = args.nodeId as string
      if (!findNode(nodeId)) {
        return toolResult(
          { success: false, error: `Node "${nodeId}" not found.` },
          true,
        )
      }
      useFlowStore.getState().deleteNode(nodeId)
      return toolResult({ success: true })
    },
  })
}
