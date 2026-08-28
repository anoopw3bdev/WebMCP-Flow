import {
  addEdge as rfAddEdge,
  applyEdgeChanges,
  applyNodeChanges,
  type Connection,
  type Edge,
  type EdgeChange,
  type NodeChange,
  type XYPosition,
} from '@xyflow/react'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { initialEdges, initialNodes } from '../data/initialFlow'
import { defaultNodeData, type FlowNode, type FlowNodeType } from '../nodes/types'

/*
 * Canvas store (Zustand). Single source of truth for the graph —
 * driven by the canvas, the shape sidebar, the config panel, and
 * the agent via WebMCP tool calls. A vanilla store so non-React
 * callers can read/write it too.
 *
 * Persisted to localStorage: only `nodes` and `edges` (see
 * `partialize`). Transient React Flow flags and the agent-edit
 * markers (`lastEditedBy` / `lastEditedAt`) are stripped so a
 * reloaded page never shows a stale "agent glow".
 */

const STORAGE_KEY = 'flowchart-storage'

/*
 * Collision-proof id derived from what's already on the canvas — a
 * plain counter would restart at 0 on reload and clash with persisted
 * agent-added nodes.
 */
const nextNodeId = (type: FlowNodeType, existing: FlowNode[]) => {
  const used = new Set(existing.map((n) => n.id))
  let n = existing.length + 1
  while (used.has(`node-${n}-${type}`)) n += 1
  return `node-${n}-${type}`
}

const freshStarter = () => ({
  nodes: structuredClone(initialNodes),
  edges: structuredClone(initialEdges),
})

/* Drop agent-edit markers from node data before persisting. */
function stripEditMeta(data: FlowNode['data']): FlowNode['data'] {
  const clone: Record<string, unknown> = { ...data }
  delete clone.lastEditedBy
  delete clone.lastEditedAt
  return clone as FlowNode['data']
}

/* What actually goes to localStorage: a clean node/edge snapshot. */
function toPersisted(nodes: FlowNode[], edges: Edge[]) {
  return {
    nodes: nodes.map(({ selected: _s, dragging: _d, ...node }) => ({
      ...node,
      data: stripEditMeta(node.data),
    })),
    edges,
  }
}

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
  addEdge: (
    source: string,
    target: string,
    sourceHandle?: string | null,
  ) => string
  moveNode: (id: string, position: XYPosition) => void
  updateNodeConfig: (id: string, config: Partial<FlowNode['data']>) => void
  deleteNode: (id: string) => void
  resetToStarter: () => void
}

export const useFlowStore = create<FlowState>()(
  persist(
    (set, get) => ({
      ...freshStarter(),

      onNodesChange: (changes) => {
        set({ nodes: applyNodeChanges(changes, get().nodes) as FlowNode[] })
      },
      onEdgesChange: (changes) => {
        set({ edges: applyEdgeChanges(changes, get().edges) })
      },
      onConnect: (connection) => {
        set({ edges: rfAddEdge(connection, get().edges) })
      },

      addNode: (type, position = { x: 0, y: 0 }, data) => {
        const id = nextNodeId(type, get().nodes)
        const node = {
          id,
          type,
          position,
          data: { ...defaultNodeData[type], ...data },
        } as FlowNode
        set({ nodes: [...get().nodes, node] })
        return id
      },

      // Same connection path as the UI's onConnect, addressable by id.
      addEdge: (source, target, sourceHandle = null) => {
        const id = `edge-${source}:${sourceHandle ?? 'out'}-${target}`
        set({
          edges: rfAddEdge(
            { id, source, target, sourceHandle, targetHandle: null },
            get().edges,
          ),
        })
        return id
      },

      // Same change path as a UI drag, so behaviour stays identical.
      moveNode: (id, position) => {
        set({
          nodes: applyNodeChanges(
            [{ id, type: 'position', position }],
            get().nodes,
          ) as FlowNode[],
        })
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
          edges: get().edges.filter(
            (e) => e.source !== id && e.target !== id,
          ),
        })
      },

      // Restore the pre-seeded starter flow. The persist middleware
      // writes this new state straight back to localStorage.
      resetToStarter: () => {
        set(freshStarter())
      },
    }),
    {
      name: STORAGE_KEY,
      // Persist only the graph — never the action functions.
      partialize: (state) => toPersisted(state.nodes, state.edges),
      // Belt-and-suspenders: even if a stale payload somehow carries
      // agent-edit markers, scrub them on the way back in so a
      // reloaded page can't show a leftover glow/badge.
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<
          Pick<FlowState, 'nodes' | 'edges'>
        >
        return {
          ...current,
          edges: p.edges ?? current.edges,
          nodes: (p.nodes ?? current.nodes).map((n) => ({
            ...n,
            data: stripEditMeta(n.data),
          })) as FlowNode[],
        }
      },
    },
  ),
)

/* The single selected node, or null when the selection isn't exactly one. */
export function useSelectedNode(): FlowNode | null {
  return useFlowStore((s) => {
    const selected = s.nodes.filter((n) => n.selected)
    return selected.length === 1 ? selected[0] : null
  })
}
