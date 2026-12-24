import { refOf } from "@/lib/sheet";

const head = { b: true, bg: "#efe9ff", color: "#3b1d8f" };
const title = { b: true, size: 16, color: "#1a1a1f" };
const money = { format: "currency" };
const bold = { b: true };
const total = { b: true, bg: "#f6f4ff", format: "currency" };

// Builds the cells object from a plain grid of rows.
function grid(rows, styles = {}) {
  const cells = {};
  rows.forEach((row, r) => {
    row.forEach((value, c) => {
      if (value === "" || value === null || value === undefined) return;
      const style = styles[refOf(r, c)];
      cells[refOf(r, c)] = style ? { v: value, s: style } : { v: value };
    });
  });
  return cells;
}

const sheet = (name, rows, cols, cells) => ({ active: 0, sheets: [{ name, rows, cols, cells }] });

const budget = () => {
  const cells = grid(
    [
      ["Month", "Income", "Expenses", "Saved"],
      ["January", 4200, 3100, "=B2-C2"],
      ["February", 4200, 2850, "=B3-C3"],
      ["March", 4600, 3300, "=B4-C4"],
      ["Total", "=SUM(B2:B4)", "=SUM(C2:C4)", "=SUM(D2:D4)"],
    ],
    {
      "A1": head, "B1": head, "C1": head, "D1": head,
      "B2": money, "C2": money, "D2": money,
      "B3": money, "C3": money, "D3": money,
      "B4": money, "C4": money, "D4": money,
      "A5": bold, "B5": total, "C5": total, "D5": total,
    }
  );
  return sheet("Budget", 40, 8, cells);
};

const invoice = () => {
  const cells = grid(
    [
      ["INVOICE", "", "", ""],
      ["Invoice #", "2026-001", "", ""],
      ["Date", "=TODAY()", "", ""],
      ["", "", "", ""],
      ["Bill to", "", "", ""],
      ["", "", "", ""],
      ["Description", "Qty", "Rate", "Amount"],
      ["Copy edit", 1, 850, "=B8*C8"],
      ["Design work", 1, 400, "=B9*C9"],
      ["Formatting", 2, 120, "=B10*C10"],
      ["", "", "", ""],
      ["", "", "Subtotal", "=SUM(D8:D10)"],
      ["", "", "Tax (15%)", "=D12*0.15"],
      ["", "", "Total", "=D12+D13"],
    ],
    {
      "A1": title,
      "A2": bold, "A5": bold,
      "A7": head, "B7": head, "C7": head, "D7": head,
      "C8": money, "D8": money,
      "C9": money, "D9": money,
      "C10": money, "D10": money,
      "C12": bold, "D12": money,
      "C13": bold, "D13": money,
      "C14": total, "D14": total,
    }
  );
  return sheet("Invoice", 30, 7, cells);
};

const calendar = () => {
  const cells = grid(
    [
      ["Date", "Channel", "Title", "Status", "Owner"],
      ["2026-01-06", "Newsletter", "January letter", "Draft", "Me"],
      ["2026-01-13", "Blog", "How I outline a project", "Idea", "Me"],
      ["2026-01-20", "Instagram", "Launch teaser", "Scheduled", "Me"],
      ["2026-01-27", "Newsletter", "Reader Q&A", "Idea", "Me"],
    ],
    {
      "A1": head, "B1": head, "C1": head, "D1": head, "E1": head,
    }
  );
  return sheet("Content calendar", 40, 8, cells);
};

const reading = () => {
  const cells = grid(
    [
      ["Title", "Author", "Started", "Finished", "Rating"],
      ["The Left Hand of Darkness", "Ursula K. Le Guin", "2026-01-02", "2026-01-09", 5],
      ["Piranesi", "Susanna Clarke", "2026-01-11", "2026-01-16", 5],
      ["", "", "", "", ""],
    ],
    {
      "A1": head, "B1": head, "C1": head, "D1": head, "E1": head,
      "E2": { align: "center" }, "E3": { align: "center" },
    }
  );
  return sheet("Reading log", 30, 7, cells);
};

