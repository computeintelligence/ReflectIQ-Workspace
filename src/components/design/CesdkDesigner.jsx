import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Loader2 } from "lucide-react";
import {
  addElement,
  addFreeText,
  addPhoto,
  addTextPreset,
  addVideo,
  applyTemplate,
  pageOf,
} from "@/lib/design-kit";

// The editor's libraries — type presets, fonts, colours, shapes, stickers,
// filters, effects, stock photos and video, templates and uploads — arrive as
// plugins. Each one is added on its own so a missing library never blocks the
// editor from opening.
async function addLibraries(instance) {
  try {
    const {
      BlurAssetSource,
      ColorPaletteAssetSource,
      CropPresetsAssetSource,
      DemoAssetSources,
      EffectsAssetSource,
      FiltersAssetSource,
      PagePresetsAssetSource,
      StickerAssetSource,
      TextAssetSource,
      TextComponentAssetSource,
      TypefaceAssetSource,
      UploadAssetSources,
      VectorShapeAssetSource,
    } = await import("@cesdk/cesdk-js/plugins");

    const plugins = [
      new BlurAssetSource(),
      new ColorPaletteAssetSource(),
      new CropPresetsAssetSource(),
      new EffectsAssetSource(),
      new FiltersAssetSource(),
      new PagePresetsAssetSource(),
      new StickerAssetSource(),
      new TextAssetSource(),
      new TextComponentAssetSource(),
      new TypefaceAssetSource(),
      new VectorShapeAssetSource(),
      new UploadAssetSources({ include: ["ly.img.image.upload", "ly.img.video.upload"] }),
      new DemoAssetSources({ include: ["ly.img.image.*", "ly.img.video.*", "ly.img.templates.*"] }),
    ];

    for (const plugin of plugins) {
      try {
        await instance.addPlugin(plugin);
      } catch {
        // One missing library must not stop the editor from opening.
      }
    }
    return true;
  } catch {
    return false;
  }
}

// The studio canvas, built on IMG.LY's CE.SDK. The SDK brings the block engine,
// the asset panels and the inspector; the design kit in lib/design-kit feeds it
// the premium templates and live media the rail offers.
export default function CesdkDesigner({ book, format, scene, apiRef, onReady }) {
  const hostRef = useRef(null);
  const cesdkRef = useRef(null);
  const readyRef = useRef(onReady);
  const [state, setState] = useState("loading");
  const [error, setError] = useState("");

  readyRef.current = onReady;

  useEffect(() => {
    let alive = true;
    let instance = null;

    (async () => {
      try {
        const { default: CreativeEditorSDK } = await import("@cesdk/cesdk-js");
        if (!alive) return;

        instance = await CreativeEditorSDK.create(hostRef.current, {
          userId: book?.created_by_id || "author",
        });
        if (!alive) {
          instance?.dispose?.();
          return;
        }
        cesdkRef.current = instance;
        const { engine } = instance;

        try {
          instance.ui.setTheme("light");
        } catch {
          // The SDK keeps its own default look.
        }

        let restored = false;
        if (scene) {
          try {
            await engine.scene.loadFromString(scene);
            restored = true;
          } catch {
            restored = false;
          }
        }

        if (!restored) {
          await engine.scene.create("VerticalStack", {
            page: { size: { width: format.width, height: format.height } },
          });
        }

        const page = pageOf(engine);
        if (page) engine.scene.zoomToBlock(page);

        // The SDK's own export buttons, so a file can come straight out of the
        // editor as well as through this page.
        try {
          instance.ui.insertOrderComponent(
            { in: "ly.img.navigation.bar", position: "end" },
            {
              id: "ly.img.actions.navigationBar",
              children: ["ly.img.exportImage.navigationBar", "ly.img.exportPDF.navigationBar"],
            }
          );
        } catch {
          // Builds without the action bar keep their default controls.
        }

        apiRef.current = {
          applyTemplate: (template) => applyTemplate(engine, template),
          addPhoto: (url) => addPhoto(engine, url),
          addVideo: (url) => addVideo(engine, url),
          addText: (preset) => addTextPreset(engine, preset),
          addElement: (element) => addElement(engine, element),
          addTextFromAI: (text) => addFreeText(engine, text),
          deleteSelected: () => {
            const ids = engine.block.findAllSelected();
            if (ids?.length) engine.block.destroy(ids);
          },
          saveScene: async () => engine.scene.saveToString(),
          exportPng: async () => {
            const page = pageOf(engine);
            if (!page) return null;
            try {
              return await engine.block.export(page, { mimeType: "image/png" });
            } catch {
              return engine.block.export(page, "image/png");
            }
          },
          resize: (width, height) => {
            const pages = engine.block.findByType("page");
            pages.forEach((block) => {
              engine.block.setWidth(block, width);
              engine.block.setHeight(block, height);
            });
            if (pages[0]) engine.scene.zoomToBlock(pages[0]);
          },
        };

        setState("ready");
        readyRef.current?.();

        // The canvas is usable from here; the stock libraries stream in behind
        // it, so the studio opens instantly and the panels fill a moment later.
        const libraries = await addLibraries(instance);
        if (!libraries) {
          try {
            await instance.addDefaultAssetSources();
          } catch {
            // The canvas still works without the stock libraries.
          }
          try {
            await instance.addDemoAssetSources({ withUploadAssetSources: true });
          } catch {
            // The canvas still works without the stock libraries.
          }
        }
      } catch (initError) {
        if (!alive) return;
        setError(initError?.message || "The design engine didn't start.");
        setState("error");
      }
    })();

    return () => {
      alive = false;
      try {
        cesdkRef.current?.dispose?.();
      } catch {
        // nothing left to clean up
      }
      cesdkRef.current = null;
    };
    // The engine starts once per page; format, scene and media arrive through apiRef.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="relative h-[74vh] min-h-[560px] w-full overflow-hidden rounded-[20px] border border-line bg-surface shadow-soft">
      <div ref={hostRef} className="h-full w-full" />

      {state === "loading" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-surface">
          <Loader2 className="h-6 w-6 animate-spin text-brand-violet" aria-hidden="true" />
          <p className="text-sm font-medium text-ink-muted">Starting the design engine…</p>
        </div>
      )}

      {state === "error" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-surface px-6 text-center">
          <AlertTriangle className="h-6 w-6 text-destructive" aria-hidden="true" />
          <p className="text-sm font-semibold text-ink">The design engine didn't start</p>
          <p className="max-w-sm text-xs leading-relaxed text-ink-muted">{error}</p>
        </div>
      )}
    </div>
  );
}