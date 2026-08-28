import type { XYPosition } from '@xyflow/react'
import { getActiveFlow, useFlowStore } from '../store/flowStore'
import type { FlowNode, FlowNodeType } from '../nodes/types'
import { toolResult } from './types'
import { useWebMCPTool } from './useWebMCPTool'

/*
 * Registers the canvas as a set of WebMCP tools. Every tool calls the
 * exact same Zustand actions the UI uses — no parallel logic — and all
 * of them operate on the *currently active* flow (the visible tab).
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

const ACTIVE_FLOW_NOTE =
  'All canvas tools act on the currently active/visible flow tab only, ' +
  'never other tabs.'

function serializeFlow() {
  const state = useFlowStore.getState()
  const flow = state.flows[state.activeFlowId]
  const nodes = flow?.nodes ?? []
  const edges = flow?.edges ?? []
  return {
    flow: { id: state.activeFlowId, name: flow?.name ?? null },
    nodes: nodes.map((n) => {
      const data = n.data as Record<string, unknown>
      const { label, lastEditedBy: _b, lastEditedAt: _a, ...config } = data
      return {
        id: n.id,
        type: n.type,
        label,
        config,
        position: n.position,
        // Present only on the node(s) the user has selected on the canvas.
        ...(n.selected ? { selected: true } : {}),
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
  getActiveFlow()?.nodes.find((n) => n.id === id)

/* Relative placement helpers for add_node. */
type Direction = 'below' | 'above' | 'left' | 'right'
const DIRECTIONS: Direction[] = ['below', 'above', 'left', 'right']
const STEP_X = 260
const STEP_Y = 170

function offsetFrom(anchor: XYPosition, direction: Direction): XYPosition {
  switch (direction) {
    case 'above':
      return { x: anchor.x, y: anchor.y - STEP_Y }
    case 'left':
      return { x: anchor.x - STEP_X, y: anchor.y }
    case 'right':
      return { x: anchor.x + STEP_X, y: anchor.y }
    case 'below':
    default:
      return { x: anchor.x, y: anchor.y + STEP_Y }
  }
}

/* Nudge diagonally until the spot isn't stacked on an existing node. */
function freeSpot(pos: XYPosition, nodes: FlowNode[]): XYPosition {
  const clash = (q: XYPosition) =>
    nodes.some(
      (n) =>
        Math.abs(n.position.x - q.x) < 48 && Math.abs(n.position.y - q.y) < 48,
    )
  let p = { ...pos }
  for (let i = 0; i < 20 && clash(p); i += 1) {
    p = { x: p.x + 36, y: p.y + 36 }
  }
  return p
}

export function useCanvasTools() {
  useWebMCPTool({
    name: 'get_flow_state',
    description:
      'Return the currently active/visible flow as { flow, nodes, edges } ' +
      '— this is one tab only, not every flow. `flow` is { id, name }. ' +
      'Each node has id, type, label, config (type-specific fields like ' +
      'description / condition / variant), and position {x,y}. A node the ' +
      'user has selected on the canvas also has `selected: true` — use it ' +
      'as the anchor when the user refers to "the selected node" (there ' +
      'may be none, or more than one). Each edge has id, source, target, ' +
      'and sourceHandle/targetHandle (sourceHandle is "yes" or "no" for ' +
      'edges leaving a decision node, otherwise null). Call this first and ' +
      'after any change to see current state. ' +
      TYPES_SENTENCE,
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    execute: () => toolResult(serializeFlow()),
  })

  useWebMCPTool({
    name: 'add_node',
    description:
      'Add a new node to the active flow. ' +
      TYPES_SENTENCE +
      ' `label` is the visible title. Placement, in priority order: ' +
      '(1) explicit `position` {x,y} in canvas coords; ' +
      '(2) `near` (a node id) with optional `direction` ' +
      '("below" default | "above" | "left" | "right") — placed one step ' +
      'from that node and nudged clear of overlaps; ' +
      '(3) if neither is given and exactly one node is selected, placed ' +
      'below the selected node; ' +
      '(4) otherwise the canvas origin. ' +
      'Returns { success, nodeId }, or { success: false, error } if ' +
      '`near` refers to a missing node. ' +
      ACTIVE_FLOW_NOTE,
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
        near: { type: 'string' },
        direction: { type: 'string', enum: DIRECTIONS },
      },
      required: ['type', 'label'],
      additionalProperties: false,
    },
    execute: (args) => {
      const type = args.type as FlowNodeType
      const label = args.label as string
      const explicit = args.position as XYPosition | undefined
      const near = args.near as string | undefined
      const direction = (args.direction as Direction | undefined) ?? 'below'

      let position = explicit
      if (!position) {
        const nodes = getActiveFlow()?.nodes ?? []
        let anchor: FlowNode | undefined
        if (near !== undefined) {
          anchor = nodes.find((n) => n.id === near)
          if (!anchor) {
            return toolResult(
              { success: false, error: `Node "${near}" not found.` },
              true,
            )
          }
        } else {
          const selected = nodes.filter((n) => n.selected)
          if (selected.length === 1) anchor = selected[0]
        }
        if (anchor) {
          position = freeSpot(offsetFrom(anchor.position, direction), nodes)
        }
      }

      const nodeId = useFlowStore
        .getState()
        .addNode(type, position, { label }, 'agent')
      return toolResult({ success: true, nodeId })
    },
  })

  useWebMCPTool({
    name: 'connect_nodes',
    description:
      'Draw a directed edge from one node to another (source → target) ' +
      'in the active flow. For a decision node source, pass sourceHandle ' +
      '"yes" or "no" to pick the branch; leave it out for any other node ' +
      'type. Note nodes cannot be connected. If either node id no longer ' +
      'exists the call returns { success: false, error } rather than ' +
      'throwing. Returns { success: true } on success.',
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
      useFlowStore
        .getState()
        .addEdge(sourceId, targetId, sourceHandle, 'agent')
      return toolResult({ success: true })
    },
  })

  useWebMCPTool({
    name: 'move_node',
    description:
      'Reposition a node in the active flow. `position` is absolute ' +
      'canvas coordinates {x,y} (same space as get_flow_state positions ' +
      'and node width/height ~160–200px). Returns { success: false, error } ' +
      'if the node id does not exist, otherwise { success: true }.',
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
      useFlowStore.getState().moveNode(nodeId, position, 'agent')
      return toolResult({ success: true })
    },
  })

  useWebMCPTool({
    name: 'update_node_config',
    description:
      "Merge fields into a node's data in the active flow. Use \"label\" " +
      'to rename; "description" for process/io; "condition" for decision ' +
      '(the text shown under the diamond, e.g. "latency > 2s"); "variant" ' +
      '("start" or "end") for start_end. Only the keys you pass are ' +
      'changed. Returns { success: false, error } if the node id does not ' +
      'exist, otherwise { success: true }.',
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
      useFlowStore.getState().updateNodeConfig(nodeId, config, 'agent')
      return toolResult({ success: true })
    },
  })

  useWebMCPTool({
    name: 'delete_node',
    description:
      'Remove a node and every edge attached to it, in the active flow. ' +
      'Returns { success: false, error } if the node id does not exist, ' +
      'otherwise { success: true }.',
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
