import {
  addEdge as rfAddEdge,
  applyEdgeChanges,
  applyNodeChanges,
  MarkerType,
  type Connection,
  type Edge,
  type EdgeChange,
  type NodeChange,
  type XYPosition,
} from '@xyflow/react'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { DEFAULT_EDGE_TYPE } from '../edges'
import {
  defaultNodeData,
  type EditSource,
  type FlowNode,
  type FlowNodeType,
} from '../nodes/types'

/*
 * Canvas store (Zustand). Holds many independent flows keyed by id
 * (`flows`), an ordered `flowOrder` for the tab bar, and `activeFlowId`.
 * Every graph action operates on the *active* flow only — the canvas,
 * the shape sidebar, the config panel, and the WebMCP agent all edit
 * whichever flow is currently visible.
 *
 * Persisted to localStorage: all flows, the tab order, and which tab
 * was active. Transient React Flow flags and the agent-edit markers
 * (`lastEditedBy` / `lastEditedAt`) are stripped so a reloaded page
 * never shows a stale "agent glow".
 */

const STORAGE_KEY = 'flowchart-storage'

export type Flow = {
  name: string
  nodes: FlowNode[]
  edges: Edge[]
}

const EMPTY_NODES: FlowNode[] = []
const EMPTY_EDGES: Edge[] = []

/*
 * Collision-proof node id derived from what's already on the canvas —
 * a plain counter would restart at 0 on reload and clash with persisted
 * agent-added nodes.
 */
const nextNodeId = (type: FlowNodeType, existing: FlowNode[]) => {
  const used = new Set(existing.map((n) => n.id))
  let n = existing.length + 1
  while (used.has(`node-${n}-${type}`)) n += 1
  return `node-${n}-${type}`
}

const nextFlowNumber = (order: string[]) => {
  let n = order.length + 1
  while (order.includes(`flow-${n}`)) n += 1
  return n
}

/* Bumped per clone so cloned ids never collide across clone operations. */
let cloneOpSeq = 0

/* A new flow starts empty — no pre-built nodes or edges. */
const emptyGraph = (): { nodes: FlowNode[]; edges: Edge[] } => ({
  nodes: [],
  edges: [],
})

/*
 * Arrowhead put on every edge so flow direction reads at a glance.
 * `color: 'context-stroke'` makes the arrow inherit the edge path's
 * stroke, so it stays in sync with the hover / selected colour.
 */
const arrowMarker = (): Edge['markerEnd'] => ({
  type: MarkerType.ArrowClosed,
  color: 'context-stroke',
})

/* Stamp applied to a node/edge on every store mutation. */
const editStamp = (by: EditSource) => ({
  lastEditedBy: by,
  lastEditedAt: Date.now(),
})

/* Drop agent-edit markers from a data bag before persisting. */
function stripEditMeta<T extends object>(data: T): T {
  const clone = { ...data } as Record<string, unknown>
  delete clone.lastEditedBy
  delete clone.lastEditedAt
  return clone as T
}

/* A clean node snapshot: no transient RF flags, no agent-edit markers. */
function cleanNode({
  selected: _s,
  dragging: _d,
  ...node
}: FlowNode): FlowNode {
  return { ...node, data: stripEditMeta(node.data) } as FlowNode
}

/* Same, for edges — the edit markers live on `edge.data`. Also
 * back-fills the arrowhead so edges saved before arrows existed still
 * show direction after a reload. */
function cleanEdge(edge: Edge): Edge {
  const markerEnd = edge.markerEnd ?? arrowMarker()
  if (!edge.data) return { ...edge, markerEnd }
  const rest = stripEditMeta(edge.data)
  return {
    ...edge,
    markerEnd,
    data: Object.keys(rest).length > 0 ? rest : undefined,
  }
}

