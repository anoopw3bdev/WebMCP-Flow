/*
 * Small "agent touched this" chip pinned to a node corner. Rendered
 * only while the agent-edit window is open; fades itself out via CSS
 * near the end of that window, then unmounts.
 *
 * `position` sets where it sits relative to the node's positioned box.
 */
export function AgentBadge({
  position = '-right-2.5 -top-2.5',
}: {
  position?: string
}) {
  return (
    <span
      className={
        'agent-edit-badge pointer-events-none absolute z-20 flex items-center gap-1 ' +
        'rounded-full border border-agent/50 bg-agent/20 px-1.5 py-0.5 ' +
        'text-[9px] font-semibold uppercase tracking-wide text-agent ' +
        position
      }
    >
      <svg viewBox="0 0 12 12" className="h-2.5 w-2.5" aria-hidden>
        <path
          d="M6 1l1.1 2.9L10 5l-2.9 1.1L6 9 4.9 6.1 2 5l2.9-1.1z"
          fill="currentColor"
        />
      </svg>
      Agent
    </span>
  )
}
