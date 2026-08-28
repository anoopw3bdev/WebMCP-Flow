import type { ReactNode } from 'react'
import type { FlowNode, FlowNodeType } from '../nodes/types'
import { useFlowStore, useSelectedNode } from '../store/flowStore'

const TYPE_LABELS: Record<FlowNodeType, string> = {
  start_end: 'Start / End',
  process: 'Process',
  decision: 'Decision',
  io: 'Input / Output',
  note: 'Note',
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-faint">
        {label}
      </span>
      {children}
    </label>
  )
}

const inputClass =
  'w-full rounded-md border border-border bg-surface px-2.5 py-1.5 text-sm text-content outline-none placeholder:text-faint focus:border-accent/70'

/*
 * Floating editor for the currently selected node. Anchored over the
 * canvas (secondary to it) and unmounts when nothing is selected —
 * clicking the canvas pane deselects, which closes this panel.
 */
export function NodeConfigPanel() {
  const selectedNode = useSelectedNode()
  const updateNodeConfig = useFlowStore((s) => s.updateNodeConfig)
  const deleteNode = useFlowStore((s) => s.deleteNode)

  if (!selectedNode) return null

  const { id } = selectedNode
  const set = (config: Partial<FlowNode['data']>) =>
    updateNodeConfig(id, config)

  return (
    <div className="absolute right-4 top-4 z-10 w-72 rounded-lg border border-border bg-panel/95 shadow-xl shadow-black/40 backdrop-blur">
      <div className="flex items-center justify-between border-b border-border-soft px-3.5 py-2.5">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">
          {TYPE_LABELS[selectedNode.type]}
        </span>
        <span className="text-[10px] text-faint">{id}</span>
      </div>

      <div className="flex flex-col gap-3 px-3.5 py-3.5">
        <Field label="Label">
          <input
            className={inputClass}
            value={selectedNode.data.label}
            onChange={(e) => set({ label: e.target.value })}
            placeholder="Node label"
          />
        </Field>

        {selectedNode.type === 'start_end' && (
          <Field label="Role">
            <div className="flex gap-1.5">
              {(['start', 'end'] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => set({ variant: v })}
                  className={[
                    'flex-1 rounded-md border px-2 py-1.5 text-xs capitalize transition-colors',
                    selectedNode.data.variant === v
                      ? 'border-accent/70 bg-accent/10 text-content'
                      : 'border-border bg-surface text-muted hover:text-content',
                  ].join(' ')}
                >
                  {v}
                </button>
              ))}
            </div>
          </Field>
        )}

        {(selectedNode.type === 'process' || selectedNode.type === 'io') && (
          <Field label="Description">
            <input
              className={inputClass}
              value={selectedNode.data.description ?? ''}
              onChange={(e) => set({ description: e.target.value })}
              placeholder="Optional one-line note"
            />
          </Field>
        )}

        {selectedNode.type === 'decision' && (
          <Field label="Condition">
            <input
              className={inputClass}
              value={selectedNode.data.condition ?? ''}
              onChange={(e) => set({ condition: e.target.value })}
              placeholder="e.g. latency > 2s"
            />
          </Field>
        )}

        <button
          type="button"
          onClick={() => deleteNode(id)}
          className="mt-1 w-full rounded-md border border-red-500/30 bg-red-500/5 px-2.5 py-1.5 text-xs font-medium text-red-400 transition-colors hover:bg-red-500/15"
        >
          Delete node
        </button>
      </div>
    </div>
  )
}
