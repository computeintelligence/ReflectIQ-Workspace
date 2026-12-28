// The typography a delivered PDF is set in. The font files live in public/fonts
// and are embedded in the PDF itself, so the document looks the same everywhere
// and never falls back to a substitute face (which also breaks its line lengths).

const FILES = {
  DocSans: {
    normal: "inter-400.ttf",
    bold: "inter-700.ttf",
    italic: "inter-italic.ttf",
  },
  DocSerif: {
    normal: "serif-400.ttf",
    bold: "serif-700.ttf",
    italic: "serif-italic.ttf",
  },
};

let loading = null;

async function base64(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Could not load ${url}`);
  const bytes = new Uint8Array(await response.arrayBuffer());
  let binary = "";
  const chunk = 0x8000;
  for (let index = 0; index < bytes.length; index += chunk) {
    binary += String.fromCharCode(...bytes.subarray(index, index + chunk));
  }
  return btoa(binary);
}

// Fetched once per session, then handed to every PDF made afterwards. Returns
// false when the files cannot be read, so the caller can use a built-in face.
export async function registerDocFonts(pdf) {
  try {
    if (!loading) {
      loading = Promise.all(
        Object.entries(FILES).flatMap(([family, styles]) =>
          Object.entries(styles).map(async ([style, file]) => ({
            family,
            style,
            file,
            data: await base64(`/fonts/${file}`),
          })),
        ),
      );
    }
    const fonts = await loading;
    for (const font of fonts) {
      pdf.addFileToVFS(font.file, font.data);
      pdf.addFont(font.file, font.family, font.style);
    }
    return true;
  } catch {
    loading = null;
    return false;
  }
}
