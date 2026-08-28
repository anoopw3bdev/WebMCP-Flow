import type { NodeProps } from '@xyflow/react'
import type { NoteNode as NoteNodeType } from './types'

/* Annotation only — dashed border, no connection handles. */
export function NoteNode({ data }: NodeProps<NoteNodeType>) {
  return (
    <div className="max-w-56 rounded-md border border-dashed border-agent/60 bg-agent/5 px-3 py-2 text-xs leading-relaxed text-muted">
      {data.label}
    </div>
  )
}
