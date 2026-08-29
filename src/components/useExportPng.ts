import {
  getNodesBounds,
  getViewportForBounds,
  useReactFlow,
} from '@xyflow/react'
import { toPng } from 'html-to-image'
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

/* One export at a time, regardless of which caller (button or agent). */
let exportInFlight = false

/*
 * Exports the active flow as a PNG and triggers a browser download.
 *
 * - Captures `.react-flow__viewport` only (nodes + edges) — never the
 *   sidebar, tab bar, Controls, MiniMap, or any chrome.
 * - Sizes the image to the diagram's bounding box and overrides the
 *   viewport transform for the capture, so the whole diagram is framed
 *   without touching the user's live pan/zoom.
 * - An `.exporting` class on `.react-flow` + a temporary deselect keep
 *   transient UI (selection ring, agent glow/badge, edge "×" button)
 *   out of the image; selection is restored afterwards.
 * - Edge-path stroke comes from a stylesheet rule that html-to-image
 *   doesn't copy onto the SVG clone, so it's baked inline for the
 *   capture and restored afterwards.
 * - Solid canvas-coloured background. Filename "<tab-name>.png" (or
 *   "flowchart.png").
 *
 * Shared by the toolbar button and the WebMCP `export_flow_as_png`
 * tool. Resolves with the download filename; rejects if the flow is
 * empty or the capture fails.
 */
export function useExportPng() {
  const { getNodes, setNodes, getEdges, setEdges } = useReactFlow()
  const flowName = useFlowStore((s) => s.flows[s.activeFlowId]?.name ?? '')
  const [busy, setBusy] = useState(false)

  const exportPng = useCallback(async (): Promise<string> => {
    if (exportInFlight) throw new Error('An export is already in progress.')

    const viewportEl =
      document.querySelector<HTMLElement>('.react-flow__viewport')
    const nodes = getNodes()
    if (!viewportEl) throw new Error('Canvas not ready.')
    if (nodes.length === 0)
      throw new Error('The active flow has no nodes to export.')

    exportInFlight = true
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
      // Let the deselect land in the DOM before capture.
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
      await toPng(viewportEl, options)
      const dataUrl = await toPng(viewportEl, options)

      const link = document.createElement('a')
      link.download = filename
      link.href = dataUrl
      link.click()

      return filename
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
      exportInFlight = false
      setBusy(false)
    }
  }, [getNodes, setNodes, getEdges, setEdges, flowName])

  return { exportPng, busy }
}
