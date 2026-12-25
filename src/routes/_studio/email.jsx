import { createFileRoute } from "@tanstack/react-router";
import MailApp from "@/components/mail/MailApp";

export const Route = createFileRoute("/_studio/email")({
  ssr: false,
  head: () => ({ meta: [{ title: "Mail — ReflectIQ Workspace" }] }),
  validateSearch: (search) => ({
    connected: typeof search.connected === "string" ? search.connected : undefined,
  }),
  component: EmailPage,
});

function EmailPage() {
  const { connected } = Route.useSearch();
  return <MailApp connected={connected} />;
}
