# Decisions

Phase 1 decisions and why they were made. Newest entries at the bottom.

## 1. Platform stack instead of Next.js, Supabase and Tiptap

The brief specifies Next.js (App Router), Supabase and Tiptap. This workspace runs on Base44:
TanStack Start on Vite with platform-managed authentication, entities and file storage. Building
on the platform's own primitives means sign-in, row-level security and private uploads are handled
by the platform rather than re-implemented, and there is no second database or auth service to
keep in sync. Tiptap belongs to Phase 2 (the composer); it will be added when that phase starts.

## 2. Authentication is platform-owned

`/login`, `/register`, `/forgot-password`, `/reset-password` and `/mfa` use the platform's auth
components. Email + password registration verifies with a six-digit code; Google sign-in and
password reset are configured in the app dashboard. No password, token or session logic is written
in this repository, and no secret reaches the browser.

## 3. Owner-only row-level security on every entity

`Workspace`, `Book`, `Asset` and `Notification` each restrict read, create, update and delete to
`created_by_id == {{user.id}}`. Authors are solo in Phase 1, so there is no shared or team scope to
model yet. Admins are deliberately *not* given a branch: a private manuscript should not be
readable by an app administrator.

## 4. Theme lives on the device, not on the user record

The brief lists theme as a User preference. It is stored in `localStorage` and applied by
`ThemeProvider`, falling back to the system preference on first visit. A device-local value avoids
a round trip and a flash of the wrong theme on load, and there is no cross-device preference to
sync until the product has real settings. If theme syncing is wanted later, it can be added to the
`User` entity with a write lock.

## 5. Sample data is opt-in and labelled

An empty workspace offers “Add sample books”, which creates three real `Book` records with
`is_sample: true`. Cards show a **Sample** badge, and the books can be renamed or deleted like any
other. Nothing is seeded automatically, and no sample data is presented as the author's own.

## 6. No fake integrations, publishing or payments

`/publish` lists the phase plan and states which tools are live. It does not offer store
connections, upload automation or checkout. The upgrade banner says billing opens later and that
nothing is charged today. The brief's rule — never ask for store passwords, never automate uploads
with browser bots — is stated on that page so it is visible to the author.

## 7. Gradient colours were deepened for contrast

The palette's violet `#7C5CF0` and blue `#3B8DF5` are used for decorative fills. White text on the
blue end of the primary button gradient measured about 3.3:1, so the button gradient ends on a
deeper blue (`--brand-button-end`) that measures about 4.9:1. Gradient headline text ends on a
deeper magenta (`--brand-gradient-end`) for the same reason. The palette reads unchanged at a
glance and both pass WCAG 2.2 AA.

## 8. Search is a server query

Book search sends a case-insensitive title match to the database rather than filtering a loaded
list, so it keeps working as a library grows. It is debounced by 300 ms.

## 9. Import stops at the file

Import uploads the manuscript privately (`UploadPrivateFile`), records an `Asset`, and creates a
`Book` titled from the filename. From Phase 2, Markdown and plain text are also read into `Chapter`
records; DOCX and PDF are not parsed (see 13). The import screen says which happened, so no author
is misled about their text.

## 10. PWA without offline caching

`public/sw.js` is a network-only service worker: it makes the app installable but never caches
rendered HTML, so a deploy can never leave a stale app shell behind. Offline editing is still not
supported: autosave needs a connection, so the composer warns before you leave a tab with text that
has not been saved yet.

## 11. The composer writes Markdown in a plain surface

Tiptap is not part of the platform's installed packages, so the composer is a styled text surface
that stores Markdown, with a rendered preview using `react-markdown`. Markdown keeps chapters
portable (they can leave as EPUB or print later without an HTML sanitiser in between), makes word
counts exact, and avoids a rich-text model that a later layout phase would have to convert anyway.

## 12. Autosave writes the chapter, not the book

Each chapter is its own record, so a save only rewrites the chapter being edited and then updates
the book's total word count. Switching chapters flushes the draft first, so no text is ever lost by
navigating. A version snapshot is created at most once every ten minutes per chapter, which keeps
history useful without a write on every keystroke.

## 13. Import parses Markdown and text, not DOCX

Markdown and plain-text manuscripts are read in the browser and split on `#`/`##` headings; prose
without headings is chunked into parts of about 900 words so a long draft is never one endless
chapter. DOCX and PDF need a document parser that is not in the installed packages, so those files
are stored privately as an `Asset` and the author starts chapters by hand. The import screen says
so plainly rather than pretending the text was read.

## 14. Tests deferred to Phase 8

Vitest and Playwright are in the brief's stack, but Phase 1 ships no test runner and the platform
owns build and lint. Flows were reviewed by hand at 360, 390, 768, 1024 and 1440 px. Wiring a
runner is tracked with the Phase 8 quality work rather than shipping a half-configured setup.

## 15. AI runs through a signed-in server function

Reviews and rewrites are server functions guarded by `requireUser`, so an anonymous visitor can
never spend the app's AI credits. They receive the chapter text the author is looking at (not a
stored copy), capped at 20,000 characters, and return a fixed shape: a summary, a score and quotes
copied from the text. A rewrite is never applied automatically — it is shown first and the author
chooses "Use this version" or "Keep mine", so a model can't silently replace a draft.

## 16. EPUB is built in the browser with a store-only ZIP

`src/lib/export/zip.js` writes a minimal ZIP archive with every entry stored rather than deflated,
which is exactly what EPUB requires for its `mimetype` entry and is valid for the rest. That keeps
exports working with no server round trip, no package dependency and no file ever leaving the
author's device. The archive was checked with Python's `zipfile` (`testzip()` passes, `mimetype` is
the first stored entry) before shipping.

