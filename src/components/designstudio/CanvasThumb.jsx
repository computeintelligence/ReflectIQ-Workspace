import { useEffect, useRef } from "react";
import { loadStudioFonts } from "@/lib/studio/fonts";
import { MediaPool } from "@/lib/studio/media";
import { drawFrame } from "@/lib/studio/render";
import { projectDuration } from "@/lib/studio/project";
import { cn } from "@/lib/utils";

// A small rendered still of a project — the same renderer as the studio, run at
// thumbnail size, with footage shown by its poster frame.
export default function CanvasThumb({ project, width = 360, className }) {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return undefined;
    const ratio = project.h / project.w;
    canvas.width = width;
    canvas.height = Math.round(width * ratio);
    const ctx = canvas.getContext("2d");
    let frame = 0;
    const pool = new MediaPool(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(paint);
    });
    function paint() {
      const time = Math.min(1.2, projectDuration(project) / 2);
      drawFrame(ctx, project, time, pool, { poster: true });
    }
    paint();
    let alive = true;
    loadStudioFonts().then(() => alive && paint());
    return () => {
      alive = false;
      cancelAnimationFrame(frame);
      pool.onUpdate = null;
    };
  }, [project, width]);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className={cn("block h-auto w-full bg-[#1a1a1f]", className)}
      style={{ aspectRatio: `${project.w} / ${project.h}` }}
    />
  );
}
