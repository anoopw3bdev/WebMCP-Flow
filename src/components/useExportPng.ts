import {
  getNodesBounds,
  getViewportForBounds,
  useReactFlow,
} from '@xyflow/react'
import { toBlob } from 'html-to-image'
import { useCallback, useState } from 'react'
import { useFlowStore } from '../store/flowStore'

/* Matches --color-canvas so the export never looks transparent/broken. */
const CANVAS_BG = '#0a0b0e'
const MAX_SIDE = 4096

const slugify = (name: string) =>
  name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

/* One capture at a time, regardless of which caller. */
let captureInFlight = false

export type CapturedPng = { blob: Blob; filename: string }

/*
 * Captures the active flow as a PNG.
 *
 * - `capturePng()` returns the raw { blob, filename } — used by the
 *   Share modal (clipboard) and as the basis for the download.
 * - `exportPng()` captures then triggers a file download; it's also
 *   what the WebMCP `export_flow_as_png` tool calls.
 *
 * The capture itself: only `.react-flow__viewport` (nodes + edges), no
 * app chrome; sized to the diagram's bounds with the viewport transform
 * overridden so the user's live pan/zoom is untouched; an `.exporting`
 * class + a temporary deselect keep selection ring / agent glow out of
 * the image; edge-path strokes are baked inline (html-to-image doesn't
 * copy the stylesheet rule onto the SVG clone); solid canvas background.
 */
export function useExportPng() {
  const { getNodes, setNodes, getEdges, setEdges } = useReactFlow()
  const flowName = useFlowStore((s) => s.flows[s.activeFlowId]?.name ?? '')
  const [busy, setBusy] = useState(false)

  const capturePng = useCallback(async (): Promise<CapturedPng> => {
    if (captureInFlight) throw new Error('A capture is already in progress.')

    const viewportEl =
      document.querySelector<HTMLElement>('.react-flow__viewport')
    const nodes = getNodes()
    if (!viewportEl) throw new Error('Canvas not ready.')
    if (nodes.length === 0)
      throw new Error('The active flow has no nodes to export.')

    captureInFlight = true
    setBusy(true)
    const container = viewportEl.closest<HTMLElement>('.react-flow')
    container?.classList.add('exporting')

    const selectedNodeIds = getNodes()
      .filter((n) => n.selected)
      .map((n) => n.id)
    const selectedEdgeIds = getEdges()
      .filter((e) => e.selected)
      .map((e) => e.id)
    if (selectedNodeIds.length) {
      setNodes((ns) =>
        ns.map((n) => (n.selected ? { ...n, selected: false } : n)),
      )
    }
    if (selectedEdgeIds.length) {
      setEdges((es) =>
        es.map((e) => (e.selected ? { ...e, selected: false } : e)),
      )
    }

    const edgePaths = Array.from(
      viewportEl.querySelectorAll<SVGPathElement>('.react-flow__edge-path'),
    )
    const savedPathStyles = edgePaths.map((p) => p.getAttribute('style'))
    edgePaths.forEach((p) => {
      const cs = getComputedStyle(p)
      p.style.stroke = cs.stroke
      p.style.strokeWidth = cs.strokeWidth
      p.style.fill = 'none'
    })

    const filename = `${slugify(flowName) || 'flowchart'}.png`

    try {
      await new Promise((r) => setTimeout(r, 60))

      const bounds = getNodesBounds(nodes)
      let imageWidth = Math.round(bounds.width * 1.5)
      let imageHeight = Math.round(bounds.height * 1.5)
      const longest = Math.max(imageWidth, imageHeight)
      if (longest > MAX_SIDE) {
        const k = MAX_SIDE / longest
        imageWidth = Math.round(imageWidth * k)
        imageHeight = Math.round(imageHeight * k)
      } else if (longest < 600) {
        const k = 600 / longest
        imageWidth = Math.round(imageWidth * k)
        imageHeight = Math.round(imageHeight * k)
      }
      const tvp = getViewportForBounds(
        bounds,
        imageWidth,
        imageHeight,
        0.2,
        3,
        0.2,
      )

      const options = {
        backgroundColor: CANVAS_BG,
        width: imageWidth,
        height: imageHeight,
        pixelRatio: 2,
        style: {
          width: `${imageWidth}px`,
          height: `${imageHeight}px`,
          transform: `translate(${tvp.x}px, ${tvp.y}px) scale(${tvp.zoom})`,
        },
      }

      // First pass can miss late layout/fonts; second pass is reliable.
      await toBlob(viewportEl, options)
      const blob = await toBlob(viewportEl, options)
      if (!blob) throw new Error('PNG capture produced no image.')

      return { blob, filename }
    } finally {
      edgePaths.forEach((p, i) => {
        const s = savedPathStyles[i]
        if (s === null) p.removeAttribute('style')
        else p.setAttribute('style', s)
      })
      if (selectedNodeIds.length) {
        setNodes((ns) =>
          ns.map((n) =>
            selectedNodeIds.includes(n.id) ? { ...n, selected: true } : n,
          ),
        )
      }
      if (selectedEdgeIds.length) {
        setEdges((es) =>
          es.map((e) =>
            selectedEdgeIds.includes(e.id) ? { ...e, selected: true } : e,
          ),
        )
      }
      container?.classList.remove('exporting')
      captureInFlight = false
      setBusy(false)
    }
  }, [getNodes, setNodes, getEdges, setEdges, flowName])

  const exportPng = useCallback(async (): Promise<string> => {
    const { blob, filename } = await capturePng()
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.download = filename
    link.href = url
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    return filename
  }, [capturePng])

  return { exportPng, capturePng, busy }
}
