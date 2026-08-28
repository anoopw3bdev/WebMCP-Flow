import {
  addEdge,
  applyEdgeChanges,
  applyNodeChanges,
  type Connection,
  type Edge,
  type EdgeChange,
  type NodeChange,
  type XYPosition,
} from '@xyflow/react'
import { create } from 'zustand'
import { initialEdges, initialNodes } from '../data/initialFlow'
import { defaultNodeData, type FlowNode, type FlowNodeType } from '../nodes/types'

/*
 * Canvas store (Zustand). Single source of truth for the graph —
 * driven by the canvas, the shape sidebar, the config panel, and
 * (next step) the agent via WebMCP tool calls. A vanilla store so
 * non-React callers can read/write it too.
 */

let nodeSeq = 0
const nextNodeId = (type: FlowNodeType) => `node-${++nodeSeq}-${type}`

type FlowState = {
  nodes: FlowNode[]
  edges: Edge[]

  onNodesChange: (changes: NodeChange<FlowNode>[]) => void
  onEdgesChange: (changes: EdgeChange[]) => void
  onConnect: (connection: Connection) => void

  addNode: (
    type: FlowNodeType,
    position?: XYPosition,
    data?: Partial<FlowNode['data']>,
  ) => string
  updateNodeConfig: (id: string, config: Partial<FlowNode['data']>) => void
  deleteNode: (id: string) => void
}

export const useFlowStore = create<FlowState>((set, get) => ({
  nodes: initialNodes,
  edges: initialEdges,

  onNodesChange: (changes) => {
    set({ nodes: applyNodeChanges(changes, get().nodes) as FlowNode[] })
  },
  onEdgesChange: (changes) => {
    set({ edges: applyEdgeChanges(changes, get().edges) })
  },
  onConnect: (connection) => {
    set({ edges: addEdge(connection, get().edges) })
  },

  addNode: (type, position = { x: 0, y: 0 }, data) => {
    const id = nextNodeId(type)
    const node = {
      id,
      type,
      position,
      data: { ...defaultNodeData[type], ...data },
    } as FlowNode
    set({ nodes: [...get().nodes, node] })
    return id
  },

  updateNodeConfig: (id, config) => {
    set({
      nodes: get().nodes.map((n) =>
        n.id === id
          ? ({ ...n, data: { ...n.data, ...config } } as FlowNode)
          : n,
      ),
    })
  },

  deleteNode: (id) => {
    set({
      nodes: get().nodes.filter((n) => n.id !== id),
      edges: get().edges.filter((e) => e.source !== id && e.target !== id),
    })
  },
}))

/* The single selected node, or null when the selection isn't exactly one. */
export function useSelectedNode(): FlowNode | null {
  return useFlowStore((s) => {
    const selected = s.nodes.filter((n) => n.selected)
    return selected.length === 1 ? selected[0] : null
  })
}
