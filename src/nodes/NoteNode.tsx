import type { NodeProps } from '@xyflow/react'
import { AgentBadge } from './AgentBadge'
import { resolveBorderColor, type NoteNode as NoteNodeType } from './types'
import { useAgentEditGlow } from './useAgentEditGlow'

/* Annotation only — dashed border, no connection handles. */
export function NoteNode({ data }: NodeProps<NoteNodeType>) {
  const agentGlow = useAgentEditGlow(data.lastEditedBy, data.lastEditedAt)
  const borderColor = resolveBorderColor(data.borderColor)

  return (
    <div
      style={borderColor ? { borderColor } : undefined}
      className={[
        'relative max-w-56 rounded-md border border-dashed border-agent/60 bg-agent/5 px-3 py-2 text-xs leading-relaxed text-muted',
        agentGlow ? 'node-agent-glow' : '',
      ].join(' ')}
    >
      {data.label}
      {agentGlow && <AgentBadge />}
    </div>
  )
}
