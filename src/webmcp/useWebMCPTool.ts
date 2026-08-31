import { useEffect, useRef } from 'react'
import { toolRegistry } from './toolRegistry'
import {
  getModelContext,
  type ModelContext,
  type ToolRegistrationHandle,
  type WebMCPToolDefinition,
} from './types'

/*
 * Register one WebMCP tool for the lifetime of the calling component.
 *
 * - Feature-detects `document.modelContext`, then `navigator.modelContext`.
 * - `execute` runs through a ref that always points at the latest
 *   closure, so the tool never sees stale state even though it is
 *   registered only once.
 * - Registration is deduped per tool name at module scope and the
 *   unregister is deferred a tick, so React StrictMode's double-mount
 *   (and HMR) don't cause "Duplicate tool name" or leave the page with
 *   no tool registered.
 * - Copes with every API shape seen in the wild: `registerTool` may
 *   return nothing / a Promise / a handle with `unregister()`, and
 *   `unregisterTool(name)` may or may not exist.
 *
 * Registration is the only thing this does — tools are discovered and
 * executed through the browser's `document.modelContext` (getTools /
 * executeTool). If `document.modelContext` isn't present, registration
 * is a no-op.
 */

type RegEntry = {
  refs: number
  attempted: boolean
  handle?: ToolRegistrationHandle | null
  disposeTimer?: ReturnType<typeof setTimeout>
}

const registry = new Map<string, RegEntry>()

/*
 * The actual WebMCP registration call.
 *
 * Written as a direct
 *   document.modelContext.registerTool({ name, description, inputSchema, execute })
 * invocation — the canonical WebMCP tool shape — whenever the
 * document-level surface exists, falling back to whatever
 * `getModelContext()` resolved (e.g. `navigator.modelContext` on older
 * implementations). `execute` is an async arrow that forwards to the
 * component's always-current executor.
 */
function callRegisterTool(
  modelContext: ModelContext,
  tool: WebMCPToolDefinition,
) {
  const execute = async (input: Record<string, unknown>) => tool.execute(input)

  if (typeof document !== 'undefined' && document.modelContext) {
    return document.modelContext.registerTool({
      name: tool.name,
      description: tool.description,
      inputSchema: tool.inputSchema,
      execute,
    })
  }

  return modelContext.registerTool({
    name: tool.name,
    description: tool.description,
    inputSchema: tool.inputSchema,
    execute,
  })
}

function unregister(
  modelContext: ModelContext,
  name: string,
  handle: ToolRegistrationHandle | null | undefined,
) {
  try {
    if (handle && typeof handle.unregister === 'function') {
      handle.unregister()
    } else if (typeof modelContext.unregisterTool === 'function') {
      modelContext.unregisterTool(name)
    }
    // else: this implementation offers no way to unregister — nothing
    // we can do; a later re-register of the same name is ignored as a
    // duplicate, which is harmless.
  } catch {
    /* best effort */
  }
}

export function useWebMCPTool(
  tool: WebMCPToolDefinition,
  deps: React.DependencyList = [],
) {
  const executeRef = useRef(tool.execute)

  // Keep the executor fresh on every render.
  useEffect(() => {
    executeRef.current = tool.execute
  })

  useEffect(() => {
    const { name } = tool
    const modelContext = getModelContext()

    const registered: WebMCPToolDefinition = {
      name,
      description: tool.description,
      inputSchema: tool.inputSchema,
      execute: (args) => executeRef.current(args),
    }

    let entry = registry.get(name)
    if (!entry) {
      entry = { refs: 0, attempted: false }
      registry.set(name, entry)
    }
    entry.refs += 1
    if (entry.disposeTimer) {
      clearTimeout(entry.disposeTimer)
      entry.disposeTimer = undefined
    }

    if (entry.refs === 1 && !entry.attempted) {
      entry.attempted = true

      // App-level mirror for the "WebMCP Tools" UI — kept in lockstep
      // with the real registration below, but done even when there is
      // no browser modelContext (plain dev).
      toolRegistry.register(registered)

      if (modelContext) {
        Promise.resolve()
          .then(() => callRegisterTool(modelContext, registered))
          .then((handle) => {
            entry!.handle =
              (handle as ToolRegistrationHandle | undefined) ?? null
          })
          .catch((err: unknown) => {
            // Almost always "Duplicate tool name": a prior registration
            // for this name is still live and still routes through
            // executeRef, so ignore it.
            entry!.handle = null
            if (import.meta.env.DEV) {
              console.debug(
                `[webmcp] registerTool("${name}") skipped:`,
                err instanceof Error ? err.message : err,
              )
            }
          })
      }
    }

    return () => {
      const current = registry.get(name)
      if (!current) return
      current.refs -= 1
      if (current.refs > 0) return

      // Defer: StrictMode / HMR re-mounts synchronously right after this
      // and bumps refs back up, which cancels the timer.
      current.disposeTimer = setTimeout(() => {
        if (current.refs > 0) return
        toolRegistry.unregister(name)
        if (modelContext) unregister(modelContext, name, current.handle)
        registry.delete(name)
      }, 0)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tool.name, ...deps])
}
