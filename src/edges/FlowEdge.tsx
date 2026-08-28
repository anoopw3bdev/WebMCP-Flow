import { BaseEdge, getBezierPath, type EdgeProps } from '@xyflow/react'
import type { EditSource } from '../nodes/types'
import { useAgentEditGlow } from '../nodes/useAgentEditGlow'

/*
 * Default edge for the canvas. Visually identical to React Flow's
 * built-in bezier edge, except that an edge created by an agent tool
 * call runs a flowing-dash animation for the agent-edit window, then
 * settles back to the static style.
 */
export function FlowEdge({
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  markerEnd,
  data,
}: EdgeProps) {
  const [path] = getBezierPath({
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
  })

  const agentFresh = useAgentEditGlow(
    (data?.lastEditedBy as EditSource | undefined) ?? null,
    (data?.lastEditedAt as number | undefined) ?? null,
  )

  return (
    <BaseEdge
      path={path}
      markerEnd={markerEnd}
      className={agentFresh ? 'edge-agent-fresh' : undefined}
    />
  )
}
