import type { Edge } from '@xyflow/react'
import type { FlowNode } from '../nodes/types'

/*
 * Starter flow shown on load, before any human or agent edits.
 *
 * A small request-handling path:
 *   start → process → decision ("latency > 2s")
 *     · Yes (bottom handle) → io "Page on-call"  → end
 *     · No  (right handle)  → end "Return 200"
 *
 * All five node types appear, and both decision handles are wired.
 * Positions are hand-placed so nothing overlaps at the default zoom.
 */

export const initialNodes: FlowNode[] = [
  {
    id: 'start',
    type: 'start_end',
    position: { x: 220, y: 0 },
    data: { label: 'Incoming request', variant: 'start' },
  },
  {
    id: 'handle-request',
    type: 'process',
    position: { x: 200, y: 100 },
    data: {
      label: 'Handle request',
      description: 'validate + run business logic',
    },
  },
  {
    id: 'slow',
    type: 'decision',
    position: { x: 190, y: 230 },
    data: { label: 'Slow?', condition: 'latency > 2s' },
  },
  {
    id: 'page-oncall',
    type: 'io',
    position: { x: 185, y: 450 },
    data: { label: 'Page on-call', description: 'PagerDuty · ops channel' },
  },
  {
    id: 'end',
    type: 'start_end',
    position: { x: 210, y: 580 },
    data: { label: 'Return response', variant: 'end' },
  },
  {
    id: 'note',
    type: 'note',
    position: { x: -110, y: 240 },
    data: {
      label: 'Agent owns the alerting branch — humans keep the happy path.',
    },
  },
]

export const initialEdges: Edge[] = [
  { id: 'e-start-handle', source: 'start', target: 'handle-request' },
  { id: 'e-handle-slow', source: 'handle-request', target: 'slow' },
  {
    id: 'e-slow-page',
    source: 'slow',
    sourceHandle: 'yes',
    target: 'page-oncall',
  },
  { id: 'e-slow-end', source: 'slow', sourceHandle: 'no', target: 'end' },
  { id: 'e-page-end', source: 'page-oncall', target: 'end' },
]
