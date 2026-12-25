// The Composio catalog files its apps under 800+ categories, most of them
// duplicates or one-app tags. These are the ones worth showing, grouped the way
// people look for an app: the business tools they run the company on, the apps
// they work in every day, and the technical ones.
export const CATEGORY_GROUPS = [
  {
    label: "Business",
    description: "The tools a company runs on — customers, money, people and growth.",
    categories: [
      { id: "crm", label: "CRM & Sales", description: "Contacts, pipelines and deals" },
      { id: "accounting", label: "Accounting", description: "Invoices, books and expenses" },
      { id: "payment-processing", label: "Payments", description: "Charges, payouts and billing" },
      { id: "ecommerce", label: "eCommerce", description: "Orders, products and stores" },
      { id: "marketing", label: "Marketing", description: "Campaigns, audiences and content" },
      { id: "customer-support", label: "Customer Support", description: "Tickets, help desks and chat" },
      { id: "human-resources", label: "HR & Recruiting", description: "Hiring, people and payroll" },
      { id: "business-intelligence", label: "Business Intelligence", description: "Dashboards and reporting" },
      { id: "legal-&-public-records", label: "Legal & Records", description: "Contracts and public records" },
    ],
  },
  {
    label: "Work & productivity",
    description: "The apps a team opens every morning.",
    categories: [
      { id: "email", label: "Email", description: "Inboxes, threads and mailboxes" },
      { id: "calendar", label: "Calendar", description: "Events, invites and availability" },
      { id: "scheduling-&-booking", label: "Scheduling", description: "Bookings and appointment links" },
      { id: "productivity", label: "Productivity", description: "Notes, docs and daily work" },
      { id: "project-management", label: "Project Management", description: "Boards, sprints and tasks" },
      { id: "team-collaboration", label: "Team Collaboration", description: "Chat, wikis and shared spaces" },
      { id: "task-management", label: "Task Management", description: "To-dos and checklists" },
      { id: "documents", label: "Documents", description: "Files, contracts and signatures" },
      { id: "file-management-&-storage", label: "File Storage", description: "Drives, uploads and backups" },
      { id: "communication", label: "Communication", description: "Messaging, calls and SMS" },
      { id: "contact-management", label: "Contacts", description: "Address books and directories" },
      { id: "spreadsheets", label: "Spreadsheets", description: "Sheets, rows and formulas" },
    ],
  },
  {
    label: "Build & data",
    description: "For the technical side of the workspace.",
    categories: [
      { id: "developer-tools", label: "Developer Tools", description: "Repos, issues and deployments" },
      { id: "analytics", label: "Analytics", description: "Events, funnels and metrics" },
      { id: "artificial-intelligence", label: "AI", description: "Models, agents and generation" },
      { id: "ai-agents", label: "AI Agents", description: "Agent platforms and automations" },
      { id: "databases", label: "Databases", description: "Tables, rows and queries" },
      { id: "security-&-identity-tools", label: "Security & Identity", description: "Auth, secrets and access" },
      { id: "it-operations", label: "IT Operations", description: "Monitoring and infrastructure" },
      { id: "images-&-design", label: "Design", description: "Images, assets and creative tools" },
      { id: "video-&-audio", label: "Video & Audio", description: "Recordings, calls and media" },
    ],
  },
];

export const ALL_CATEGORIES = CATEGORY_GROUPS.flatMap((group) =>
  group.categories.map((category) => ({ ...category, group: group.label }))
);

// The rows the Integrations home page previews: business first, then the apps
// most people connect on day one.
export const FEATURED_CATEGORY_IDS = ["crm", "email", "project-management", "accounting", "marketing", "developer-tools"];

export const FEATURED_CATEGORIES = FEATURED_CATEGORY_IDS.map(
  (id) => ALL_CATEGORIES.find((category) => category.id === id)
).filter(Boolean);

export function categoryLabel(id) {
  return ALL_CATEGORIES.find((category) => category.id === id)?.label || id;
}

// Composio's own category names are lowercase slugs ("sales-&-crm"); the chips
// show something a person can read.
export function prettyCategoryName(name) {
  const known = categoryLabel(name);
  if (known !== name) return known;
  return String(name)
    .replace(/[-_&/]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (character) => character.toUpperCase());
}
