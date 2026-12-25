import { useEffect } from "react";

export default function ServiceWorker() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    const timer = setTimeout(() => {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        /* install prompt is optional; the app works without it */
      });
    }, 1200);
    return () => clearTimeout(timer);
  }, []);

  return null;
}