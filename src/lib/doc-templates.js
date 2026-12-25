// Ready-made documents: real structure and wording to overwrite, inserted at
// the caret as ordinary headings, paragraphs, lists and tables.
const table = (head, rows) =>
  `<table><thead><tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows
    .map((row) => `<tr>${row.map((cell) => `<td>${cell}</td>`).join("")}</tr>`)
    .join("")}</tbody></table><p></p>`;
const list = (items) => `<ul>${items.map((item) => `<li>${item}</li>`).join("")}</ul>`;

export const DOC_TEMPLATES = [
  {
    id: "meeting",
    category: "Work",
    name: "Meeting notes",
    blurb: "Agenda, decisions and action items",
    accent: "#6d4aff",
    html: `<h1>Meeting notes</h1><p><strong>Date:</strong> [Date] &nbsp;·&nbsp; <strong>Attendees:</strong> [Names]</p><h2>Agenda</h2>${list(["Topic one", "Topic two", "Open questions"])}<h2>Discussion</h2><p>Summarise what was said and why it matters.</p><h2>Decisions</h2>${list(["Decision and owner"])}<h2>Action items</h2>${table(["Task", "Owner", "Due"], [["[Task]", "[Name]", "[Date]"], ["[Task]", "[Name]", "[Date]"]])}`,
  },
  {
    id: "proposal",
    category: "Work",
    name: "Project proposal",
    blurb: "Problem, plan, timeline and budget",
    accent: "#2F5FB8",
    html: `<h1>Project proposal</h1><p><em>Prepared for [Client] by [Your name] · [Date]</em></p><h2>Summary</h2><p>One short paragraph: the problem, the solution and the result you will deliver.</p><h2>Goals</h2>${list(["Goal one", "Goal two", "Goal three"])}<h2>Approach</h2><p>Describe how the work will be done, step by step.</p><h2>Timeline</h2>${table(["Phase", "What happens", "When"], [["Discover", "Research and planning", "Week 1"], ["Build", "Design and delivery", "Weeks 2–4"], ["Launch", "Review and hand-over", "Week 5"]])}<h2>Budget</h2>${table(["Item", "Cost"], [["Phase 1", "$0,000"], ["Phase 2", "$0,000"], ["<strong>Total</strong>", "<strong>$0,000</strong>"]])}`,
  },
  {
    id: "letter",
    category: "Letters",
    name: "Business letter",
    blurb: "Formal letter with sender and recipient",
    accent: "#0ea5e9",
    html: `<p><strong>[Your name]</strong><br>[Street address]<br>[City, postcode]<br>[Email · Phone]</p><p>[Date]</p><p>[Recipient name]<br>[Company]<br>[Address]</p><p>Dear [Name],</p><p>Open with the purpose of your letter in one clear sentence.</p><p>Give the details the reader needs: what, when, and what you would like them to do.</p><p>Close politely and say how you can be reached.</p><p>Yours sincerely,</p><p><br><strong>[Your name]</strong></p>`,
  },
  {
    id: "resume",
    category: "Letters",
    name: "Résumé",
    blurb: "One-page CV with experience and skills",
    accent: "#10b981",
    html: `<h1>[Your name]</h1><p>[Job title] · [City] · [Email] · [Phone]</p><h2>Profile</h2><p>Two sentences on who you are, what you do best and what you are looking for.</p><h2>Experience</h2><h3>[Role], [Company]</h3><p><em>[Start] – [End]</em></p>${list(["Achievement with a number in it", "Responsibility you owned", "Result you delivered"])}<h3>[Role], [Company]</h3><p><em>[Start] – [End]</em></p>${list(["Achievement with a number in it", "Responsibility you owned"])}<h2>Education</h2><p><strong>[Degree]</strong>, [School] · [Year]</p><h2>Skills</h2><p>Skill one · Skill two · Skill three · Skill four</p>`,
  },
  {
    id: "report",
    category: "Work",
    name: "Weekly report",
    blurb: "Highlights, metrics and next steps",
    accent: "#f59e0b",
    html: `<h1>Weekly report</h1><p><em>Week of [Date]</em></p><h2>Highlights</h2>${list(["What went well", "What shipped", "What you learned"])}<h2>Key numbers</h2>${table(["Metric", "This week", "Last week", "Change"], [["Revenue", "$0", "$0", "+0%"], ["New users", "0", "0", "+0%"], ["Tasks done", "0", "0", "+0%"]])}<h2>Blockers</h2><p>Anything slowing the team down.</p><h2>Next week</h2>${list(["Priority one", "Priority two", "Priority three"])}`,
  },
  {
    id: "invoice",
    category: "Finance",
    name: "Invoice",
    blurb: "Line items and totals",
    accent: "#ef4444",
    html: `<h1>Invoice</h1><p><strong>Invoice no.</strong> 0001 &nbsp;·&nbsp; <strong>Date</strong> [Date] &nbsp;·&nbsp; <strong>Due</strong> [Date]</p><p><strong>From:</strong> [Your business]<br><strong>Bill to:</strong> [Client name]</p>${table(["Description", "Qty", "Rate", "Amount"], [["[Service or product]", "1", "$0.00", "$0.00"], ["[Service or product]", "1", "$0.00", "$0.00"], ["<strong>Total due</strong>", "", "", "<strong>$0.00</strong>"]])}<p>Payment details: [Bank / link]. Thank you for your business.</p>`,
  },
  {
    id: "brief",
    category: "Work",
    name: "Project brief",
    blurb: "Scope, stakeholders and success measures",
    accent: "#ec4899",
    html: `<h1>Project brief</h1><h2>Background</h2><p>Why this project exists.</p><h2>Objectives</h2>${list(["Objective one", "Objective two"])}<h2>Scope</h2><p><strong>In scope:</strong> [List]<br><strong>Out of scope:</strong> [List]</p><h2>Stakeholders</h2>${table(["Name", "Role", "Involvement"], [["[Name]", "Sponsor", "Approves"], ["[Name]", "Lead", "Delivers"]])}<h2>Success measures</h2>${list(["Measure and target", "Measure and target"])}`,
  },
  {
    id: "newsletter",
    category: "Creative",
    name: "Newsletter",
    blurb: "Headline story and quick links",
    accent: "#a855f7",
    html: `<h1>[Newsletter name]</h1><p><em>Issue 01 · [Month Year]</em></p><h2>The big story</h2><p>Open with the one thing every reader should know this month.</p><blockquote>A pull quote that makes people stop scrolling.</blockquote><h2>Quick hits</h2>${list(["Short update one", "Short update two", "Short update three"])}<h2>Coming up</h2>${table(["Date", "Event"], [["[Date]", "[Event]"], ["[Date]", "[Event]"]])}`,
  },
  {
    id: "study",
    category: "Creative",
    name: "Study notes",
    blurb: "Cornell-style notes with summary",
    accent: "#14b8a6",
    html: `<h1>[Subject] — notes</h1><p><em>[Lecture / chapter] · [Date]</em></p><h2>Key ideas</h2>${list(["Idea one", "Idea two", "Idea three"])}<h2>Details</h2><p>Write the detail, examples and formulas here.</p><h2>Questions to review</h2>${list(["Question one?", "Question two?"])}<h2>Summary</h2><p>Explain it in two sentences, in your own words.</p>`,
  },
  {
    id: "business-plan",
    category: "Work",
    name: "Business plan",
    blurb: "One-page plan investors can scan fast",
    accent: "#0f766e",
    html: `<h1>[Company name] — business plan</h1><p><em>[Tagline that says what you do in one line]</em></p><h2>The problem</h2><p>Who has it, how often, and what it costs them today.</p><h2>Our solution</h2><p>What you offer and why it is better than the alternatives.</p><h2>Market</h2>${table(["Segment", "Size", "Our share"], [["[Segment]", "$0M", "0%"], ["[Segment]", "$0M", "0%"]])}<h2>Business model</h2>${list(["How you make money", "Pricing", "Key costs"])}<h2>Traction &amp; milestones</h2>${list(["[Milestone] — [Date]", "[Milestone] — [Date]"])}<h2>The ask</h2><p>What you need, and what it unlocks.</p>`,
  },
  {
    id: "case-study",
    category: "Creative",
    name: "Case study",
    blurb: "Challenge, approach and measurable results",
    accent: "#4f46e5",
    html: `<h1>[Client]: [the headline result]</h1><p><em>Industry · Team size · Timeline</em></p><h2>The challenge</h2><p>What was getting in the way, in the client's own words if possible.</p><blockquote>“A quote from the client that sums up the before and after.”</blockquote><h2>What we did</h2>${list(["Step one", "Step two", "Step three"])}<h2>The results</h2>${table(["Metric", "Before", "After"], [["[Metric]", "0", "0"], ["[Metric]", "0", "0"]])}`,
  },
  {
    id: "press",
    category: "Letters",
    name: "Press release",
    blurb: "Announcement in classic newsroom format",
    accent: "#be123c",
    html: `<p><strong>FOR IMMEDIATE RELEASE</strong></p><h1>[Headline that states the news]</h1><p><em>[City, Date] —</em> Open with who, what, when and why it matters, in one strong paragraph.</p><p>Add context, a supporting statistic and what happens next.</p><blockquote>“A quote from a founder or spokesperson that adds a point of view.” — [Name, Title]</blockquote><h2>About [Company]</h2><p>Two sentences about the company.</p><p><strong>Media contact:</strong> [Name] · [Email] · [Phone]</p>`,
  },
];

export const DOC_TEMPLATE_CATEGORIES = ["All", ...new Set(DOC_TEMPLATES.map((t) => t.category))];
