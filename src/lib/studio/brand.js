import { useCallback, useState } from "react";
import { BRAND_DEFAULT } from "@/lib/studio/library";

const KEY = "reflectiq.studio.brand";

// Read outside React too, so an AI request can carry the kit with it.
export function readBrand() {
  if (typeof window === "undefined") return BRAND_DEFAULT;
  try {
    const value = JSON.parse(window.localStorage.getItem(KEY) || "null");
    if (value && Array.isArray(value.colors)) return { ...BRAND_DEFAULT, ...value };
  } catch {
    // A damaged value falls back to the defaults.
  }
  return BRAND_DEFAULT;
}

// The brand kit lives on this device: colours and fonts offered across the studio.
export function useBrand() {
  const [brand, setBrand] = useState(readBrand);
  const update = useCallback((patch) => {
    setBrand((current) => {
      const next = { ...current, ...patch };
      try {
        window.localStorage.setItem(KEY, JSON.stringify(next));
      } catch {
        // Storage can be unavailable; the kit still works for this visit.
      }
      return next;
    });
  }, []);
  return [brand, update];
}
