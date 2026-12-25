import { Link } from "@tanstack/react-router";
import { ArrowLeft, Loader2, PenLine, Plus, RefreshCw, Search } from "lucide-react";
import BrandLogo from "@/components/BrandLogo";
import IntegrationLogo from "@/components/integrations/IntegrationLogo";
import { MAIL_FOLDERS } from "@/lib/mail-calendar";
import { cn } from "@/lib/utils";

// The mail window's own bar: the app it reads, the mailbox views, the search box
// and Compose. It replaces the workspace chrome for as long as the page is open.
export default function MailHeader({
  accounts,
  account,
  onAccount,
  folder,
  onFolder,
  search,
  onSearch,
  onCompose,
  onRefresh,
  refreshing,
  onAddAccount,
}) {
  return (
    <header className="shrink-0 border-b border-line bg-surface">
      <div className="flex h-14 items-center gap-2 px-3 sm:px-4">
        <Link
          to="/home"
          aria-label="Back to the workspace"
          className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-ink-muted transition-colors hover:bg-canvas hover:text-ink"
        >
          <ArrowLeft className="h-[18px] w-[18px]" aria-hidden="true" />
        </Link>
        <BrandLogo size={24} className="hidden sm:inline-flex" />
        <span className="text-[15px] font-bold tracking-tight text-ink">Mail</span>

        <div className="ml-auto flex items-center gap-1.5">
          {account && (
            <div className="hidden items-center gap-2 rounded-lg border border-line bg-canvas/60 py-1 pl-1.5 pr-1 sm:flex">
              <IntegrationLogo app={account} className="h-6 w-6 rounded-md border-0 bg-transparent" imageClassName="h-4 w-4" />
              <select
                value={account.toolkit}
                onChange={(event) => onAccount(event.target.value)}
                aria-label="Mailbox"
                className="h-6 max-w-[150px] cursor-pointer truncate bg-transparent text-[12.5px] font-medium text-ink outline-none"
              >
                {accounts.map((item) => (
                  <option key={item.id} value={item.toolkit}>
                    {item.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <button
            type="button"
            onClick={onAddAccount}
            aria-label="Connect another email app"
            className="grid h-9 w-9 place-items-center rounded-lg text-ink-muted transition-colors hover:bg-canvas hover:text-ink"
          >
            <Plus className="h-[18px] w-[18px]" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onRefresh}
            aria-label="Refresh this mailbox"
            className="grid h-9 w-9 place-items-center rounded-lg text-ink-muted transition-colors hover:bg-canvas hover:text-ink"
          >
            <RefreshCw className={cn("h-[17px] w-[17px]", refreshing && "animate-spin")} aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onCompose}
            aria-label="Compose a new message"
            className="btn-brand inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-[13px] font-semibold sm:px-3"
          >
            <PenLine className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Compose</span>
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-line px-3 py-2 sm:px-4">
        <div className="flex min-w-0 items-center gap-1 overflow-x-auto">
          {MAIL_FOLDERS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onFolder(item.id)}
              aria-current={folder === item.id ? "true" : undefined}
              className={cn(
                "shrink-0 rounded-lg px-2.5 py-1.5 text-[12.5px] font-medium transition-colors",
                folder === item.id ? "bg-canvas text-ink" : "text-ink-muted hover:bg-canvas/60 hover:text-ink"
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        <label className="relative ml-auto flex w-full items-center sm:w-64">
          <Search className="pointer-events-none absolute left-2.5 h-4 w-4 text-ink-muted" aria-hidden="true" />
          <input
            value={search}
            onChange={(event) => onSearch(event.target.value)}
            placeholder="Search mail"
            aria-label="Search mail"
            className="h-9 w-full rounded-lg border border-line bg-canvas/60 pl-8 pr-2.5 text-[12.5px] text-ink outline-none placeholder:text-ink-muted/80 focus:border-brand-violet/40"
          />
          {refreshing && <Loader2 className="absolute right-2 h-3.5 w-3.5 animate-spin text-ink-muted" aria-hidden="true" />}
        </label>
      </div>
    </header>
  );
}
