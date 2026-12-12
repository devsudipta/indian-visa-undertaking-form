"use client";
import { useEffect, useRef, useState } from "react";
import { FileText, Maximize2, Minus, Plus, Scan, Expand } from "lucide-react";
import { Button } from "./ui/button";
export function PdfPreview({
  bytes,
  busy,
}: {
  bytes: Uint8Array | null;
  busy: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const shell = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  const [mode, setMode] = useState<"width" | "page">("width");
  const [error, setError] = useState("");
  const [width, setWidth] = useState(600);
  const [height, setHeight] = useState(600);
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      // Use the content box so the paper never extends into the stage padding.
      setWidth(entry.contentRect.width);
      setHeight(entry.contentRect.height);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!bytes) return;
    let cancelled = false;
    let destroy: (() => void) | undefined;
    void (async () => {
      const pdfjs = await import("pdfjs-dist");
      if (cancelled) return;
      pdfjs.GlobalWorkerOptions.workerSrc = "/pdfjs/pdf.worker.min.mjs";
      const task = pdfjs.getDocument({
        data: Uint8Array.from(bytes),
        cMapUrl: "/pdfjs/cmaps/",
        cMapPacked: true,
        standardFontDataUrl: "/pdfjs/standard_fonts/",
        wasmUrl: "/pdfjs/wasm/",
      });
      destroy = () => {
        void task.destroy();
      };
      const doc = await task.promise;
      if (cancelled) return;
      const page = await doc.getPage(1);
      const scale = Math.max(
        0.2,
        Math.min(width / 612, mode === "page" ? height / 792 : 3) * zoom,
      );
      const viewport = page.getViewport({ scale });
      const scratch = document.createElement("canvas");
      const ratio = window.devicePixelRatio || 1;
      scratch.width = Math.ceil(viewport.width * ratio);
      scratch.height = Math.ceil(viewport.height * ratio);
      await page.render({
        canvas: scratch,
        viewport,
        transform: [ratio, 0, 0, ratio, 0, 0],
      }).promise;
      if (!cancelled && canvas.current) {
        const c = canvas.current;
        c.width = scratch.width;
        c.height = scratch.height;
        c.style.width = `${viewport.width}px`;
        c.style.height = `${viewport.height}px`;
        c.getContext("2d")?.drawImage(scratch, 0, 0);
        c.dataset.rendered = "true";
        setError("");
      }
    })().catch((e) => {
      if (!cancelled)
        setError(e instanceof Error ? e.message : "Unable to display PDF.");
    });
    return () => {
      cancelled = true;
      destroy?.();
    };
  }, [bytes, width, height, zoom, mode]);
  return (
    <div className="preview-shell" ref={shell}>
      <div className="preview-toolbar">
        <span>
          <FileText size={16} /> Document preview
        </span>
        <div className="tools">
          <Button
            variant="ghost"
            title="Zoom out"
            aria-label="Zoom out"
            onClick={() => setZoom((z) => Math.max(0.5, z - 0.1))}
          >
            <Minus size={16} />
          </Button>
          <span className="zoom">{Math.round(zoom * 100)}%</span>
          <Button
            variant="ghost"
            title="Zoom in"
            aria-label="Zoom in"
            onClick={() => setZoom((z) => Math.min(2, z + 0.1))}
          >
            <Plus size={16} />
          </Button>
          <i />
          <Button
            variant="ghost"
            title="Fit to width"
            aria-label="Fit to width"
            onClick={() => {
              setMode("width");
              setZoom(1);
            }}
          >
            <Expand size={16} />
          </Button>
          <Button
            variant="ghost"
            title="Fit to page"
            aria-label="Fit to page"
            onClick={() => {
              setMode("page");
              setZoom(1);
            }}
          >
            <Scan size={16} />
          </Button>
          <Button
            variant="ghost"
            title="Fullscreen preview"
            aria-label="Fullscreen preview"
            onClick={() => {
              void shell.current
                ?.requestFullscreen()
                .catch(() =>
                  setError("Fullscreen is unavailable in this browser."),
                );
            }}
          >
            <Maximize2 size={16} />
          </Button>
        </div>
      </div>
      <div className="paper-stage" ref={stage} aria-busy={busy}>
        {bytes ? (
          <>
            <canvas ref={canvas} aria-label="Live original PDF preview" />
            <div className="render-loading" role="status">
              Rendering document…
            </div>
          </>
        ) : (
          <div className="empty-preview">
            <div className="document-icon">
              <FileText size={44} />
            </div>
            <h3>Loading your document</h3>
            <p>
              The original undertaking form will appear here. Your details
              update automatically as you type.
            </p>
            <span>US LETTER · 1 PAGE · ORIGINAL QUALITY</span>
          </div>
        )}
        {busy && <span className="updating">Updating preview…</span>}
        {error && (
          <p role="alert" className="preview-error">
            {error}
          </p>
        )}
      </div>
      <div className="preview-footer">
        <span className="live-dot" /> Live preview{" "}
        <span className="page-count">
          {bytes ? "Page 1 of 1" : "Loading template…"}
        </span>
      </div>
    </div>
  );
}
