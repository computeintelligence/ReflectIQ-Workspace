import { createFileRoute } from "@tanstack/react-router";
import { requireUserRoute } from "@/lib/auth-middleware";

// Reads a private file back through the app itself, so a PDF viewer or a
// download never depends on storage handing a browser a cross-origin file.
export const Route = createFileRoute("/api/file")({
  server: {
    middleware: [requireUserRoute],
    handlers: {
      GET: async ({ request, context }) => {
        const url = new URL(request.url);
        const uri = url.searchParams.get("uri");
        const download = url.searchParams.get("download") === "1";
        if (!uri) return Response.json({ error: "Missing file" }, { status: 400 });

        const backend = (await context.getBackend());

        // Only a file this user can already see in their own workspace is served.
        const owned = await backend.entities.DocFile
          .filter({ file_uri: uri }, { limit: 1 })
          .catch(() => null);
        if (!owned?.items?.length) return Response.json({ error: "Not found" }, { status: 404 });

        const { signed_url } = await backend.asServiceRole.integrations.Core.CreateFileSignedUrl({
          file_uri: uri,
          expires_in: 300,
        });

        const upstream = await fetch(signed_url);
        if (!upstream.ok) return Response.json({ error: "Not found" }, { status: 404 });

        const name = String(owned.items[0].title || "file").replace(/["\\\r\n]/g, " ").slice(0, 80);
        return new Response(upstream.body, {
          headers: {
            "content-type": upstream.headers.get("content-type") || "application/octet-stream",
            "content-disposition": `${download ? "attachment" : "inline"}; filename="${name}"`,
            "cache-control": "private, max-age=60",
          },
        });
      },
    },
  },
});