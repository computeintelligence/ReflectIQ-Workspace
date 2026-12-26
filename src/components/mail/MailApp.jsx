import { useCallback, useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  listMailAccountsFn,
  listMailMessages,
  readMailMessage,
  replyMailMessage,
  sendMailMessage,
} from "@/lib/mail-calendar-fns";
import { MAIL_FOLDERS, mailQuery, senderEmail } from "@/lib/mail-calendar";
import MailHeader from "@/components/mail/MailHeader";
import MailList from "@/components/mail/MailList";
import MailMessageView from "@/components/mail/MailMessageView";
import ComposeDialog from "@/components/mail/ComposeDialog";
import ConnectAppPanel from "@/components/integrations/ConnectAppPanel";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

// Email, the whole window: the mailbox views, the list, the open message and
// Compose, all reading and writing through the mail app the person connected.
export default function MailApp({ connected }) {
  const loadAccounts = useServerFn(listMailAccountsFn);
  const loadMessages = useServerFn(listMailMessages);
  const openMessage = useServerFn(readMailMessage);
  const send = useServerFn(sendMailMessage);
  const reply = useServerFn(replyMailMessage);

  // Server functions are new on every render, so the effects read them here
  // instead of depending on them and re-fetching in a loop.
  const api = useRef({});
  api.current = { loadAccounts, loadMessages, openMessage, send, reply };

  const [accounts, setAccounts] = useState([]);
  const [accountsLoading, setAccountsLoading] = useState(true);
  const [accountsError, setAccountsError] = useState("");
  const [toolkit, setToolkit] = useState("");
  const [folder, setFolder] = useState("inbox");
  const [search, setSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [messages, setMessages] = useState([]);
  const [nextToken, setNextToken] = useState(null);
  const [listLoading, setListLoading] = useState(false);
  const [listError, setListError] = useState("");
  const [loadingMore, setLoadingMore] = useState(false);
  const [selectedId, setSelectedId] = useState("");
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [composeOpen, setComposeOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [sendingReply, setSendingReply] = useState(false);
  const [connectOpen, setConnectOpen] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const active = accounts.filter((account) => account.status === "ACTIVE");
  const account = active.find((item) => item.toolkit === toolkit) || null;

  const refreshAccounts = useCallback(async () => {
    setAccountsLoading(true);
    try {
      const list = await api.current.loadAccounts();
      setAccounts(list);
      setAccountsError("");
      const usable = list.filter((item) => item.status === "ACTIVE");
      setToolkit((current) => (usable.some((item) => item.toolkit === current) ? current : usable[0]?.toolkit || ""));
      return list;
    } catch (problem) {
      setAccountsError(problem?.message || "We couldn't read your connected mail apps.");
      return [];
    } finally {
      setAccountsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshAccounts();
  }, [refreshAccounts]);

  // Coming back from the provider's sign-in: the app is connected now.
  useEffect(() => {
    if (!connected) return;
    toast.success("Mail app connected.");
    refreshAccounts();
  }, [connected, refreshAccounts]);

  // The search box waits for a pause in typing before it queries the mailbox.
  useEffect(() => {
    const timer = setTimeout(() => setAppliedSearch(search), 350);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    if (!toolkit) return undefined;
    let alive = true;
    setListLoading(true);
    setListError("");
    setSelectedId("");
    setDetail(null);
    api.current
      .loadMessages({ data: { toolkit, query: mailQuery(folder, appliedSearch), limit: 20 } })
      .then((page) => {
        if (!alive) return;
        setMessages(page.messages || []);
        setNextToken(page.nextPageToken || null);
      })
      .catch((problem) => {
        if (!alive) return;
        setMessages([]);
        setNextToken(null);
        setListError(problem?.message || "We couldn't read that mailbox.");
      })
      .finally(() => alive && setListLoading(false));
    return () => {
      alive = false;
    };
  }, [toolkit, folder, appliedSearch, reloadKey]);

  const loadMore = async () => {
    if (!nextToken || loadingMore) return;
    setLoadingMore(true);
    try {
      const page = await api.current.loadMessages({
        data: { toolkit, query: mailQuery(folder, appliedSearch), pageToken: nextToken, limit: 20 },
      });
      setMessages((current) => [...current, ...(page.messages || [])]);
      setNextToken(page.nextPageToken || null);
    } catch (problem) {
      toast.error(problem?.message || "Older messages couldn't be loaded.");
    } finally {
      setLoadingMore(false);
    }
  };

  const selectMessage = async (message) => {
    setSelectedId(message.id);
    setDetail(null);
    setDetailError("");
    setDetailLoading(true);
    try {
      const full = await api.current.openMessage({ data: { toolkit, messageId: message.id } });
      setDetail(full);
    } catch (problem) {
      setDetailError(problem?.message || "That message couldn't be opened.");
    } finally {
      setDetailLoading(false);
    }
  };

  const handleSend = async (form) => {
    setSending(true);
    try {
      await api.current.send({ data: { toolkit, ...form } });
      toast.success("Message sent.");
      setReloadKey((key) => key + 1);
      return true;
    } catch (problem) {
      toast.error(problem?.message || "The message wasn't sent.");
      return false;
    } finally {
      setSending(false);
    }
  };

  const handleReply = async (body) => {
    if (!detail) return false;
    setSendingReply(true);
    try {
      await api.current.reply({
        data: { toolkit, threadId: detail.threadId || detail.id, to: senderEmail(detail.from), body },
      });
      toast.success("Reply sent.");
      return true;
    } catch (problem) {
      toast.error(problem?.message || "The reply wasn't sent.");
      return false;
    } finally {
      setSendingReply(false);
    }
  };

  const folderLabel = MAIL_FOLDERS.find((item) => item.id === folder)?.label || "Mail";

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <MailHeader
        accounts={active}
        account={account}
        onAccount={setToolkit}
        folder={folder}
        onFolder={setFolder}
        search={search}
        onSearch={setSearch}
        onCompose={() => setComposeOpen(true)}
        onRefresh={() => setReloadKey((key) => key + 1)}
        refreshing={listLoading}
        onAddAccount={() => setConnectOpen(true)}
      />

      {accountsLoading && (
        <p className="px-4 py-6 text-[13px] text-ink-muted">Looking up the mail apps you've connected…</p>
      )}

      {!accountsLoading && !account && (
        <div className="min-h-0 flex-1 overflow-y-auto">
          {accountsError && (
            <p className="mx-auto mt-6 max-w-3xl rounded-2xl bg-surface p-4 shadow-soft ring-1 ring-line/60 text-[12.5px] text-ink-muted">
              {accountsError}
            </p>
          )}
          <ConnectAppPanel
            category="email"
            returnTo="/email"
            heading="Connect the mailbox you work in"
            description="ReflectIQ reads and sends through the email app you connect here — Gmail, Outlook or any other mailbox in the catalog. You choose which one this page uses, and can switch any time."
          />
        </div>
      )}

      {!accountsLoading && account && (
        <div className="flex min-h-0 flex-1">
          <div
            className={cn(
              "min-h-0 w-full flex-col border-line/70 md:flex md:w-[300px] md:shrink-0 md:border-r lg:w-[330px] xl:w-[390px]",
              selectedId ? "hidden md:flex" : "flex"
            )}
          >
            <MailList
              messages={messages}
              selectedId={selectedId}
              onSelect={selectMessage}
              loading={listLoading}
              error={listError}
              nextPageToken={nextToken}
              onMore={loadMore}
              loadingMore={loadingMore}
              folderLabel={folderLabel}
            />
          </div>

          <div className={cn("min-h-0 min-w-0 flex-1 md:flex", selectedId ? "flex" : "hidden md:flex")}>
            <MailMessageView
              message={detail}
              loading={detailLoading}
              error={detailError}
              onReply={handleReply}
              sending={sendingReply}
              toolkit={toolkit}
              onBack={() => {
                setSelectedId("");
                setDetail(null);
              }}
            />
          </div>
        </div>
      )}

      <ComposeDialog
        open={composeOpen}
        onOpenChange={setComposeOpen}
        onSend={handleSend}
        sending={sending}
        accountName={account?.name}
      />

      <Dialog open={connectOpen} onOpenChange={setConnectOpen}>
        <DialogContent className="max-h-[92svh] overflow-y-auto rounded-3xl border-line bg-surface p-0 sm:max-w-3xl">
          <DialogHeader className="sr-only">
            <DialogTitle>Connect another email app</DialogTitle>
          </DialogHeader>
          <ConnectAppPanel
            category="email"
            returnTo="/email"
            heading="Connect another mailbox"
            description="Pick the app you want this page to read and send through. It shows up in the mailbox menu as soon as it's connected."
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