type FlowState = {
  flows: Record<string, Flow>
  flowOrder: string[]
  activeFlowId: string

  // --- tab management ---
  createFlow: () => string
  /**
   * Duplicate a flow into a new tab ("Copy of <name>") and switch to
   * it. Nodes and edges are deep-copied with fresh unique ids (originals
   * never reused), so the two flows can be edited fully independently.
   * Agent-edit markers are dropped. Returns the new flow's id.
   */
  cloneFlow: (sourceFlowId: string) => string
  /**
   * Load an already-validated { name, nodes, edges } as a brand-new tab
   * and switch to it (used by the shared-link loader). Edges are
   * normalised (type + arrowhead); node/edge ids are kept as given.
   */
  importFlow: (flow: {
    name: string
    nodes: FlowNode[]
    edges: Edge[]
  }) => string
  closeFlow: (id: string) => void
  renameFlow: (id: string, name: string) => void
  setActiveFlow: (id: string) => void
  clearActiveFlow: () => void
  /** Wipe every flow AND the localStorage key; reset to one default flow. */
  clearAllData: () => void

  // --- active-flow graph actions ---
  onNodesChange: (changes: NodeChange<FlowNode>[]) => void
  onEdgesChange: (changes: EdgeChange[]) => void
  onConnect: (connection: Connection) => void

  addNode: (
    type: FlowNodeType,
    position?: XYPosition,
    data?: Partial<FlowNode['data']>,
    by?: EditSource,
  ) => string
  addEdge: (
    source: string,
    target: string,
    sourceHandle?: string | null,
    by?: EditSource,
  ) => string
  moveNode: (id: string, position: XYPosition, by?: EditSource) => void
  updateNodeConfig: (
    id: string,
    config: Partial<FlowNode['data']>,
    by?: EditSource,
  ) => void
  deleteNode: (id: string) => void
  /** Remove a single edge by id (nodes stay). */
  removeEdge: (edgeId: string) => void
  /**
   * Split the edge from sourceId → targetId with a new node:
   * removes that edge, adds the node at the midpoint, and reconnects
   * source → new → target (keeping the original edge's sourceHandle on
   * the first new edge). Throws if the two aren't directly connected.
   * Returns the new node's id.
   */
  insertNodeBetween: (
    sourceId: string,
    targetId: string,
    newNodeType: FlowNodeType,
    newNodeLabel: string,
    by?: EditSource,
  ) => string
}

function makeInitialState() {
  const id = 'flow-1'
  return {
    flows: { [id]: { name: 'Flow 1', ...emptyGraph() } },
    flowOrder: [id],
    activeFlowId: id,
  }
}

