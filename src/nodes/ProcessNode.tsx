import { Handle, Position, type NodeProps } from '@xyflow/react'
import type { ProcessNode as ProcessNodeType } from './types'

export function ProcessNode({ data, selected }: NodeProps<ProcessNodeType>) {
  return (
    <div
      className={[
        'min-w-40 max-w-64 rounded-md border bg-panel px-4 py-3 transition-shadow',
        'border-border',
        'hover:shadow-lg hover:shadow-black/40',
        selected ? 'ring-2 ring-accent' : '',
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

      <Handle type="target" position={Position.Top} className="flow-handle" />
      <Handle type="source" position={Position.Bottom} className="flow-handle" />
    </div>
  )
}
