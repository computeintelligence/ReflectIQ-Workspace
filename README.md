# MyEbooks

A calm, responsive workspace where solo authors write, design, publish and market their ebooks.

**Phase 1 is what is live today:** the design system, the responsive app shell, the welcome and
sign-in experience, and the private Home dashboard. The composer, AI assistant, layout, designer,
publishing and marketing tools are scheduled in later phases (see `docs/DECISIONS.md`).

## What works now

- **Welcome** at `/` with an original logo, a floating-pages illustration and the headline
  “Write, design and publish your next book”.
- **Authentication** at `/login`, `/register`, `/forgot-password`, `/reset-password` and `/mfa`:
  email + password with a six-digit code, Google sign-in and password reset, all handled by the
  platform. No password or session code lives in this repository.
- **Home** at `/home`: greeting and avatar, book search with optional voice input, notifications,
  an upgrade banner, New book and Import actions, recently opened books with progress, a
  next-step panel per book, and recently added files.
- **Books** at `/books` and `/books/:id`: your library, plus a book page where you can rename a
  book, change its stage, set progress, or delete it.
- **Create** at `/create` and **Import** at `/import`: a real new-book flow, and a manuscript
  import that stores the file privately and reads Markdown or plain text into chapters.
- **Composer** at `/composer/:id`, a full-window writing studio with its own toolbar and tool rail:
  a chapter list, a document-style formatting toolbar (headings, bold, italic, lists, checklists,
  quotes, links, images, tables, scene breaks, clear formatting), keyboard shortcuts, find and
  replace, focus mode, Markdown with a rendered preview, autosave one second after you stop typing,
  word and reading-time counts, chapter reordering, and a version history that keeps a snapshot about
  every ten minutes.
- **Chapter pages** at `/composer/:id/chapters/:chapterId`: one chapter on its own page, with a
  Write tab, a Media tab (book cover upload plus a chapter image library that inserts straight into
  the text) and the AI writing tools.
- **Writing tools** in the composer: a copy-edit pass listing every spelling, grammar, punctuation,
  repetition and style problem with a one-tap fix, a chapter review with a score and quoted issues,
  and an optional rewrite you accept or discard. All of it runs server-side, only for a signed-in
  author.
- **Design studio** at `/design/:id`: a graphics studio in the shape of a page builder — four
  formats (cover, square post, story, quote card), eight themes, editable headline, subhead and
  author line, typeface, alignment, size, letter spacing, AI or uploaded backgrounds, PNG export and
  "use as book cover". The same page carries the book trailer and the page layout.
- **Page layout**: eleven templates with page size, margins, typefaces, leading, indent, drop cap,
  chapter opener, page numbers (centered or outer) and a running head — all consumed by the print/PDF
  view and the EPUB stylesheet.
- **Publishing** at `/publish` and `/publish/:id`: a readiness checklist, store description and
  keywords, plus EPUB, Markdown and print/PDF exports built in the browser.
- **Marketing** at `/marketing`: store description and keywords per book, plus an AI launch kit
  (tagline, description, three social captions, hashtags and a newsletter note) with copy buttons.
- **Notifications** at `/notifications`, **Settings** at `/settings` and **Profile** at `/profile`:
  unread receipts, light/dark theme, export of all your data as JSON, deletion of all your data, and
  your account summary with what you have written.
- **Publish** at `/publish`: an honest status page showing which phase each tool arrives in.

Every screen has loading, empty, error and success states.

## Stack

This app runs on the Base44 platform: TanStack Start (React 19, server-rendered routes) on Vite,
Tailwind CSS, shadcn/ui and Lucide icons, with platform-managed authentication, entities and file
storage. The original brief asked for Next.js, Supabase and Tiptap; the platform equivalents are
recorded in `docs/DECISIONS.md`.

## Data and privacy

Four entities are defined in `base44/entities/`:

| Entity | Holds |
| --- | --- |
| `Workspace` | Owner, name, plan |
| `Book` | Title, genre, stage, progress, word count, cover, last opened |
| `Asset` | Filename, private file reference, type, size, source, book link |
| `Chapter` | Book link, title, Markdown text, order, word count |
| `ChapterVersion` | Snapshot of a chapter's title, text and word count |
| `Notification` | Message, type, read state, in-app link |

Every entity has row-level security restricted to the record's creator, so an author only ever sees
their own books, files and notifications. The built-in `User` record provides identity.

Imported manuscripts are uploaded with `UploadPrivateFile` and opened through short-lived signed
links — there is no public URL for any author file.

## PWA

`public/manifest.webmanifest`, `public/icon.svg` and `public/icon-maskable.svg` describe the
installable app, and `public/sw.js` registers a network-only service worker so the browser can
offer installation without caching app HTML. The app opens on `/home`.

## Accessibility and responsiveness

- Layouts are designed for 360, 390, 768, 1024 and 1440 px: bottom tabs under 768 px, an icon rail
  from 768 px, a labelled sidebar from 1024 px.
- Touch targets are at least 44 px, the bottom bar respects safe-area insets, and pages never
  scroll horizontally.
- Focus is always visible, every control has a label, and gradient text and buttons use deeper end
  colours so they pass WCAG 2.2 AA contrast.
- `prefers-reduced-motion` removes animation and smooth scrolling.

## Secrets

No third-party secret is required in Phase 1. Nothing sensitive is read in the browser, and
`.env.example` documents that the file is intentionally empty.

## Local checks

The platform builds and lints the app on save. The brief's Vitest and Playwright suites are not
wired up yet because Phase 1 ships no test runner; the flows above were reviewed by hand at all
five target widths. Tests are tracked as a Phase 8 item.

## Roadmap

1. ✅ Design system, responsive shell, welcome, sign-in, Home
2. ✅ Composer, import parsing, autosave, versions
3. ✅ AI review, quoted issues and an optional rewrite
4. ✅ EPUB, Markdown and print/PDF export
5. ✅ Cover designer with PNG download
6. ✅ Publishing details, readiness checklist and export pack
7. Marketing, analytics, integrations
8. Accessibility, security, speed, payments, launch