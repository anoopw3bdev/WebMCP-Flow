import { Handle, Position, type NodeProps } from '@xyflow/react'
import { AgentBadge } from './AgentBadge'
import {
  resolveBorderColor,
  type DecisionNode as DecisionNodeType,
} from './types'
import { useAgentEditGlow } from './useAgentEditGlow'

/*
 * Diamond: a rotated square sitting behind un-rotated content.
 *
 * The square is 124px (≈ 176 / √2) so that after the 45° rotation its
 * bounding box is exactly the 176px (h-44 w-44) container — which puts
 * the diamond's four points precisely where React Flow anchors the
 * top / right / bottom / left handles, so the connection dot lands on
 * the corner.
 *
 * Because a diamond tapers toward its points, the text lives in a
 * fixed inner box (`max-w` + `max-h` chosen so its corners stay inside
 * the diamond) and a long label / condition clamps with an ellipsis
 * instead of spilling out of the shape. Full text is on the `title`.
 */
export function DecisionNode({ data, selected }: NodeProps<DecisionNodeType>) {
  const agentGlow = useAgentEditGlow(data.lastEditedBy, data.lastEditedAt)
  const borderColor = resolveBorderColor(data.borderColor)

  return (
    <div className="relative h-44 w-44">
      <div
        style={borderColor ? { borderColor } : undefined}
        className={[
          'absolute left-1/2 top-1/2 h-[124px] w-[124px] -translate-x-1/2 -translate-y-1/2 rotate-45 rounded-md border bg-panel transition-shadow',
          'border-border',
          'hover:shadow-lg hover:shadow-black/40',
          selected ? 'ring-2 ring-accent' : '',
          agentGlow ? 'node-agent-glow' : '',
        ].join(' ')}
      />

      <div className="absolute inset-0 flex items-center justify-center">
        <div className="max-h-[70px] max-w-[100px] overflow-hidden text-center">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-faint">
            Decision
          </div>
          <div
            className="mt-0.5 line-clamp-2 break-words text-sm font-medium leading-tight text-content"
            title={data.label}
          >
            {data.label}
          </div>
          {data.condition && (
            <div
              className="mt-0.5 line-clamp-1 break-words text-xs leading-tight text-muted"
              title={data.condition}
            >
              {data.condition}
            </div>
          )}
        </div>
      </div>

      {agentGlow && <AgentBadge position="right-3 top-3" />}

      <Handle type="target" position={Position.Top} className="flow-handle" />

      <span className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 text-[10px] font-medium text-accent">
        Yes
      </span>
      <Handle
        id="yes"
        type="source"
        position={Position.Bottom}
        className="flow-handle flow-handle--yes"
      />

      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-medium text-muted">
        No
      </span>
      <Handle
        id="no"
        type="source"
        position={Position.Right}
        className="flow-handle flow-handle--no"
      />
    </div>
  )
}
