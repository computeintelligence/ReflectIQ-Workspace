import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Code2, Copy, Download, ExternalLink, Link2, QrCode, Workflow } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

function copy(text, what) {
  navigator.clipboard?.writeText(text).then(() => toast.success(`${what} copied`), () => toast.error("Your browser blocked copying. Select the text and copy it."));
}

function Card({ icon: Icon, title, text, children }) {
  return (
    <section className="rounded-2xl border border-line bg-surface p-5 shadow-soft">
      <h2 className="flex items-center gap-2 text-[15px] font-bold text-ink"><Icon className="h-[18px] w-[18px] text-brand-violet" aria-hidden="true" />{title}</h2>
      <p className="mb-3 mt-0.5 text-[12.5px] text-ink-muted">{text}</p>
      {children}
    </section>
  );
}

export default function SharePanel({ url, title, closed }) {
  const [qr, setQr] = useState("");
  const embed = `<iframe src="${url}?embed=1" title="${title.replace(/["<>&]/g, "")}" width="100%" height="700" style="border:0"></iframe>`;

  useEffect(() => {
    let alive = true;
    import("qrcode")
      .then((module) => (module.default || module).toDataURL(url, { width: 640, margin: 2, errorCorrectionLevel: "M" }))
      .then((image) => alive && setQr(image))
      .catch(() => alive && toast.error("We couldn't draw the QR code."));
    return () => {
      alive = false;
    };
  }, [url]);

  return (
    <div className="mx-auto w-full max-w-2xl space-y-4 px-4 py-6">
      {closed && <p role="status" className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-[13px] text-amber-900">This form is closed, so the link shows your closed message. Open it again in Settings.</p>}
      <Card icon={Link2} title="Link" text="Anyone with this link can answer. They don't need an account.">
        <div className="flex flex-wrap gap-2">
          <input readOnly value={url} onFocus={(event) => event.target.select()} aria-label="Form link" className="h-11 min-w-0 flex-1 basis-60 rounded-xl border border-line bg-canvas px-3 text-[13px] text-ink outline-none" />
          <Button onClick={() => copy(url, "Link")} className="btn-brand h-11 rounded-full px-4"><Copy className="mr-1.5 h-4 w-4" aria-hidden="true" />Copy</Button>
          <Button asChild variant="outline" className="h-11 rounded-xl border-line"><a href={url} target="_blank" rel="noreferrer"><ExternalLink className="mr-1.5 h-4 w-4" aria-hidden="true" />Open</a></Button>
        </div>
      </Card>
      <Card icon={QrCode} title="QR code" text="Print it or put it on a slide; a phone camera opens the form.">
        <div className="flex flex-wrap items-center gap-5">
          <div className="grid h-40 w-40 place-items-center rounded-2xl border border-line bg-white p-2">{qr && <img src={qr} alt="QR code that opens this form" className="h-full w-full" />}</div>
          <Button asChild variant="outline" className="h-11 rounded-xl border-line" disabled={!qr}><a href={qr || undefined} download="form-qr-code.png"><Download className="mr-1.5 h-4 w-4" aria-hidden="true" />Download PNG</a></Button>
        </div>
      </Card>
      <Card icon={Code2} title="Put it on a website" text="Paste this where the form should appear.">
        <pre className="overflow-x-auto whitespace-pre-wrap break-all rounded-xl bg-canvas p-3 text-[12px] leading-relaxed text-ink">{embed}</pre>
        <Button onClick={() => copy(embed, "Code")} variant="outline" className="mt-3 h-10 rounded-xl border-line"><Copy className="mr-1.5 h-4 w-4" aria-hidden="true" />Copy code</Button>
      </Card>
      <Card icon={Workflow} title="Do something with every answer" text="Send an email, add a spreadsheet row or post to Slack when someone submits.">
        <Button asChild variant="outline" className="h-10 rounded-xl border-line"><Link to="/automations">Open Automations</Link></Button>
      </Card>
    </div>
  );
}
