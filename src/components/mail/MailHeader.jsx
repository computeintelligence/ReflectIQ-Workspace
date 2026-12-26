import { Loader2, PenLine, Plus, RefreshCw, Search } from "lucide-react";
import IntegrationLogo from "@/components/integrations/IntegrationLogo";
import { MAIL_FOLDERS } from "@/lib/mail-calendar";
import { cn } from "@/lib/utils";

// The mail window's own bar: the app it reads, the mailbox views, the search box
// and Compose. It sits at the top of the page, inside the workspace frame.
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
    <header className="shrink-0 border-b border-line/70">
      <div className="flex h-14 items-center gap-3 px-4 md:h-[72px] md:px-6">
        <h1 className="shrink-0 text-[20px] font-medium tracking-[-0.02em] text-ink">Mail</h1>

        <div className="ml-auto flex min-w-0 items-center gap-2">
          {account && (
            <div className="hidden h-9 min-w-0 items-center gap-2 rounded-full bg-surface pl-3 pr-2 shadow-soft ring-1 ring-line/70 sm:flex">
              <IntegrationLogo app={account} className="h-6 w-6 rounded-md border-0 bg-transparent" imageClassName="h-4 w-4" />
              <select
                value={account.toolkit}
                onChange={(event) => onAccount(event.target.value)}
                aria-label="Mailbox"
                className="h-6 min-w-0 max-w-[150px] cursor-pointer truncate bg-transparent text-[12.5px] font-medium text-ink outline-none"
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
            className="round-button h-9 w-9"
          >
            <Plus className="h-[18px] w-[18px]" strokeWidth={1.6} aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onRefresh}
            aria-label="Refresh this mailbox"
            className="round-button h-9 w-9"
          >
            <RefreshCw className={cn("h-[17px] w-[17px]", refreshing && "animate-spin")} strokeWidth={1.6} aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onCompose}
            aria-label="Compose a new message"
            className="btn-brand inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium sm:px-4"
          >
            <PenLine className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
            <span className="hidden sm:inline">Compose</span>
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 px-4 pb-3 md:px-6">
        <div className="flex min-w-0 items-center gap-1 overflow-x-auto">
          {MAIL_FOLDERS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onFolder(item.id)}
              aria-current={folder === item.id ? "true" : undefined}
              className={cn(
                "h-8 shrink-0 rounded-full px-3.5 text-[12.5px] font-medium transition-colors",
                folder === item.id ? "bg-ink text-surface" : "text-ink-muted hover:text-ink"
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        <label className="relative ml-auto flex w-full items-center sm:w-64">
          <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-ink-muted" strokeWidth={1.6} aria-hidden="true" />
          <input
            value={search}
            onChange={(event) => onSearch(event.target.value)}
            placeholder="Search mail"
            aria-label="Search mail"
            className="h-9 w-full rounded-full border border-line bg-surface pl-9 pr-8 text-[12.5px] text-ink outline-none placeholder:text-ink-muted/80 focus:border-brand-violet/40"
          />
          {refreshing && <Loader2 className="absolute right-3 h-3.5 w-3.5 animate-spin text-ink-muted" aria-hidden="true" />}
        </label>
      </div>
    </header>
  );
}