const habits = () => {
  const cells = grid(
    [
      ["Habit", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun", "Done"],
      ["Write 500 words", "✓", "✓", "", "✓", "✓", "", "✓", "=COUNTIF(B2:H2,\"✓\")"],
      ["Walk", "✓", "", "✓", "✓", "", "✓", "✓", "=COUNTIF(B3:H3,\"✓\")"],
      ["Read", "", "✓", "✓", "", "✓", "✓", "", "=COUNTIF(B4:H4,\"✓\")"],
    ],
    {
      "A1": head, "B1": head, "C1": head, "D1": head, "E1": head,
      "F1": head, "G1": head, "H1": head, "I1": head,
      "B2": { align: "center" }, "C2": { align: "center" }, "D2": { align: "center" },
      "E2": { align: "center" }, "F2": { align: "center" }, "G2": { align: "center" }, "H2": { align: "center" },
      "B3": { align: "center" }, "C3": { align: "center" }, "D3": { align: "center" },
      "E3": { align: "center" }, "F3": { align: "center" }, "G3": { align: "center" }, "H3": { align: "center" },
      "B4": { align: "center" }, "C4": { align: "center" }, "D4": { align: "center" },
      "E4": { align: "center" }, "F4": { align: "center" }, "G4": { align: "center" }, "H4": { align: "center" },
    }
  );
  return sheet("Habit tracker", 30, 10, cells);
};

const tasks = () => {
  const cells = grid(
    [
      ["Task", "Owner", "Due", "Status", "Priority"],
      ["Outline chapter 3", "Me", "2026-01-08", "In progress", "High"],
      ["Send to editor", "Me", "2026-01-15", "Not started", "High"],
      ["Design brief", "Designer", "2026-01-20", "Not started", "Medium"],
      ["Proof print copy", "Me", "2026-02-01", "Not started", "Low"],
    ],
    {
      "A1": head, "B1": head, "C1": head, "D1": head, "E1": head,
      "E2": { color: "#b91c1c", b: true },
      "E3": { color: "#b91c1c", b: true },
      "E4": { color: "#a16207", b: true },
      "E5": { color: "#15803d", b: true },
    }
  );
  return sheet("Project tasks", 40, 8, cells);
};

export const SHEET_TEMPLATES = [
  {
    id: "budget",
    name: "Budget tracker",
    emoji: "💰",
    accent: "emerald",
    kind: "Sheet",
    description: "Months, income, expenses and a running saved total.",
    meta: "Formulas included",
    build: budget,
  },
  {
    id: "invoice",
    name: "Invoice",
    emoji: "🧾",
    accent: "sky",
    kind: "Sheet",
    description: "Line items with subtotal, tax and total that add themselves up.",
    meta: "Auto totals",
    build: invoice,
  },
  {
    id: "calendar",
    name: "Content calendar",
    emoji: "🗓️",
    accent: "violet",
    kind: "Sheet",
    description: "Plan posts by date, channel, status and owner.",
    meta: "5 columns",
    build: calendar,
  },
  {
    id: "reading",
    name: "Reading log",
    emoji: "📚",
    accent: "amber",
    kind: "Sheet",
    description: "Track what you read, when you finished it and how it rated.",
    meta: "Simple list",
    build: reading,
  },
  {
    id: "habits",
    name: "Habit tracker",
    emoji: "🌱",
    accent: "rose",
    kind: "Sheet",
    description: "A week of ticks per habit, counted for you.",
    meta: "Count formulas",
    build: habits,
  },
  {
    id: "tasks",
    name: "Project tasks",
    emoji: "✅",
    accent: "indigo",
    kind: "Sheet",
    description: "Tasks with owners, due dates and colour-coded priority.",
    meta: "Colour coded",
    build: tasks,
  },
];

const slide = (title, body, layout, background, color) => ({ title, body, layout, background, color });

export const DECK_TEMPLATES = [
  {
    id: "pitch",
    name: "Project pitch",
    emoji: "🚀",
    accent: "violet",
    kind: "Deck",
    description: "Hook, story, audience and the ask — five slides, ready to talk over.",
    meta: "5 slides",
    build: () => ({
      transition: "fade",
      slides: [
        slide("Project title", "A one-line hook that makes people lean in.\nYour name", "title", "#1a1a1f", "#ffffff"),
        slide("The story", "What happens, in three beats.\nWho it's for.", "bullets", "#f6f4ff", "#1a1a1f"),
        slide("Why now", "The moment this project belongs to.", "quote", "#f6f4ff", "#1a1a1f"),
        slide("The audience", "Who buys it, and where they already are.", "bullets", "#ffffff", "#1a1a1f"),
        slide("The ask", "What you need next: an agent, an editor, a reader.", "title", "#6d4aff", "#ffffff"),
      ],
    }),
  },
  {
    id: "launch",
    name: "Launch plan",
    emoji: "🎉",
    accent: "rose",
    kind: "Deck",
    description: "The weeks around publication, mapped slide by slide.",
    meta: "4 slides",
    build: () => ({
      transition: "slide",
      slides: [
        slide("Launch day", "Everything that happens in the first 24 hours.", "title", "#fdf2f8", "#1a1a1f"),
        slide("Before", "Early reviewers\nNewsletter swaps\nLaunch teaser", "bullets", "#ffffff", "#1a1a1f"),
        slide("During", "Day one posts\nLive reading\nReader Q&A", "bullets", "#ffffff", "#1a1a1f"),
        slide("After", "Reviews\nPaid ads\nSecond wave", "bullets", "#1a1a1f", "#ffffff"),
      ],
    }),
  },
  {
    id: "workshop",
    name: "Writing workshop",
    emoji: "✍️",
    accent: "amber",
    kind: "Deck",
    description: "Teach a craft session with prompts and timings.",
    meta: "4 slides",
    build: () => ({
      transition: "fade",
      slides: [
        slide("Writing workshop", "Craft, practice, feedback.", "title", "#fff7ed", "#1a1a1f"),
        slide("Today", "One idea\nOne exercise\nOne share-back", "bullets", "#ffffff", "#1a1a1f"),
        slide("“Start with the line you'd never say out loud.”", "", "quote", "#fff7ed", "#1a1a1f"),
        slide("Now write", "Ten minutes. No deleting.", "title", "#1a1a1f", "#ffffff"),
      ],
    }),
  },
  {
    id: "report",
    name: "Quarterly report",
    emoji: "📊",
    accent: "sky",
    kind: "Deck",
    description: "Numbers, wins and what happens next.",
    meta: "4 slides",
    build: () => ({
      transition: "zoom",
      slides: [
        slide("Q1 2026", "What we shipped, and what it earned.", "title", "#ecfeff", "#1a1a1f"),
        slide("The numbers", "Revenue up\nCosts flat\nReaders up", "bullets", "#ffffff", "#1a1a1f"),
        slide("What worked", "Two launches, one newsletter, one surprise.", "bullets", "#ffffff", "#1a1a1f"),
        slide("Next quarter", "The three things that matter.", "bullets", "#1a1a1f", "#ffffff"),
      ],
    }),
  },
  {
    id: "portfolio",
    name: "Portfolio",
    emoji: "🎨",
    accent: "slate",
    kind: "Deck",
    description: "Show the work first, talk second.",
    meta: "3 slides",
    build: () => ({
      transition: "fade",
      slides: [
        slide("Your name", "Writer · Designer · Editor", "title", "#1a1a1f", "#ffffff"),
        slide("Selected work", "Project one\nProject two\nProject three", "bullets", "#ffffff", "#1a1a1f"),
        slide("Let's talk", "your@email.com", "title", "#6d4aff", "#ffffff"),
      ],
    }),
  },
];