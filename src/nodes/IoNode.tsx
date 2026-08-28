import { Handle, Position, type NodeProps } from '@xyflow/react'
import type { IoNode as IoNodeType } from './types'

/* Parallelogram: skew the shell, un-skew the content. */
export function IoNode({ data, selected }: NodeProps<IoNodeType>) {
  return (
    <div className="relative">
      <div
        className={[
          'min-w-40 -skew-x-12 rounded-sm border bg-panel px-5 py-3 transition-shadow',
          'border-border',
          'hover:shadow-lg hover:shadow-black/40',
          selected ? 'ring-2 ring-accent' : '',
        ].join(' ')}
      >
        <div className="skew-x-12 text-center">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-faint">
            Input / Output
          </div>
          <div className="text-sm font-medium text-content">{data.label}</div>
          {data.description && (
            <div className="mt-0.5 text-xs text-muted">{data.description}</div>
          )}
        </div>
      </div>

      <Handle type="target" position={Position.Top} className="flow-handle" />
      <Handle type="source" position={Position.Bottom} className="flow-handle" />
    </div>
  )
}
