import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { cloudflare } from "@cloudflare/vite-plugin";
import netlify from "@netlify/vite-plugin-tanstack-start";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// Every runtime dependency is bundled at startup, for the browser and the SSR worker: one first imported
// mid-session makes Vite re-bundle, and a page rendered meanwhile on the server loads a second React.
// Not listed: React itself, the TanStack Start/Router framework (its plugin bundles it) and build-time plugins.
const NOT_PREBUNDLED = new Set(["react", "react-dom", "@tanstack/react-start", "@tanstack/react-router", "@tanstack/react-router-ssr-query", "tailwindcss-animate", "@tiptap/pm"]);
const { dependencies } = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8"));
const PREBUNDLE = Object.keys(dependencies).filter((name) => !NOT_PREBUNDLED.has(name));
// In dev the browser otherwise fetches the router as ~100 separate files after the load event, delaying hydration
// by seconds behind the preview proxy. Browser only, and every browser entry point of the router, so one copy loads.
const BROWSER_PREBUNDLE = [
  "@tanstack/react-router", "@tanstack/react-router/ssr/client", "@tanstack/router-core", "@tanstack/router-core/isServer",
  "@tanstack/router-core/ssr/client",
  "@tanstack/router-core/scroll-restoration-script", "@tanstack/history", "@tanstack/start-fn-stubs",
  "seroval", "seroval-plugins/web", "cookie-es",
];

// The preview proxy reaches this dev server as <port>-<sandbox id>.<sandbox domain>, and the sandbox id rotates,
// so a dev server allows that domain and its subdomains whenever the platform provides it, and any host when it
// doesn't: the sandbox does not always forward BASE44_SANDBOX_HOST_DOMAIN, and a dev server that rejects the
// proxy's Host header answers every request with "Blocked request. This host ... is not allowed." A build is unaffected.
const SANDBOX_HOST = process.env.BASE44_SANDBOX_HOST_DOMAIN;

// Netlify sets NETLIFY=true for the builds it runs. Only one builder may own the SSR
// environment, so a Netlify build uses the Netlify plugin and every other build
// (local dev and the Cloudflare build the Base44 publish reads) keeps Cloudflare.
const ON_NETLIFY = Boolean(process.env.NETLIFY);

// The Worker sandbox does not inherit the dev server's process.env, so the three server-side secrets the app
// reads at runtime are handed to it as Worker vars while developing. Nothing is written to a file, and a build
// never includes them: there the Worker's own bindings supply them.
const SERVER_SECRETS = ["SUPABASE_SERVICE_ROLE_KEY", "CLOUDFLARE_ACCOUNT_ID", "CLOUDFLARE_AI_TOKEN", "COMPOSIO_API_KEY"];
const DEV_SERVER_VARS = Object.fromEntries(SERVER_SECRETS.flatMap((name) => (process.env[name] ? [[name, process.env[name]]] : [])));

export default defineConfig(({ command }) => ({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  server: command === "serve" ? { allowedHosts: SANDBOX_HOST ? [`.${SANDBOX_HOST}`] : true } : undefined,
  optimizeDeps: { include: [...PREBUNDLE, ...BROWSER_PREBUNDLE] },
  environments: {
    ssr: {
      optimizeDeps: { include: PREBUNDLE },
      // Source maps for the Worker only, never served. Without the sources, so the app's code isn't copied into them.
      build: { sourcemap: true, rolldownOptions: { output: { sourcemapExcludeSources: true } } },
    },
  },
  plugins: [
    ...(ON_NETLIFY ? [] : [
      // No inspector: a restarted dev server would race the old one for port 9229 and crash.
      cloudflare({
        viteEnvironment: { name: "ssr" },
        inspectorPort: false,
        ...(command === "serve" && Object.keys(DEV_SERVER_VARS).length ? { config: { vars: DEV_SERVER_VARS } } : {}),
      }),
    ]),
    tanstackStart({ srcDirectory: "src" }),
    react(),
    ...(ON_NETLIFY ? [netlify()] : []),
  ],
}));
