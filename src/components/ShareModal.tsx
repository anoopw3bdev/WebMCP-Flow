import { useEffect, useMemo, useState } from 'react'
import { describeFlow } from '../lib/flowDescribe'
import { encodeFlow, MAX_SHARE_URL_LEN, serializeFlow } from '../lib/flowShare'
import { useFlowStore } from '../store/flowStore'
import { useExportPng } from './useExportPng'

type Feedback = { kind: 'ok' | 'note' | 'error'; text: string } | null

function FeedbackLine({ feedback }: { feedback: Feedback }) {
  if (!feedback) return null
  const color =
    feedback.kind === 'error'
      ? 'text-red-400'
      : feedback.kind === 'note'
        ? 'text-amber-400'
        : 'text-accent'
  return <p className={`mt-1.5 text-xs ${color}`}>{feedback.text}</p>
}

export function ShareModal({ onClose }: { onClose: () => void }) {
  const activeFlow = useFlowStore((s) => s.flows[s.activeFlowId])
  const activeFlowId = useFlowStore((s) => s.activeFlowId)
  const { capturePng } = useExportPng()

  const shareUrl = useMemo(() => {
    if (!activeFlow) return ''
    const base = `${window.location.origin}${window.location.pathname}`
    return `${base}?flow=${encodeFlow(activeFlow)}`
    // activeFlowId keeps this fresh when the tab changes
  }, [activeFlow, activeFlowId])

  const tooLong = shareUrl.length > MAX_SHARE_URL_LEN

  const [linkFeedback, setLinkFeedback] = useState<Feedback>(null)
  const [pngFeedback, setPngFeedback] = useState<Feedback>(null)
  const [pngBusy, setPngBusy] = useState(false)
  const [jsonFeedback, setJsonFeedback] = useState<Feedback>(null)
  const [descFeedback, setDescFeedback] = useState<Feedback>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl)
      setLinkFeedback({ kind: 'ok', text: 'Copied!' })
      setTimeout(() => setLinkFeedback(null), 2500)
    } catch {
      setLinkFeedback({
        kind: 'error',
        text: 'Clipboard not available — select and copy the link manually.',
      })
    }
  }

  const copyPlainText = async (
    text: string,
    setFeedback: (f: Feedback) => void,
  ) => {
    try {
      await navigator.clipboard.writeText(text)
      setFeedback({ kind: 'ok', text: 'Copied!' })
      setTimeout(() => setFeedback(null), 2500)
    } catch {
      setFeedback({
        kind: 'error',
        text: 'Clipboard not available — try again, or copy it manually.',
      })
    }
  }

  const copyJson = () => {
    if (!activeFlow) return
    copyPlainText(
      JSON.stringify(serializeFlow(activeFlow), null, 2),
      setJsonFeedback,
    )
  }

  const copyDescription = () => {
    if (!activeFlow) return
    copyPlainText(describeFlow(activeFlow), setDescFeedback)
  }

  const copyPng = async () => {
    if (pngBusy) return
    setPngBusy(true)
    setPngFeedback(null)
    let captured
    try {
      captured = await capturePng()
    } catch (err) {
      setPngFeedback({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Could not capture the flow.',
      })
      setPngBusy(false)
      return
    }

    const { blob, filename } = captured
    const canWriteImage =
      typeof ClipboardItem !== 'undefined' &&
      typeof navigator.clipboard?.write === 'function'

    try {
      if (!canWriteImage) throw new Error('unsupported')
      await navigator.clipboard.write([
        new ClipboardItem({ 'image/png': blob }),
      ])
      setPngFeedback({ kind: 'ok', text: 'Copied! Paste it anywhere.' })
      setTimeout(() => setPngFeedback(null), 3000)
    } catch {
      // Fallback: download the same blob.
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.download = filename
      a.href = url
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
      setPngFeedback({
        kind: 'note',
        text: "This browser won't let a page copy an image to the clipboard here — the PNG was downloaded instead.",
      })
    } finally {
      setPngBusy(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-6"
      onClick={onClose}
    >
      <div
        className="flex max-h-[calc(100vh-3rem)] w-full max-w-md flex-col rounded-xl border border-border bg-panel shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-center justify-between border-b border-border-soft px-5 py-3.5">
          <h2 className="text-sm font-semibold text-content">Share this flow</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded p-1 text-muted transition-colors hover:bg-elevated hover:text-content"
          >
            <svg viewBox="0 0 14 14" className="h-4 w-4" aria-hidden>
              <path
                d="M3 3l8 8M11 3l-8 8"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>

        <div className="flex flex-col gap-4 overflow-y-auto px-5 py-4">
          {/* --- Copy link --- */}
          <section>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium text-content">Copy link</h3>
              <button
                type="button"
                onClick={copyLink}
                disabled={tooLong || !activeFlow}
                className="rounded-md border border-border bg-surface px-2.5 py-1 text-xs font-medium text-content transition-colors hover:border-accent/60 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {linkFeedback?.kind === 'ok' ? 'Copied!' : 'Copy link'}
              </button>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              The flow is encoded into the URL itself — no server involved.
              The link is a <span className="text-content">snapshot</span>: it
              won't reflect edits made after you copy it, and opening it loads
              a copy into the other person's own browser storage, not a live
              connection back to yours.
            </p>
            {tooLong && (
              <p className="mt-1.5 text-xs text-amber-400">
                This flow is too large to share as a link (
                {shareUrl.length.toLocaleString()} characters, limit{' '}
                {MAX_SHARE_URL_LEN.toLocaleString()}). Use “Copy PNG”, or
                export &amp; send the file.
              </p>
            )}
            {!tooLong && <FeedbackLine feedback={linkFeedback} />}
          </section>

          <div className="border-t border-border-soft" />

          {/* --- Copy PNG --- */}
          <section>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium text-content">Copy PNG</h3>
              <button
                type="button"
                onClick={copyPng}
                disabled={pngBusy || !activeFlow}
                className="rounded-md border border-border bg-surface px-2.5 py-1 text-xs font-medium text-content transition-colors hover:border-accent/60 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {pngBusy
                  ? 'Capturing…'
                  : pngFeedback?.kind === 'ok'
                    ? 'Copied!'
                    : 'Copy PNG'}
              </button>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              Puts an image of the diagram on your clipboard, ready to paste
              into a chat or doc.
            </p>
            <FeedbackLine feedback={pngFeedback} />
          </section>

          <div className="border-t border-border-soft" />

          <p className="text-[10px] font-semibold uppercase tracking-wider text-faint">
            For handing to an AI agent
          </p>

          {/* --- Copy as JSON --- */}
          <section>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium text-content">Copy as JSON</h3>
              <button
                type="button"
                onClick={copyJson}
                disabled={!activeFlow}
                className="rounded-md border border-border bg-surface px-2.5 py-1 text-xs font-medium text-content transition-colors hover:border-accent/60 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {jsonFeedback?.kind === 'ok' ? 'Copied!' : 'Copy as JSON'}
              </button>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              Paste this directly into an AI assistant — it's the same
              structured format this app's own tools use, so an agent can
              reason over the exact graph without needing to open this app.
            </p>
            <FeedbackLine feedback={jsonFeedback} />
          </section>

          <div className="border-t border-border-soft" />

          {/* --- Copy as description --- */}
          <section>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium text-content">
                Copy as description
              </h3>
              <button
                type="button"
                onClick={copyDescription}
                disabled={!activeFlow}
                className="rounded-md border border-border bg-surface px-2.5 py-1 text-xs font-medium text-content transition-colors hover:border-accent/60 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {descFeedback?.kind === 'ok' ? 'Copied!' : 'Copy as description'}
              </button>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              A plain-language summary of this flow, optimized for pasting
              into a chat with an AI assistant when you just want it to
              understand the flow's logic, not reconstruct pixel-perfect
              positions.
            </p>
            <FeedbackLine feedback={descFeedback} />
          </section>
        </div>
      </div>
    </div>
  )
}
