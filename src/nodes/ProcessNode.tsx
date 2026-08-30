import { Handle, Position, type NodeProps } from '@xyflow/react'
import { AgentBadge } from './AgentBadge'
import { resolveBorderColor, type ProcessNode as ProcessNodeType } from './types'
import { useAgentEditGlow } from './useAgentEditGlow'

export function ProcessNode({ data, selected }: NodeProps<ProcessNodeType>) {
  const agentGlow = useAgentEditGlow(data.lastEditedBy, data.lastEditedAt)
  const borderColor = resolveBorderColor(data.borderColor)

  return (
    <div
      style={borderColor ? { borderColor } : undefined}
      className={[
        'relative min-w-40 max-w-64 rounded-md border bg-panel px-4 py-3 transition-shadow',
        'border-border',
        'hover:shadow-lg hover:shadow-black/40',
        selected ? 'ring-2 ring-accent' : '',
        agentGlow ? 'node-agent-glow' : '',
      ].join(' ')}
    >
      <div className="text-[10px] font-semibold uppercase tracking-wider text-faint">
        Process
      </div>
      <div className="text-sm font-medium text-content">{data.label}</div>
      {data.description && (
        <div className="mt-0.5 truncate text-xs text-muted">
          {data.description}
        </div>
      )}

      {agentGlow && <AgentBadge />}

      <Handle type="target" position={Position.Top} className="flow-handle" />
      <Handle type="source" position={Position.Bottom} className="flow-handle" />
    </div>
  )
}
