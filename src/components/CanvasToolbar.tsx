import { useFlowStore } from '../store/flowStore'

/*
 * Unobtrusive top-left controls over the canvas. Currently just the
 * destructive "Clear canvas" action, gated behind a native confirm().
 */
export function CanvasToolbar() {
  const clearActiveFlow = useFlowStore((s) => s.clearActiveFlow)

  const onClear = () => {
    const ok = window.confirm(
      'Clear this flow? This removes all nodes and edges on the current tab.',
    )
    if (ok) clearActiveFlow()
  }

  return (
    <div className="absolute left-4 top-4 z-10 flex items-center gap-1.5 rounded-lg border border-border bg-panel/95 px-1.5 py-1.5 shadow-xl shadow-black/40 backdrop-blur">
      <button
        type="button"
        onClick={onClear}
        className="rounded-md px-2.5 py-1 text-xs font-medium text-muted transition-colors hover:bg-elevated hover:text-content"
      >
        Clear canvas
      </button>
    </div>
  )
}
