// ReflectIQ's identity: the supplied logo, its line, and the artwork the
// welcome page shows. The images live in the app's Supabase media bucket, so a
// URL is the bucket's public address plus the object path.
const MEDIA = `${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/public/media`;

export const BRAND_LOGO_URL = `${MEDIA}/brand/logo.jpg`;

export const BRAND_NAME = "ReflectIQ";
export const BRAND_TAGLINE = "AI that reflects, work that flows";

export const BRAND_IMAGES = {
  hero: `${MEDIA}/brand/hero.png`,
  documents: `${MEDIA}/brand/documents.png`,
  sheets: `${MEDIA}/brand/sheets.png`,
  slides: `${MEDIA}/brand/slides.png`,
};
