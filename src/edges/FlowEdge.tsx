import {
  BaseEdge,
  EdgeLabelRenderer,
  getBezierPath,
  type EdgeProps,
} from '@xyflow/react'
import type { EditSource } from '../nodes/types'
import { useAgentEditGlow } from '../nodes/useAgentEditGlow'
import { useFlowStore } from '../store/flowStore'

/*
 * Default edge for the canvas. Visually identical to React Flow's
 * built-in bezier edge, plus:
 *  - an edge created by an agent tool call runs a flowing-dash
 *    animation for the agent-edit window, then settles back to static;
 *  - when selected, a small "×" button appears at its midpoint to
 *    remove it (Delete / Backspace does the same — see FlowCanvas).
 */
export function FlowEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  markerEnd,
  selected,
  data,
}: EdgeProps) {
  const [path, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
  })

  const removeEdge = useFlowStore((s) => s.removeEdge)
  const agentFresh = useAgentEditGlow(
    (data?.lastEditedBy as EditSource | undefined) ?? null,
    (data?.lastEditedAt as number | undefined) ?? null,
  )

  return (
    <>
      <BaseEdge
        path={path}
        markerEnd={markerEnd}
        className={agentFresh ? 'edge-agent-fresh' : undefined}
      />
      {selected && (
        <EdgeLabelRenderer>
          <button
            type="button"
            className="edge-delete-btn nodrag nopan"
            title="Remove edge"
            aria-label="Remove edge"
            style={{
              transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
            }}
            onClick={(e) => {
              e.stopPropagation()
              removeEdge(id)
            }}
          >
            <svg viewBox="0 0 12 12" className="h-3 w-3" aria-hidden>
              <path
                d="M3 3l6 6M9 3l-6 6"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </EdgeLabelRenderer>
      )}
    </>
  )
}