## 17. A cover is a design, not an uploaded image

`cover_theme` stores one of six designed styles, and the cover is rendered from the book's own
title, subtitle and author name wherever it appears. It stays crisp at any size, needs no storage,
and can't go stale when the title changes. "Download PNG" rasterises the same preview with
`html2canvas` at 3× so the file can be uploaded to a store.

## 18. Print/PDF uses the browser's own print dialog

Rather than bundling a PDF engine, `/print/:id` renders the book as a clean document and hands it to
the browser's print dialog, where "Save as PDF" produces the file. The app shell carries
`print:hidden` classes and the page sets its own `@page` margins, so the PDF contains only the
manuscript.

## 19. The composer is a Markdown editor with a document-style toolbar

The formatting toolbar edits the Markdown a chapter already stores rather than introducing a
rich-text model: every button is a selection transform in `src/lib/markdown-format.js` (wrap, line
prefix, heading level, insert, strip). Chapters stay portable, word counts stay exact, and
formatting survives the EPUB, Markdown and print exports with no HTML sanitiser in between.
Keyboard shortcuts (Ctrl+B/I/K/F), find and replace and focus mode all sit on the same textarea, so
saving and versioning are untouched.

## 20. A layout template is output, not decoration

Page size, margin, typefaces, body size, leading, indent, spacing, drop cap and chapter opener are
stored on the book as `layout`, and are consumed by the print/PDF view (CSS variables plus an
`@page` rule) and by the EPUB stylesheet generated at export time. The designer's preview renders
the same values, so what the author sees is what the exports do. The six templates are starting
points; every value can be overridden and saved.

## 21. Grammar fixes are applied, never silent

`checkChapterText` returns each issue with the exact span to replace and its correction, so "Apply"
is a string replacement the author can see and undo. Nothing is rewritten on the author's behalf:
the rewrite tool still shows its version first and waits for "Use this version". Both run through
`requireUser`, so an anonymous visitor can never spend the app's AI credits.

## 22. Illustrations travel with the text; the trailer does not

A generated illustration is inserted into a chapter as an ordinary Markdown image reference, so it
moves with the manuscript into every export. The trailer is a six-second vertical clip stored as a
URL on the book: it is marketing material, not part of the EPUB, which cannot carry video.

## 23. Studios replace the workspace shell

The composer and the design studio take over the whole window instead of sitting inside the app
sidebar: each carries a compact top bar (book title, design/publishing shortcuts, profile) and a
60 px tool rail, and a back arrow returns to the workspace. Writing and designing want the width,
and a sidebar plus a chapter list plus a canvas in one window leaves nothing for the work itself.
Both live under one pathless `_studio` route that keeps the same signed-in gate as the rest of the
app.

## 24. A chapter has its own page

`/composer/:bookId` keeps the fast inline editor with the chapter list beside it; each chapter also
has a page of its own at `/composer/:bookId/chapters/:chapterId` with a Write tab and a Media tab.
The dedicated page is where a chapter gets its cover and its images, so the writing surface stays
quiet. Both pages autosave through the same rule (one second after typing stops) and both keep the
book's word count in step: the dedicated page applies the chapter's word delta to the book rather
than re-summing every chapter on each save.

## 25. The design studio is a saved object, not a canvas library

A design is a small object on the book — format, theme, copy, typeface, alignment, scale, tracking,
scrim, background URL — rendered by one React component with inline styles and rasterised with
`html2canvas` for the PNG export and for "use as book cover". Keeping the design declarative means
it reopens exactly as it was saved, exports at 3× from the same markup, and needs no editor state
to survive a reload. The uploads here are public (`UploadPublicFile`): a cover and a chapter image
have to be fetchable by a store, an EPUB reader and a print job, so a private, expiring link would
break every export.

## 26. Page numbers are a layout setting, not a print trick

`pageNumbers` and `runningHead` join the rest of the layout on the book. They render in the page
preview and in the EPUB stylesheet, and the print view adds a repeating running head plus a
`@bottom-center` folio rule for engines that support CSS margin boxes. Browsers that do not print
page numbers themselves are honest about it: the on-screen preview shows the folio the layout asks
for.

## 27. The account, plan and credits are one server-owned record

An account is either an individual's or an organization's, and both forms write the same `accounts`
row the profile edits later — the onboarding asks for the choice first so the organization form
collects company details (name, size, industry, VAT number, billing email, address) while the
individual form collects only personal ones. The plan, its credit balance and its team live in
`subscriptions` and `team_members`, which the browser may read but never write: changing a plan,
buying credits or adding a teammate runs in a server function that checks the caller and then writes
with the service role. That keeps a plan from being set by editing a request, and it is the same
reason the AI allowance is applied where the AI itself is called — every signed-in AI call in
`buildBackend` checks the plan's daily request limit and monthly credits first and records what it
spent afterwards, so a limit cannot be bypassed by calling the assistant from a different screen. A
background job with no visitor behind it (an automation running on its own) belongs to nobody's
allowance and is not charged.

Plans are Free (5 GB, 25 credits, 5 AI requests a day, no teams), Premium ($20: 25 GB, 100 credits,
36 a day, teams) and Ultra ($40: 50 GB, 250 credits, 65 a day, teams), with credit packs on the two
paid plans. Storage in use is summed from the files and assets a person owns through the
`account_storage` view, so the sidebar card and the billing page read the same number. Card payments
are not connected yet: choosing a plan or a credit pack applies it to the account immediately and
charges nothing, and the billing page says so rather than implying a subscription was bought.