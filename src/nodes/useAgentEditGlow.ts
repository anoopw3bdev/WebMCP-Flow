import { useEffect, useState } from 'react'
import { AGENT_EDIT_WINDOW_MS, type EditSource } from './types'

/*
 * Returns true while a node/edge should show the agent-edit treatment:
 * `lastEditedBy === 'agent'` AND the edit landed within the last
 * ~AGENT_EDIT_WINDOW_MS. Flips back to false on a timer, and restarts a
 * fresh cycle if the agent touches the same element again.
 *
 * All state is component-local — nothing is written back to the store,
 * so a reload (which drops the markers anyway) shows no stale glow.
 */
export function useAgentEditGlow(
  lastEditedBy: EditSource | null | undefined,
  lastEditedAt: number | null | undefined,
): boolean {
  const [active, setActive] = useState(false)

  useEffect(() => {
    if (lastEditedBy !== 'agent' || typeof lastEditedAt !== 'number') {
      setActive(false)
      return
    }
    const remaining = AGENT_EDIT_WINDOW_MS - (Date.now() - lastEditedAt)
    if (remaining <= 0) {
      setActive(false)
      return
    }
    // Drop for one frame so the CSS animation replays even when the
    // element was already glowing from a previous agent edit.
    setActive(false)
    const raf = requestAnimationFrame(() => setActive(true))
    const timer = setTimeout(() => setActive(false), remaining)
    return () => {
      cancelAnimationFrame(raf)
      clearTimeout(timer)
    }
  }, [lastEditedBy, lastEditedAt])

  return active
}
