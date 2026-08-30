import { useEffect } from 'react'
import { useFlowStore } from '../store/flowStore'
import { decodeFlowParam, FLOW_SHARE_PARAM } from './flowShare'

/*
 * On load, if the URL carries a `?flow=<encoded>` snapshot (from the
 * Share modal's "Copy link"), decode + validate it and open it as a new
 * tab in this browser's own store. The param is stripped from the URL
 * either way, so a refresh doesn't re-import it, and a bad link surfaces
 * a message rather than failing silently.
 *
 * Runs once, after zustand's (synchronous) localStorage rehydration.
 */
export function useLoadSharedFlow() {
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const raw = params.get(FLOW_SHARE_PARAM)
    if (!raw) return

    // Strip the param first — before any async work and before a
    // StrictMode second-invoke — so it's imported at most once.
    window.history.replaceState(
      null,
      '',
      window.location.pathname + window.location.hash,
    )

    const result = decodeFlowParam(raw)
    if (!result.ok) {
      console.error('[share] invalid shared-flow link:', result.error)
      window.alert(
        `This shared flow link could not be loaded — ${result.error}`,
      )
      return
    }
    useFlowStore.getState().importFlow(result.flow)
  }, [])
}
