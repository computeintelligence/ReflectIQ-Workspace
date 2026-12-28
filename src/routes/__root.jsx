import { HeadContent, Outlet, Scripts, createRootRoute } from "@tanstack/react-router";
import { DefaultCatchBoundary } from "@/components/DefaultCatchBoundary";
import { NotFound } from "@/components/NotFound";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider } from "@/lib/AuthContext";
import { ReflectIQProvider } from "@/components/reflectiq/ReflectIQProvider";
import { ThemeProvider } from "@/components/ThemeProvider";
import ServiceWorker from "@/components/ServiceWorker";
import SplashScreen from "@/components/shell/SplashScreen";
import appCss from "@/index.css?url";

export const Route = createRootRoute({
  // Per-page <title>/meta come from each route's head(); this is the shared base.
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "ReflectIQ Workspace — Documents, data, decks and design" },
      { name: "description", content: "ReflectIQ Workspace brings documents, spreadsheets, presentations, forms, design and PDFs into one workspace, with the ReflectIQ assistant built in." },
      { name: "theme-color", content: "#D3D6F4" },
    ],
    // No icon link: the platform adds the app's logo when serving.
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Google+Sans:wght@400..700&family=Inter:wght@300..800&family=Outfit:wght@400..700&family=Lora:wght@400;600&family=Merriweather:wght@400;700&family=Playfair+Display:wght@400;600&family=Libre+Baskerville:wght@400;700&family=Crimson+Text:wght@400;600&family=DM+Serif+Display&family=Roboto+Slab:wght@400;600&family=Poppins:wght@400;600&family=Montserrat:wght@400;600&family=Source+Sans+3:wght@400;600&family=Nunito:wght@400;600&family=Work+Sans:wght@400;600&family=Roboto:wght@400;700&family=Open+Sans:wght@400;600&family=JetBrains+Mono:wght@400;600&display=swap",
      },
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "icon", href: "/images/robot.webp" },
      { rel: "apple-touch-icon", href: "/images/robot.webp" },
    ],
  }),
  errorComponent: DefaultCatchBoundary,
  notFoundComponent: () => <NotFound />,
  shellComponent: RootDocument,
  component: RootComponent,
});

function RootComponent() {
  return (
    <ThemeProvider>
      <SplashScreen />
      <AuthProvider>
        <ReflectIQProvider>
          <Outlet />
          <ServiceWorker />
          <Toaster />
        </ReflectIQProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

// The document. There is no index.html: the server renders <html> from here.
function RootDocument({ children }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      {/* data-react-root: the builder's preview bridge looks for #root and falls back to this. */}
      <body data-react-root="true">
        {children}
        <Scripts />
      </body>
    </html>
  );
}