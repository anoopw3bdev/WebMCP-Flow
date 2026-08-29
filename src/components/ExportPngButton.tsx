import { useExportPng } from './useExportPng'

/* "Export as PNG" button for the tab bar. Capture logic lives in
 * useExportPng, which the WebMCP export_flow_as_png tool also calls. */
export function ExportPngButton() {
  const { exportPng, busy } = useExportPng()

  const onExport = () => {
    exportPng().catch((err) => console.error('PNG export failed:', err))
  }

  return (
    <button
      type="button"
      onClick={onExport}
      disabled={busy}
      title="Export the current flow as a PNG image"
      className="mb-1 self-center rounded px-2 py-1 text-[11px] font-medium text-muted transition-colors hover:bg-panel hover:text-content disabled:opacity-50"
    >
      {busy ? 'Exporting…' : 'Export as PNG'}
    </button>
  )
}
