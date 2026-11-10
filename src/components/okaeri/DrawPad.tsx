import { Eraser } from "lucide-react";
import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { Tx, useApp } from "@/lib/app-state";

export type DrawPadHandle = { toDataUrl: () => string | null; clear: () => void };

const W = 640;
const H = 260;

/** Finger / pen handwriting box. Exports a white-background JPEG. */
export const DrawPad = forwardRef<DrawPadHandle, { onInk?: (has: boolean) => void; hint?: string }>(
  function DrawPad({ onInk, hint }, ref) {
    const { ts } = useApp();
    const canvas = useRef<HTMLCanvasElement>(null);
    const drawing = useRef(false);
    const hasInk = useRef(false);

    const reset = () => {
      const ctx = canvas.current?.getContext("2d");
      if (!ctx) return;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, W, H);
      hasInk.current = false;
      onInk?.(false);
    };

    useEffect(reset, []); // eslint-disable-line react-hooks/exhaustive-deps

    useImperativeHandle(ref, () => ({
      toDataUrl: () => (hasInk.current && canvas.current ? canvas.current.toDataURL("image/jpeg", 0.85) : null),
      clear: reset,
    }));

    const pos = (e: React.PointerEvent<HTMLCanvasElement>) => {
      const r = e.currentTarget.getBoundingClientRect();
      return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
    };

    return (
      <div className="relative">
        <canvas
          ref={canvas}
          width={W}
          height={H}
          aria-label={ts("match_canvas")}
          role="img"
          className="block w-full touch-none rounded-xl border-2 border-dashed border-input bg-card"
          style={{ aspectRatio: `${W} / ${H}` }}
          onPointerDown={(e) => {
            const ctx = e.currentTarget.getContext("2d");
            if (!ctx) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            drawing.current = true;
            const p = pos(e);
            ctx.strokeStyle = "#1a2340";
            ctx.lineWidth = 5;
            ctx.lineCap = "round";
            ctx.lineJoin = "round";
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
          }}
          onPointerMove={(e) => {
            if (!drawing.current) return;
            const ctx = e.currentTarget.getContext("2d");
            if (!ctx) return;
            const p = pos(e);
            ctx.lineTo(p.x, p.y);
            ctx.stroke();
            if (!hasInk.current) {
              hasInk.current = true;
              onInk?.(true);
            }
          }}
          onPointerUp={() => (drawing.current = false)}
          onPointerCancel={() => (drawing.current = false)}
        />
        {hint && (
          <span className="pointer-events-none absolute left-3 top-2 text-xs text-muted-foreground">{hint}</span>
        )}
        <button
          type="button"
          onClick={reset}
          className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-full bg-muted px-3 py-1 text-xs font-bold text-ink hover:bg-border"
        >
          <Eraser className="size-3.5" aria-hidden />
          <Tx k="match_clear" />
        </button>
      </div>
    );
  },
);
