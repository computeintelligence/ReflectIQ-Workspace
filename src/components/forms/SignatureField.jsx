import { useEffect, useRef, useState } from "react";
import { Eraser } from "lucide-react";

const WIDTH = 560;
const HEIGHT = 170;

// A signature drawn with a finger, a pen or the mouse, kept as a small picture.
export default function SignatureField({ value, onChange }) {
  const canvas = useRef(null);
  const last = useRef(null);
  const [inked, setInked] = useState(Boolean(value));

  // An answer restored from a saved draft is drawn back onto the pad.
  useEffect(() => {
    if (!value || last.current === "drawn") return;
    const image = new Image();
    image.onload = () => canvas.current?.getContext("2d").drawImage(image, 0, 0, WIDTH, HEIGHT);
    image.src = value;
    setInked(true);
  }, [value]);

  const point = (event) => {
    const box = canvas.current.getBoundingClientRect();
    return [((event.clientX - box.left) / box.width) * WIDTH, ((event.clientY - box.top) / box.height) * HEIGHT];
  };
  const pen = useRef(null);

  const down = (event) => {
    event.preventDefault();
    canvas.current.setPointerCapture?.(event.pointerId);
    pen.current = point(event);
    last.current = "drawn";
    const context = canvas.current.getContext("2d");
    context.fillStyle = "#14213d";
    context.beginPath();
    context.arc(pen.current[0], pen.current[1], 1.4, 0, Math.PI * 2);
    context.fill();
    setInked(true);
  };
  const move = (event) => {
    if (!pen.current) return;
    const context = canvas.current.getContext("2d");
    const next = point(event);
    context.strokeStyle = "#14213d";
    context.lineWidth = 2.6;
    context.lineCap = "round";
    context.lineJoin = "round";
    context.beginPath();
    context.moveTo(...pen.current);
    context.lineTo(...next);
    context.stroke();
    pen.current = next;
  };
  const up = () => {
    if (!pen.current) return;
    pen.current = null;
    onChange(canvas.current.toDataURL("image/png"));
  };
  const clear = () => {
    canvas.current.getContext("2d").clearRect(0, 0, WIDTH, HEIGHT);
    setInked(false);
    onChange("");
  };

  return (
    <div className="relative overflow-hidden border border-line bg-white" style={{ borderRadius: "calc(var(--form-radius) * 0.6)" }}>
      <canvas
        ref={canvas}
        width={WIDTH}
        height={HEIGHT}
        aria-label="Draw your signature here"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        className="block w-full cursor-crosshair touch-none"
        style={{ aspectRatio: `${WIDTH} / ${HEIGHT}` }}
      />
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-8 bottom-9 border-b border-dashed border-slate-300" />
      {!inked && <p className="pointer-events-none absolute inset-0 grid place-items-center text-[13px] text-slate-500">Sign here</p>}
      {inked && (
        <button type="button" onClick={clear} className="absolute right-2 top-2 inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-[12px] font-medium text-slate-600 hover:text-slate-900">
          <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
          Clear
        </button>
      )}
    </div>
  );
}
