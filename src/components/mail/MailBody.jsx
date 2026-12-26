import { useCallback, useEffect, useRef, useState } from "react";

// The message as it was written. Email HTML is written by strangers, so it is
// drawn in its own sandboxed frame: no scripts, no forms, no access to the page
// around it, and a policy that lets it load pictures and nothing else. Pictures
// pasted into the message arrive as content ids, which are swapped for the real
// links before the frame is filled.
function emailDocument(html, images = []) {
  let body = String(html || "");
  for (const image of images) {
    body = body.split(`cid:${image.cid}`).join(image.url);
  }

  return `<!doctype html><html><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src https: data:; style-src 'unsafe-inline'; font-src data:;">
<meta name="referrer" content="no-referrer">
<base target="_blank">
<style>
  html, body { margin: 0; padding: 0; background: #fff; }
  body { font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
         font-size: 13.5px; line-height: 1.65; color: hsl(244 33% 14%); overflow-wrap: anywhere; }
  img { max-width: 100%; height: auto; }
  table { max-width: 100%; }
  a { color: hsl(238 58% 52%); }
  blockquote { margin: 0 0 0 12px; padding-left: 12px; border-left: 2px solid hsl(230 32% 92%); color: hsl(228 11% 43%); }
  pre { white-space: pre-wrap; }
</style>
</head><body>${body}</body></html>`;
}

export default function MailBody({ html, images = [], text = "" }) {
  const frame = useRef(null);
  const [height, setHeight] = useState(320);

  const measure = useCallback(() => {
    const node = frame.current;
    if (!node) return;
    try {
      const doc = node.contentDocument;
      if (!doc?.documentElement) return;
      const next = Math.max(doc.documentElement.scrollHeight, doc.body?.scrollHeight || 0);
      if (next > 0) setHeight(Math.min(Math.max(next + 2, 120), 20000));
    } catch {
      // A frame the browser will not let us measure keeps its default height and
      // scrolls on its own, so the message is still readable.
    }
  }, []);

  // Pictures load after the frame's first paint and change its height, so the
  // frame is measured again whenever its content resizes.
  const observe = useCallback(() => {
    measure();
    const doc = frame.current?.contentDocument;
    if (!doc?.body || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(doc.body);
    return () => observer.disconnect();
  }, [measure]);

  const disconnect = useRef(null);

  useEffect(() => {
    disconnect.current = observe();
    const timer = setTimeout(measure, 600);
    return () => {
      clearTimeout(timer);
      if (typeof disconnect.current === "function") disconnect.current();
      disconnect.current = null;
    };
  }, [observe, measure, html]);

  if (!html) {
    return (
      <p className="whitespace-pre-wrap break-words text-[13.5px] leading-relaxed text-ink/90">
        {text || "This message has no text in it."}
      </p>
    );
  }

  return (
    <iframe
      ref={frame}
      title="Message"
      onLoad={() => {
        if (typeof disconnect.current === "function") disconnect.current();
        disconnect.current = observe();
      }}
      srcDoc={emailDocument(html, images)}
      sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox"
      className="w-full rounded-2xl border-0 bg-white"
      style={{ height }}
    />
  );
}