export const useFlowStore = create<FlowState>()(
  persist(
    (set, get) => {
      // Apply a patch to the currently active flow.
      const patchActive = (patch: (flow: Flow) => Partial<Flow>) => {
        const { flows, activeFlowId } = get()
        const flow = flows[activeFlowId]
        if (!flow) return
        set({
          flows: { ...flows, [activeFlowId]: { ...flow, ...patch(flow) } },
        })
      }

      return {
        ...makeInitialState(),

        createFlow: () => {
          const { flows, flowOrder } = get()
          const n = nextFlowNumber(flowOrder)
          const id = `flow-${n}`
          set({
            flows: { ...flows, [id]: { name: `Flow ${n}`, ...emptyGraph() } },
            flowOrder: [...flowOrder, id],
            activeFlowId: id,
          })
          return id
        },

        cloneFlow: (sourceFlowId) => {
          const { flows, flowOrder } = get()
          const src = flows[sourceFlowId]
          if (!src) {
            throw new Error(`cloneFlow: flow "${sourceFlowId}" not found`)
          }

          cloneOpSeq += 1
          const tag = `copy${cloneOpSeq}`

          // old node id -> fresh node id
          const idMap = new Map<string, string>()
          src.nodes.forEach((n) => idMap.set(n.id, `${n.id}-${tag}`))

          const nodes: FlowNode[] = src.nodes.map((n) => {
            const copy = structuredClone(n) as FlowNode &
              Record<string, unknown>
            delete copy.selected
            delete copy.dragging
            const data = { ...copy.data } as Record<string, unknown>
            delete data.lastEditedBy
            delete data.lastEditedAt
            return {
              ...copy,
              id: idMap.get(n.id) as string,
              data,
            } as FlowNode
          })

          const edges: Edge[] = src.edges.map((e, i) => {
            const copy = structuredClone(e) as Edge & Record<string, unknown>
            delete copy.selected
            const source = idMap.get(e.source) ?? e.source
            const target = idMap.get(e.target) ?? e.target
            let data: Record<string, unknown> | undefined
            if (copy.data) {
              data = { ...(copy.data as Record<string, unknown>) }
              delete data.lastEditedBy
              delete data.lastEditedAt
              if (Object.keys(data).length === 0) data = undefined
            }
            return {
              ...copy,
              id: `edge-${tag}-${i}-${source}:${e.sourceHandle ?? 'out'}-${target}`,
              source,
              target,
              data,
            } as Edge
          })

          const newFlowId = `flow-${nextFlowNumber(flowOrder)}`
          set({
            flows: {
              ...flows,
              [newFlowId]: { name: `Copy of ${src.name}`, nodes, edges },
            },
            flowOrder: [...flowOrder, newFlowId],
            activeFlowId: newFlowId,
          })
          return newFlowId
        },

        importFlow: (flow) => {
          const { flows, flowOrder } = get()
          const newFlowId = `flow-${nextFlowNumber(flowOrder)}`
          const edges = flow.edges.map((e) => ({
            ...e,
            type: DEFAULT_EDGE_TYPE,
            markerEnd: e.markerEnd ?? arrowMarker(),
          }))
          set({
            flows: {
              ...flows,
              [newFlowId]: { name: flow.name, nodes: flow.nodes, edges },
            },
            flowOrder: [...flowOrder, newFlowId],
            activeFlowId: newFlowId,
          })
          return newFlowId
        },

        closeFlow: (id) => {
          const { flows, flowOrder, activeFlowId } = get()
          if (flowOrder.length <= 1) return // never close the last tab
          const idx = flowOrder.indexOf(id)
          if (idx === -1) return

          const nextOrder = flowOrder.filter((f) => f !== id)
          const { [id]: _removed, ...nextFlows } = flows
          const nextActive =
            activeFlowId === id
              ? nextOrder[Math.min(idx, nextOrder.length - 1)]
              : activeFlowId

          set({
            flows: nextFlows,
            flowOrder: nextOrder,
            activeFlowId: nextActive,
          })
        },

        renameFlow: (id, name) => {
          const { flows } = get()
          const flow = flows[id]
          if (!flow) return
          const trimmed = name.trim() || flow.name
          set({ flows: { ...flows, [id]: { ...flow, name: trimmed } } })
        },

        setActiveFlow: (id) => {
          if (get().flows[id]) set({ activeFlowId: id })
        },

        clearAllData: () => {
          // Drop the persisted blob entirely, not just in-memory state.
          try {
            localStorage.removeItem(STORAGE_KEY)
          } catch {
            /* storage unavailable — nothing to remove */
          }
          // Back to a single default (empty) flow, set as the active tab.
          // The persist middleware will re-create the key from this
          // clean state on the next tick.
          set(makeInitialState())
        },

        onNodesChange: (changes) =>
          patchActive((f) => ({
            nodes: applyNodeChanges(changes, f.nodes) as FlowNode[],
          })),

        onEdgesChange: (changes) =>
          patchActive((f) => ({
            edges: applyEdgeChanges(changes, f.edges),
          })),

        onConnect: (connection) =>
          patchActive((f) => ({
            edges: rfAddEdge(
              {
                ...connection,
                type: DEFAULT_EDGE_TYPE,
                markerEnd: arrowMarker(),
              },
              f.edges,
            ),
          })),

        addNode: (type, position = { x: 0, y: 0 }, data, by = 'user') => {
          const { flows, activeFlowId } = get()
          const flow = flows[activeFlowId]
          const id = nextNodeId(type, flow?.nodes ?? [])
          const node = {
            id,
            type,
            position,
            data: { ...defaultNodeData[type], ...data, ...editStamp(by) },
          } as FlowNode
          patchActive((f) => ({ nodes: [...f.nodes, node] }))
          return id
        },

        // Same connection path as the UI's onConnect, addressable by id.
        addEdge: (source, target, sourceHandle = null, by = 'user') => {
          const id = `edge-${source}:${sourceHandle ?? 'out'}-${target}`
          patchActive((f) => ({
            edges: rfAddEdge(
              {
                id,
                source,
                target,
                sourceHandle,
                targetHandle: null,
                type: DEFAULT_EDGE_TYPE,
                markerEnd: arrowMarker(),
                data: editStamp(by),
              },
              f.edges,
            ),
          }))
          return id
        },

        // Same change path as a UI drag, so behaviour stays identical.
        moveNode: (id, position, by = 'user') =>
          patchActive((f) => ({
            nodes: applyNodeChanges(
              [{ id, type: 'position', position }],
              f.nodes,
            ).map((n) =>
              n.id === id
                ? ({ ...n, data: { ...n.data, ...editStamp(by) } } as FlowNode)
                : (n as FlowNode),
            ),
          })),

        updateNodeConfig: (id, config, by = 'user') =>
          patchActive((f) => ({
            nodes: f.nodes.map((n) =>
              n.id === id
                ? ({
                    ...n,
                    data: { ...n.data, ...config, ...editStamp(by) },
                  } as FlowNode)
                : n,
            ),
          })),

        deleteNode: (id) =>
          patchActive((f) => ({
            nodes: f.nodes.filter((n) => n.id !== id),
            edges: f.edges.filter(
              (e) => e.source !== id && e.target !== id,
            ),
          })),

        removeEdge: (edgeId) =>
          patchActive((f) => ({
            edges: f.edges.filter((e) => e.id !== edgeId),
          })),

        insertNodeBetween: (
          sourceId,
          targetId,
          newNodeType,
          newNodeLabel,
          by = 'user',
        ) => {
          const flow = get().flows[get().activeFlowId]
          if (!flow) throw new Error('insertNodeBetween: no active flow')

          const edge = flow.edges.find(
            (e) => e.source === sourceId && e.target === targetId,
          )
          if (!edge) {
            throw new Error(
              `insertNodeBetween: no direct edge from "${sourceId}" to "${targetId}"`,
            )
          }
          const src = flow.nodes.find((n) => n.id === sourceId)
          const tgt = flow.nodes.find((n) => n.id === targetId)
          if (!src || !tgt) {
            throw new Error(
              'insertNodeBetween: source or target node no longer exists',
            )
          }

          const newId = nextNodeId(newNodeType, flow.nodes)
          const newNode = {
            id: newId,
            type: newNodeType,
            position: {
              x: (src.position.x + tgt.position.x) / 2,
              y: (src.position.y + tgt.position.y) / 2,
            },
            data: {
              ...defaultNodeData[newNodeType],
              label: newNodeLabel,
              ...editStamp(by),
            },
          } as FlowNode

          const preservedHandle = edge.sourceHandle ?? null
          const inEdge: Edge = {
            id: `edge-${sourceId}:${preservedHandle ?? 'out'}-${newId}`,
            source: sourceId,
            target: newId,
            sourceHandle: preservedHandle,
            targetHandle: null,
            type: DEFAULT_EDGE_TYPE,
            markerEnd: arrowMarker(),
            data: editStamp(by),
          }
          const outEdge: Edge = {
            id: `edge-${newId}:out-${targetId}`,
            source: newId,
            target: targetId,
            sourceHandle: null,
            targetHandle: null,
            type: DEFAULT_EDGE_TYPE,
            markerEnd: arrowMarker(),
            data: editStamp(by),
          }

          patchActive((f) => ({
            nodes: [...f.nodes, newNode],
            edges: [
              ...f.edges.filter((e) => e.id !== edge.id),
              inEdge,
              outEdge,
            ],
          }))
          return newId
        },

        // Empty the active flow's canvas.
        clearActiveFlow: () => patchActive(() => emptyGraph()),
      }
    },
    {
      name: STORAGE_KEY,
      // Bump to invalidate older payloads (which carried a pre-built
      // starter flow that is no longer wanted). Older data is dropped.
      version: 2,
      migrate: () => ({}),
      // Persist every flow, the tab order, and the active tab — never
      // the action functions.
      partialize: (state) => ({
        flows: Object.fromEntries(
          Object.entries(state.flows).map(([id, f]) => [
            id,
            {
              name: f.name,
              nodes: f.nodes.map(cleanNode),
              edges: f.edges.map(cleanEdge),
            },
          ]),
        ),
        flowOrder: state.flowOrder,
        activeFlowId: state.activeFlowId,
      }),
      // Rebuild flows from storage, scrubbing agent-edit markers on the
      // way in and repairing anything inconsistent.
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Record<string, unknown>

        const rawFlows = p.flows as
          | Record<string, Partial<Flow>>
          | undefined
        const rawOrder = (p.flowOrder as string[] | undefined) ?? []
        if (!rawFlows || rawOrder.length === 0) return current

        const flows: Record<string, Flow> = {}
        for (const id of rawOrder) {
          const f = rawFlows[id]
          if (!f) continue
          flows[id] = {
            name: f.name ?? id,
            nodes: (f.nodes ?? []).map(cleanNode),
            edges: (f.edges ?? []).map(cleanEdge),
          }
        }
        const flowOrder = rawOrder.filter((id) => flows[id])
        if (flowOrder.length === 0) return current

        const activeFlowId = flows[p.activeFlowId as string]
          ? (p.activeFlowId as string)
          : flowOrder[0]

        return { ...current, flows, flowOrder, activeFlowId }
      },
    },
  ),
)

/* ---- selectors ---- */

export const useActiveFlowId = () => useFlowStore((s) => s.activeFlowId)

export const useActiveNodes = () =>
  useFlowStore((s) => s.flows[s.activeFlowId]?.nodes ?? EMPTY_NODES)

export const useActiveEdges = () =>
  useFlowStore((s) => s.flows[s.activeFlowId]?.edges ?? EMPTY_EDGES)

/* The single selected node in the active flow, or null. */
export function useSelectedNode(): FlowNode | null {
  return useFlowStore((s) => {
    const nodes = s.flows[s.activeFlowId]?.nodes ?? EMPTY_NODES
    const selected = nodes.filter((n) => n.selected)
    return selected.length === 1 ? selected[0] : null
  })
}

/* Non-React access to the active flow, for the WebMCP tools. */
export function getActiveFlow(): Flow | undefined {
  const s = useFlowStore.getState()
  return s.flows[s.activeFlowId]
}
