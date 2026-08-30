import type { Edge } from '@xyflow/react'
import type { FlowNode } from '../nodes/types'

/*
 * Turn a flow's nodes + edges into a plain-English structured summary,
 * meant for pasting into a chat with an AI assistant when you want it to
 * understand the flow's *logic* rather than its exact geometry.
 *
 * Shape of the output:
 *   Flow: <name>
 *
 *   Steps:
 *   Start → Validate order (totals · address · coupons)
 *   Validate order → Decision 'Items in stock?'
 *   Decision 'Items in stock?' — condition: qty > 0 — if yes: → Authorize payment; if no: → Notify: backorder
 *   ...
 *
 *   Notes:
 *   Note: remember to handle partial shipments
 *
 *   Unconnected:
 *   Unconnected: Legacy fax handler
 */

type FlowLike = { name?: string; nodes: FlowNode[]; edges: Edge[] }

function labelOf(n: FlowNode): string {
  const l = (n.data as { label?: string }).label
  return l && l.trim() ? l.trim() : `(unnamed ${n.type})`
}

/* Extra meaning carried by process / io nodes, shown inline in parens. */
function detailOf(n: FlowNode): string | null {
  if (n.type === 'decision') return null // condition is shown on the decision line
  const text = (n.data as { description?: string }).description?.trim()
  return text || null
}

/* How a node reads when it's the destination of a step ("… → HERE"). */
function targetPhrase(n: FlowNode): string {
  if (n.type === 'decision') return `Decision '${labelOf(n)}'`
  const base =
    n.type === 'start_end' &&
    (n.data as { variant?: string }).variant === 'end'
      ? `${labelOf(n)} (end)`
      : labelOf(n)
  const detail = detailOf(n)
  return detail ? `${base} (${detail})` : base
}

export function describeFlow(flow: FlowLike): string {
  const { nodes, edges } = flow
  const byId = new Map(nodes.map((n) => [n.id, n]))

  const outBySource = new Map<string, Edge[]>()
  const inCount = new Map<string, number>()
  for (const e of edges) {
    if (!byId.has(e.source) || !byId.has(e.target)) continue // skip dangling
    if (!outBySource.has(e.source)) outBySource.set(e.source, [])
    outBySource.get(e.source)!.push(e)
    inCount.set(e.target, (inCount.get(e.target) ?? 0) + 1)
  }
  const touched = (id: string) =>
    (outBySource.get(id)?.length ?? 0) > 0 || (inCount.get(id) ?? 0) > 0

  const noteNodes = nodes.filter((n) => n.type === 'note')
  const orphanNodes = nodes.filter(
    (n) => n.type !== 'note' && !touched(n.id),
  )
  const orphanIds = new Set(orphanNodes.map((n) => n.id))

  // --- walk the graph into step lines ---
  const stepLines: string[] = []
  const visited = new Set<string>()
  const queue: FlowNode[] = []

  const starts = nodes.filter(
    (n) =>
      n.type === 'start_end' &&
      (n.data as { variant?: string }).variant !== 'end' &&
      !orphanIds.has(n.id),
  )
  const seeds = starts.length
    ? starts
    : nodes.filter(
        (n) =>
          n.type !== 'note' &&
          !orphanIds.has(n.id) &&
          (inCount.get(n.id) ?? 0) === 0,
      )
  queue.push(...seeds)

  const drain = () => {
    while (queue.length) {
      const node = queue.shift()!
      if (visited.has(node.id)) continue
      visited.add(node.id)
      const outs = outBySource.get(node.id) ?? []

      if (node.type === 'decision') {
        const cond = (node.data as { condition?: string }).condition?.trim()
        const branch = (handle: 'yes' | 'no') => {
          const e = outs.find((x) => x.sourceHandle === handle)
          if (!e) return `if ${handle}: (no branch)`
          return `if ${handle}: → ${targetPhrase(byId.get(e.target)!)}`
        }
        const extra = outs
          .filter((e) => e.sourceHandle !== 'yes' && e.sourceHandle !== 'no')
          .map((e) => `→ ${targetPhrase(byId.get(e.target)!)}`)
        stepLines.push(
          `Decision '${labelOf(node)}'` +
            (cond ? ` — condition: ${cond}` : '') +
            ` — ${[branch('yes'), branch('no'), ...extra].join('; ')}`,
        )
        for (const e of outs) {
          if (!visited.has(e.target) && byId.has(e.target)) {
            queue.push(byId.get(e.target)!)
          }
        }
        continue
      }

      for (const e of outs) {
        const tgt = byId.get(e.target)
        if (!tgt) continue
        stepLines.push(`${labelOf(node)} → ${targetPhrase(tgt)}`)
        if (!visited.has(e.target)) queue.push(tgt)
      }
    }
  }

  drain()
  // pick up anything reachable only through a cycle with no start node,
  // so nothing connected is silently dropped
  for (const n of nodes) {
    if (n.type === 'note' || orphanIds.has(n.id) || visited.has(n.id)) continue
    queue.push(n)
    drain()
  }

  // --- assemble ---
  const lines: string[] = [`Flow: ${flow.name?.trim() || 'Untitled flow'}`]

  lines.push('', 'Steps:')
  if (stepLines.length) lines.push(...stepLines)
  else lines.push('(none — no connected start node)')

  if (noteNodes.length) {
    lines.push('', 'Notes:')
    for (const n of noteNodes) lines.push(`Note: ${labelOf(n)}`)
  }

  if (orphanNodes.length) {
    lines.push('', 'Unconnected:')
    for (const n of orphanNodes) lines.push(`Unconnected: ${labelOf(n)}`)
  }

  return lines.join('\n')
}
