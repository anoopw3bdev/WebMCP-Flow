import type { Edge } from '@xyflow/react'
import {
  compressToEncodedURIComponent,
  decompressFromEncodedURIComponent,
} from 'lz-string'
import {
  defaultNodeData,
  NODE_TYPES,
  type FlowNode,
  type FlowNodeType,
} from '../nodes/types'

/* URL param the shared-flow snapshot lives in: /?flow=<encoded>. */
export const FLOW_SHARE_PARAM = 'flow'

/*
 * A practical ceiling for the whole share URL. Browsers and chat apps
 * handle far more, but ~2000 is the old IE limit and 8000ish is where
 * some servers/proxies start truncating — 6000 keeps a safe margin.
 */
export const MAX_SHARE_URL_LEN = 6000

export type SharedFlow = {
  name: string
  nodes: FlowNode[]
  edges: Edge[]
}

type FlowLike = { name?: string; nodes: FlowNode[]; edges: Edge[] }

/* Drop the agent-edit markers before a flow leaves the app. */
function stripEditKeys(
  data: Record<string, unknown>,
): Record<string, unknown> {
  const clone = { ...data }
  delete clone.lastEditedBy
  delete clone.lastEditedAt
  return clone
}

/*
 * Minimal, portable representation of a flow: name + nodes + edges,
 * positions rounded and runtime/React-Flow fields dropped to keep the
 * encoded URL short.
 */
export function serializeFlow(flow: FlowLike) {
  return {
    name: flow.name ?? 'Shared flow',
    nodes: flow.nodes.map((n) => ({
      id: n.id,
      type: n.type,
      position: {
        x: Math.round(n.position.x),
        y: Math.round(n.position.y),
      },
      data: stripEditKeys(n.data as Record<string, unknown>),
    })),
    edges: flow.edges.map((e) => ({
      id: e.id,
      source: e.source,
      target: e.target,
      ...(e.sourceHandle ? { sourceHandle: e.sourceHandle } : {}),
      ...(e.targetHandle ? { targetHandle: e.targetHandle } : {}),
    })),
  }
}

export function encodeFlow(flow: FlowLike): string {
  return compressToEncodedURIComponent(JSON.stringify(serializeFlow(flow)))
}

/*
 * Validate an arbitrary parsed value as a flow. Deliberately lenient —
 * a malformed node/edge or an unknown data field is dropped or
 * defaulted, not a reason to reject the whole import. Only genuine
 * structural corruption (not an object, missing arrays, zero usable
 * nodes) fails.
 *
 * Shared by the shared-link loader; a future `import_flow` should reuse
 * this rather than re-implementing the checks.
 */
export function validateImportedFlow(
  raw: unknown,
): { ok: true; flow: SharedFlow } | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: 'Not a flow object.' }
  }
  const obj = raw as Record<string, unknown>
  if (!Array.isArray(obj.nodes) || !Array.isArray(obj.edges)) {
    return { ok: false, error: 'Missing "nodes" or "edges" array.' }
  }

  const nodes: FlowNode[] = []
  const nodeIds = new Set<string>()

  for (const rn of obj.nodes) {
    if (!rn || typeof rn !== 'object') continue
    const n = rn as Record<string, unknown>
    const id = typeof n.id === 'string' ? n.id : null
    const type = typeof n.type === 'string' ? n.type : null
    if (!id || nodeIds.has(id)) continue
    if (!type || !NODE_TYPES.includes(type as FlowNodeType)) continue

    const t = type as FlowNodeType
    const pos = (n.position ?? {}) as Record<string, unknown>
    const x =
      typeof pos.x === 'number' && Number.isFinite(pos.x) ? pos.x : 0
    const y =
      typeof pos.y === 'number' && Number.isFinite(pos.y) ? pos.y : 0

    const src =
      n.data && typeof n.data === 'object'
        ? (n.data as Record<string, unknown>)
        : {}
    const data: Record<string, unknown> = { ...defaultNodeData[t] }
    if (typeof src.label === 'string' && src.label.trim()) {
      data.label = src.label
    }
    if (typeof src.description === 'string') data.description = src.description
    if (typeof src.condition === 'string') data.condition = src.condition
    if (src.variant === 'start' || src.variant === 'end') {
      data.variant = src.variant
    }
    if (typeof src.borderColor === 'string') data.borderColor = src.borderColor

    nodes.push({ id, type: t, position: { x, y }, data } as FlowNode)
    nodeIds.add(id)
  }

  if (nodes.length === 0) {
    return { ok: false, error: 'No valid nodes in the shared flow.' }
  }

  const edges: Edge[] = []
  const seen = new Set<string>()
  for (const re of obj.edges) {
    if (!re || typeof re !== 'object') continue
    const e = re as Record<string, unknown>
    const id = typeof e.id === 'string' ? e.id : null
    const source = typeof e.source === 'string' ? e.source : null
    const target = typeof e.target === 'string' ? e.target : null
    if (!id || !source || !target || seen.has(id)) continue
    if (!nodeIds.has(source) || !nodeIds.has(target)) continue // drop dangling
    seen.add(id)
    edges.push({
      id,
      source,
      target,
      sourceHandle:
        typeof e.sourceHandle === 'string' ? e.sourceHandle : null,
      targetHandle:
        typeof e.targetHandle === 'string' ? e.targetHandle : null,
    })
  }

  const name =
    typeof obj.name === 'string' && obj.name.trim()
      ? obj.name.trim()
      : 'Shared flow'

  return { ok: true, flow: { name, nodes, edges } }
}

/* Decompress + parse + validate a `?flow=` param value. */
export function decodeFlowParam(
  param: string,
): { ok: true; flow: SharedFlow } | { ok: false; error: string } {
  let json: string | null
  try {
    json = decompressFromEncodedURIComponent(param)
  } catch {
    return { ok: false, error: 'Could not decompress the shared flow.' }
  }
  if (!json) {
    return { ok: false, error: 'The shared flow data is empty or corrupt.' }
  }
  let parsed: unknown
  try {
    parsed = JSON.parse(json)
  } catch {
    return { ok: false, error: 'The shared flow data is not valid JSON.' }
  }
  return validateImportedFlow(parsed)
}
