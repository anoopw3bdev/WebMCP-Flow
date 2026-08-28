import { Handle, Position, type NodeProps } from '@xyflow/react'
import { AgentBadge } from './AgentBadge'
import type { DecisionNode as DecisionNodeType } from './types'
import { useAgentEditGlow } from './useAgentEditGlow'

/*
 * Diamond: a rotated square sits behind un-rotated content.
 * Handles attach to the container edges, which line up with the
 * diamond's points — target at top, "Yes" at bottom, "No" at right.
 */
export function DecisionNode({ data, selected }: NodeProps<DecisionNodeType>) {
  const agentGlow = useAgentEditGlow(data.lastEditedBy, data.lastEditedAt)

  return (
    <div className="relative h-40 w-40">
      <div
        className={[
          'absolute inset-0 rotate-45 rounded-md border bg-panel transition-shadow',
          'border-border',
          'hover:shadow-lg hover:shadow-black/40',
          selected ? 'ring-2 ring-accent' : '',
          agentGlow ? 'node-agent-glow' : '',
        ].join(' ')}
      />

      <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-faint">
          Decision
        </span>
        <span className="text-sm font-medium text-content">{data.label}</span>
        {data.condition && (
          <span className="mt-0.5 text-xs text-muted">{data.condition}</span>
        )}
      </div>

      {agentGlow && <AgentBadge position="right-3 top-3" />}

      <Handle type="target" position={Position.Top} className="flow-handle" />

      <Handle
        id="yes"
        type="source"
        position={Position.Bottom}
        className="flow-handle flow-handle--yes"
      />
      <span className="pointer-events-none absolute -bottom-5 left-1/2 -translate-x-1/2 text-[10px] font-medium text-accent">
        Yes
      </span>

      <Handle
        id="no"
        type="source"
        position={Position.Right}
        className="flow-handle flow-handle--no"
      />
      <span className="pointer-events-none absolute -right-7 top-1/2 -translate-y-1/2 text-[10px] font-medium text-muted">
        No
      </span>
    </div>
  )
}
