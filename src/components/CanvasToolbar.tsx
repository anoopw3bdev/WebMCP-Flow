import { useFlowStore } from '../store/flowStore'

/*
 * Unobtrusive top-left controls over the canvas. Currently just the
 * destructive "Reset flow" action, gated behind a native confirm().
 */
export function CanvasToolbar() {
  const resetToStarter = useFlowStore((s) => s.resetToStarter)

  const onReset = () => {
    const ok = window.confirm(
      'Reset the canvas to the starter flow? This discards all current nodes and edges.',
    )
    if (ok) resetToStarter()
  }

  return (
    <div className="absolute left-4 top-4 z-10 flex items-center gap-1.5 rounded-lg border border-border bg-panel/95 px-1.5 py-1.5 shadow-xl shadow-black/40 backdrop-blur">
      <button
        type="button"
        onClick={onReset}
        className="rounded-md px-2.5 py-1 text-xs font-medium text-muted transition-colors hover:bg-elevated hover:text-content"
      >
        Reset flow
      </button>
    </div>
  )
}
