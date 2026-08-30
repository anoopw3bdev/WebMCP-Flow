import { Handle, Position, type NodeProps } from '@xyflow/react'
import { AgentBadge } from './AgentBadge'
import {
  resolveBorderColor,
  type StartEndNode as StartEndNodeType,
} from './types'
import { useAgentEditGlow } from './useAgentEditGlow'

export function StartEndNode({ data, selected }: NodeProps<StartEndNodeType>) {
  const isStart = data.variant === 'start'
  const agentGlow = useAgentEditGlow(data.lastEditedBy, data.lastEditedAt)
  const borderColor = resolveBorderColor(data.borderColor)

  return (
    <div
      style={borderColor ? { borderColor } : undefined}
      className={[
        'relative rounded-full border bg-panel px-6 py-3 text-center transition-shadow',
        'border-border text-sm font-medium text-content',
        'hover:shadow-lg hover:shadow-black/40',
        selected ? 'ring-2 ring-accent ring-offset-0' : '',
        agentGlow ? 'node-agent-glow' : '',
      ].join(' ')}
    >
      <span className="block text-[10px] font-semibold uppercase tracking-wider text-faint">
        {isStart ? 'Start' : 'End'}
      </span>
      {data.label}

      {agentGlow && <AgentBadge />}

      {!isStart && (
        <Handle type="target" position={Position.Top} className="flow-handle" />
      )}
      {isStart && (
        <Handle
          type="source"
          position={Position.Bottom}
          className="flow-handle"
        />
      )}
    </div>
  )
}
