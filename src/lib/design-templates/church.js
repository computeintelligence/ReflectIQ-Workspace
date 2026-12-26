// Church templates: services, sermon series, seasons (Easter, Christmas, Palm
// Sunday), ministries and screens. Inspired by the styles churches use most —
// white-and-gold minimal, bold typographic flyers, neon worship nights and
// calm scripture cards. Drawn from shapes and type only, like the other sets.

import { dot, grad, rect, shape, still, text, video } from "@/lib/design-templates/helpers";

const L = { align: "left" };
const white = "#ffffff";
const gold = "#c9a227";

// A Latin cross centred on `cx`, `h` tall. `aspect` is the canvas width over
// its height, so the arms keep their proportions on any size.
const cross = (cx, y, h, color, aspect = 1, t = 0.022, extra = {}) => {
  const bw = (0.62 * h) / aspect;
  return [rect(cx - t / 2, y, t, h, color, extra), rect(cx - bw / 2, y + h * 0.26, bw, t * aspect, color, extra)];
};

const church = (template) => still({ category: "Church", ...template });

export const CHURCH_STILLS = [
  church({
    id: "ch-sunday-gold",
    name: "Sunday Service — Gold",
    desc: "White-and-gold minimal post inviting people to Sunday service.",
    size: "ig-post",
    bg: "#fbf7ef",
    layers: () => [
      dot(0.2, 0.08, 0.6, "rgba(0,0,0,0)", { stroke: gold, strokeW: 0.004 }),
      ...cross(0.5, 0.16, 0.16, gold, 1, 0.014),
      text("Sunday\nService", 0.1, 0.38, 0.8, 0.26, 0.11, { font: "playfair", weight: 700, color: "#2b2118", leading: 1.05 }),
      rect(0.42, 0.67, 0.16, 0.004, gold),
      text("JOIN US THIS SUNDAY · 9:00 AM", 0.1, 0.71, 0.8, 0.05, 0.028, { color: "#6b5a3e", weight: 600 }),
      text("Grace Community Church · 12 Hope Avenue", 0.1, 0.85, 0.8, 0.05, 0.024, { color: "#8a7a5c", weight: 400 }),
    ],
  }),
  church({
    id: "ch-service-bold",
    name: "Bold Service Flyer",
    desc: "Black-and-yellow typographic flyer for a church service.",
    size: "a4",
    bg: "#0d0d0f",
    layers: () => [
      text("SUNDAY", 0.04, 0.08, 0.92, 0.2, 0.17, { font: "anton", weight: 400, color: "#ffd60a", leading: 1 }),
      text("SERVICE", 0.04, 0.27, 0.92, 0.2, 0.17, { font: "anton", weight: 400, color: white, leading: 1 }),
      rect(0.08, 0.5, 0.84, 0.004, "#ffd60a"),
      text("Come as you are. Leave renewed.", 0.08, 0.53, 0.84, 0.05, 0.028, { color: white, weight: 400 }),
      ...["8:00 AM · First Service", "10:30 AM · Second Service", "6:00 PM · Evening Worship"].map((item, i) =>
        text(item, 0.08, 0.63 + i * 0.07, 0.84, 0.05, 0.03, { color: i === 1 ? "#ffd60a" : white, weight: 700 })
      ),
      rect(0.2, 0.88, 0.6, 0.06, "#ffd60a", { radius: 0.5 }),
      text("CITY LIGHT CHURCH", 0.2, 0.893, 0.6, 0.04, 0.022, { color: "#0d0d0f", weight: 800 }),
    ],
  }),
  church({
    id: "ch-sermon-series",
    name: "Sermon Series (3 pages)",
    desc: "Title, scripture and three points for a sermon series on screen.",
    size: "slide",
    bg: "#16324f",
    pages: [
      {
        layers: () => [
          grad(0, 0, 1, 1, ["#16324f", "#2a6f97"], 135),
          dot(0.62, -0.25, 0.55, "rgba(255,255,255,0.06)"),
          text("SERMON SERIES", 0.08, 0.26, 0.6, 0.06, 0.03, { ...L, color: "#a9d6e5", weight: 800 }),
          text("Rooted", 0.08, 0.34, 0.7, 0.24, 0.2, { ...L, font: "playfair", weight: 700, color: white }),
          text("Growing deep in faith, hope and love", 0.08, 0.62, 0.6, 0.08, 0.042, { ...L, color: "#e0f2f7", weight: 400 }),
        ],
      },
      {
        layers: () => [
          grad(0, 0, 1, 1, ["#0f2236", "#16324f"], 160),
          text("“", 0.08, 0.1, 0.2, 0.25, 0.3, { ...L, font: "playfair", color: "#a9d6e5" }),
          text(
            "Blessed is the one who trusts in the Lord… They will be like a tree planted by the water that sends out its roots by the stream.",
            0.12,
            0.3,
            0.76,
            0.34,
            0.058,
            { font: "lora", weight: 400, color: white, leading: 1.35 }
          ),
          text("JEREMIAH 17:7–8", 0.12, 0.74, 0.76, 0.06, 0.034, { color: "#a9d6e5", weight: 800 }),
        ],
      },
      {
        layers: () => [
          text("Three marks of deep roots", 0.08, 0.12, 0.84, 0.12, 0.075, { ...L, font: "playfair", weight: 700, color: white }),
          ...["Daily prayer", "The Word", "Community"].flatMap((item, i) => [
            rect(0.08 + i * 0.29, 0.38, 0.26, 0.42, "rgba(255,255,255,0.08)", { radius: 0.08 }),
            text(`0${i + 1}`, 0.1 + i * 0.29, 0.44, 0.22, 0.12, 0.08, { ...L, color: "#a9d6e5", weight: 800 }),
            text(item, 0.1 + i * 0.29, 0.62, 0.22, 0.1, 0.042, { ...L, color: white }),
          ]),
        ],
      },
    ],
  }),
  church({
    id: "ch-easter-flyer",
    name: "Easter Sunday Flyer",
    desc: "White-and-purple Easter flyer with a sunrise behind the cross.",
    size: "a4",
    bg: "#f8f5ff",
    layers: () => [
      dot(0.15, 0.1, 0.7, "#e9ddff"),
      dot(0.27, 0.18, 0.46, "#d4bbff"),
      ...cross(0.5, 0.15, 0.24, "#4c1d95", 0.707, 0.022),
      text("He is Risen", 0.06, 0.46, 0.88, 0.12, 0.085, { font: "playfair", weight: 700, color: "#2e1065" }),
      text("EASTER SUNDAY CELEBRATION", 0.06, 0.59, 0.88, 0.04, 0.024, { color: "#6d28d9", weight: 800 }),
      rect(0.15, 0.67, 0.7, 0.15, white, { radius: 0.12 }),
      text("Sunday 5 April\nSunrise service 6:30 AM · Main service 10 AM", 0.17, 0.69, 0.66, 0.11, 0.024, { color: "#3b0764", leading: 1.6 }),
      text("Matthew 28:6", 0.06, 0.88, 0.88, 0.04, 0.022, { font: "lora", color: "#6d28d9", weight: 400 }),
    ],
  }),
  church({
    id: "ch-good-friday",
    name: "Good Friday",
    desc: "A quiet, dark post for Good Friday reflection.",
    size: "ig-post",
    bg: "#111114",
    layers: () => [
      grad(0, 0.55, 1, 0.45, ["rgba(127,29,29,0)", "rgba(127,29,29,0.55)"], 180),
      ...cross(0.5, 0.12, 0.38, "#e7e5e4", 1, 0.02),
      text("It is finished", 0.1, 0.56, 0.8, 0.12, 0.09, { font: "playfair", weight: 400, color: white }),
      text("JOHN 19:30", 0.1, 0.69, 0.8, 0.05, 0.026, { color: "#d6d3d1", weight: 800 }),
      text("Good Friday service · 7 PM", 0.1, 0.84, 0.8, 0.05, 0.03, { color: "#fca5a5", weight: 600 }),
    ],
  }),
  church({
    id: "ch-palm-sunday",
    name: "Palm Sunday",
    desc: "Fresh green Palm Sunday post with palm-leaf shapes.",
    size: "ig-post",
    bg: "#f1f7ee",
    layers: () => [
      ...[0, 1, 2, 3, 4].map((i) => shape("diamond", -0.06 + i * 0.05, 0.05 + i * 0.08, 0.2, 0.1, i % 2 ? "#4d7c0f" : "#65a30d", { rot: 35 })),
      ...[0, 1, 2, 3, 4].map((i) => shape("diamond", 0.86 - i * 0.05, 0.55 + i * 0.08, 0.2, 0.1, i % 2 ? "#4d7c0f" : "#65a30d", { rot: -35 })),
      text("Hosanna!", 0.1, 0.32, 0.8, 0.14, 0.12, { font: "dancing", weight: 700, color: "#365314" }),
      text("PALM SUNDAY", 0.1, 0.48, 0.8, 0.07, 0.05, { font: "montserrat", weight: 800, color: "#3f6212" }),
      text("Blessed is he who comes in the name of the Lord", 0.15, 0.58, 0.7, 0.1, 0.03, { font: "lora", weight: 400, color: "#365314", leading: 1.4 }),
    ],
  }),
  church({
    id: "ch-christmas-carols",
    name: "Christmas Carol Service",
    desc: "Deep green and gold poster for a carols by candlelight evening.",
    size: "poster",
    bg: "#0b3d2e",
    layers: () => [
      shape("star", 0.38, 0.06, 0.24, 0.18, gold),
      ...[0.15, 0.3, 0.7, 0.85].map((x, i) => dot(x - 0.015, 0.3 + (i % 2) * 0.05, 0.03, "#f5e6a8")),
      text("Carols by\nCandlelight", 0.06, 0.3, 0.88, 0.26, 0.095, { font: "playfair", weight: 700, color: "#fdf6e3", leading: 1.1 }),
      text("A CHRISTMAS CAROL SERVICE", 0.06, 0.58, 0.88, 0.04, 0.024, { color: gold, weight: 800 }),
      rect(0.3, 0.66, 0.4, 0.003, gold),
      text("Sunday 20 December · 6 PM\nSt. Mark's Chapel", 0.06, 0.7, 0.88, 0.1, 0.03, { color: "#fdf6e3", weight: 400, leading: 1.5 }),
      text("Mince pies & hot chocolate after the service", 0.06, 0.88, 0.88, 0.04, 0.022, { font: "lora", color: "#e9d8a6", weight: 400 }),
    ],
  }),
  church({
    id: "ch-worship-night",
    name: "Worship Night Story",
    desc: "Dark story with glowing rings for a night of worship.",
    size: "ig-story",
    bg: "#07071a",
    layers: () => [
      dot(-0.3, 0.02, 1, "rgba(0,0,0,0)", { stroke: "#7c3aed", strokeW: 0.005 }),
      dot(0.3, 0.6, 1, "rgba(0,0,0,0)", { stroke: "#06b6d4", strokeW: 0.005 }),
      dot(0.2, 0.3, 0.6, "rgba(124,58,237,0.25)"),
      text("WORSHIP\nNIGHT", 0.05, 0.34, 0.9, 0.18, 0.08, { font: "anton", weight: 400, color: white, leading: 1.05 }),
      text("An evening of praise & prayer", 0.1, 0.54, 0.8, 0.04, 0.022, { color: "#c4b5fd", weight: 400 }),
      rect(0.18, 0.66, 0.64, 0.07, white, { radius: 0.5 }),
      text("FRIDAY · 7 PM", 0.18, 0.678, 0.64, 0.04, 0.022, { color: "#07071a", weight: 800 }),
      text("Main sanctuary · Everyone welcome", 0.1, 0.8, 0.8, 0.04, 0.018, { color: "#67e8f9" }),
    ],
  }),
  church({
    id: "ch-youth-night",
    name: "Youth Night",
    desc: "Loud, colourful post for a church youth night.",
    size: "ig-post",
    bg: "#1e1b4b",
    layers: () => [
      shape("burst", 0.6, -0.08, 0.5, 0.5, "#f43f5e", { sq: true }),
      shape("burst", -0.12, 0.66, 0.42, 0.42, "#22d3ee", { sq: true }),
      text("YOUTH\nNIGHT", 0.08, 0.24, 0.84, 0.36, 0.16, { ...L, font: "anton", weight: 400, color: "#facc15", leading: 1 }),
      text("Games · Worship · Real talk · Pizza", 0.08, 0.62, 0.84, 0.05, 0.032, { ...L, color: white }),
      rect(0.5, 0.78, 0.42, 0.09, white, { radius: 0.5 }),
      text("FRI 6:30 PM", 0.5, 0.8, 0.42, 0.05, 0.034, { color: "#1e1b4b", weight: 800 }),
    ],
  }),
  church({
    id: "ch-verse-day",
    name: "Verse of the Day",
    desc: "Calm scripture card for daily encouragement posts.",
    size: "ig-post",
    bg: "#f3ede3",
    layers: () => [
      rect(0.07, 0.07, 0.86, 0.86, "rgba(0,0,0,0)", { stroke: "#b08d57", strokeW: 0.003 }),
      text("VERSE OF THE DAY", 0.1, 0.14, 0.8, 0.05, 0.026, { color: "#8b6b3d", weight: 800 }),
      text("The Lord is my shepherd; I shall not want. He makes me lie down in green pastures.", 0.14, 0.3, 0.72, 0.34, 0.054, { font: "lora", weight: 400, color: "#2f2a24", leading: 1.4 }),
      rect(0.44, 0.72, 0.12, 0.004, "#b08d57"),
      text("PSALM 23:1–2", 0.1, 0.76, 0.8, 0.05, 0.028, { color: "#8b6b3d", weight: 700 }),
    ],
  }),
  church({
    id: "ch-prayer-meeting",
    name: "Prayer Meeting",
    desc: "Navy portrait post announcing a weekly prayer meeting.",
    size: "ig-portrait",
    bg: "#0f1e3d",
    layers: () => [
      grad(0, 0, 1, 0.5, ["#1d3a73", "rgba(15,30,61,0)"], 180),
      dot(0.35, 0.1, 0.3, "#f6c453"),
      text("Pray without\nceasing", 0.08, 0.38, 0.84, 0.2, 0.075, { font: "playfair", weight: 700, color: white, leading: 1.1 }),
      text("1 THESSALONIANS 5:17", 0.08, 0.59, 0.84, 0.04, 0.022, { color: "#f6c453", weight: 800 }),
      rect(0.12, 0.69, 0.76, 0.17, "rgba(255,255,255,0.08)", { radius: 0.1 }),
      text("PRAYER MEETING\nEvery Tuesday · 6:30 PM", 0.12, 0.71, 0.76, 0.13, 0.032, { color: white, leading: 1.5 }),
    ],
  }),
  church({
    id: "ch-yt-sunday-live",
    name: "Sunday Live Thumbnail",
    desc: "Neon-blue YouTube thumbnail for a livestreamed service.",
    size: "yt-thumb",
    bg: "#050510",
    layers: () => [
      grad(0.5, 0, 0.5, 1, ["#1e40af", "#050510"], 90),
      dot(0.62, 0.05, 0.42, "rgba(0,0,0,0)", { stroke: "#38bdf8", strokeW: 0.008 }),
      ...cross(0.83, 0.22, 0.56, "#38bdf8", 1.778, 0.012),
      rect(0.06, 0.12, 0.14, 0.1, "#ef4444", { radius: 0.3 }),
      text("● LIVE", 0.06, 0.135, 0.14, 0.07, 0.05, { color: white, weight: 800 }),
      text("SUNDAY\nSERVICE", 0.06, 0.3, 0.56, 0.44, 0.19, { ...L, font: "anton", weight: 400, color: white, leading: 1 }),
      text("Faith over fear · Pastor James", 0.06, 0.78, 0.56, 0.08, 0.055, { ...L, color: "#7dd3fc" }),
    ],
  }),
  church({
    id: "ch-baptism",
    name: "Baptism Sunday",
    desc: "Fresh water-blue post celebrating baptisms.",
    size: "ig-post",
    bg: "#e0f2fe",
    layers: () => [
      dot(-0.2, 0.68, 0.7, "#7dd3fc"),
      dot(0.35, 0.74, 0.8, "#38bdf8"),
      dot(0.75, 0.66, 0.6, "#0ea5e9"),
      text("Baptism\nSunday", 0.1, 0.12, 0.8, 0.3, 0.12, { font: "playfair", weight: 700, color: "#0c4a6e", leading: 1.05 }),
      text("New life. New beginning.", 0.1, 0.45, 0.8, 0.05, 0.034, { color: "#075985", weight: 600 }),
      text("Sunday 14 June · 11 AM", 0.1, 0.53, 0.8, 0.05, 0.03, { color: "#0369a1", weight: 400 }),
      text("ROMANS 6:4", 0.1, 0.86, 0.8, 0.05, 0.026, { color: white, weight: 800 }),
    ],
  }),
  church({
    id: "ch-womens-conference",
    name: "Women's Conference",
    desc: "Blush and burgundy poster for a women's conference.",
    size: "poster",
    bg: "#fbe9e7",
    layers: () => [
      rect(0, 0, 1, 0.5, "#7f1d3a"),
      dot(0.55, 0.22, 0.6, "#f9c5c0"),
      text("Rise &\nShine", 0.07, 0.1, 0.6, 0.3, 0.1, { ...L, font: "playfair", weight: 700, color: white, leading: 1.05 }),
      text("WOMEN'S CONFERENCE 2026", 0.07, 0.56, 0.86, 0.05, 0.03, { ...L, color: "#7f1d3a", weight: 800 }),
      text("Arise, shine, for your light has come. — Isaiah 60:1", 0.07, 0.63, 0.86, 0.06, 0.024, { ...L, font: "lora", color: "#9f1239", weight: 400 }),
      text("12–14 August\nGrace Hall · Register at the welcome desk", 0.07, 0.74, 0.86, 0.1, 0.026, { ...L, color: "#4c0519", leading: 1.5 }),
    ],
  }),
  church({
    id: "ch-mens-breakfast",
    name: "Men's Breakfast",
    desc: "Warm, rugged post for a men's fellowship breakfast.",
    size: "ig-post",
    bg: "#2b1d14",
    layers: () => [
      dot(0.6, 0.06, 0.32, "#d97706"),
      text("MEN'S\nBREAKFAST", 0.08, 0.3, 0.84, 0.3, 0.12, { ...L, font: "oswald", weight: 700, color: "#fef3c7", leading: 1.05 }),
      rect(0.08, 0.63, 0.2, 0.008, "#d97706"),
      text("Iron sharpens iron — Proverbs 27:17", 0.08, 0.67, 0.84, 0.05, 0.03, { ...L, font: "lora", color: "#fcd34d", weight: 400 }),
      text("Saturday · 8 AM · Fellowship Hall", 0.08, 0.82, 0.84, 0.05, 0.032, { ...L, color: white, weight: 600 }),
    ],
  }),
  church({
    id: "ch-welcome-slide",
    name: "Welcome Home Slide",
    desc: "A warm welcome screen to show before service starts.",
    size: "slide",
    bg: "#fdf8f0",
    layers: () => [
      rect(0, 0, 0.42, 1, "#c2410c"),
      ...cross(0.21, 0.28, 0.44, "#fde68a", 1.778, 0.012),
      text("Welcome\nhome.", 0.5, 0.28, 0.45, 0.34, 0.13, { ...L, font: "playfair", weight: 700, color: "#431407", leading: 1.05 }),
      text("We're so glad you're here. Service starts in a few minutes.", 0.5, 0.66, 0.42, 0.12, 0.038, { ...L, color: "#7c2d12", weight: 400, leading: 1.4 }),
    ],
  }),
  church({
    id: "ch-announcements",
    name: "Church Announcements (2 pages)",
    desc: "Two screens for this week's notices and upcoming dates.",
    size: "slide",
    bg: "#0f172a",
    pages: [
      {
        layers: () => [
          rect(0.08, 0.14, 0.06, 0.012, "#fbbf24"),
          text("This week", 0.08, 0.18, 0.84, 0.14, 0.085, { ...L, color: white, weight: 800 }),
          ...["Bible study · Wed 7 PM", "Choir practice · Thu 6 PM", "Youth night · Fri 6:30 PM"].flatMap((item, i) => [
            rect(0.08, 0.42 + i * 0.16, 0.84, 0.12, "#1e293b", { radius: 0.2 }),
            text(item, 0.11, 0.45 + i * 0.16, 0.78, 0.07, 0.042, { ...L, color: white }),
          ]),
        ],
      },
      {
        layers: () => [
          grad(0, 0, 1, 1, ["#1e3a8a", "#0f172a"], 140),
          text("Save the date", 0.08, 0.18, 0.84, 0.12, 0.085, { ...L, color: white, weight: 800 }),
          text("CHURCH PICNIC", 0.08, 0.42, 0.84, 0.14, 0.12, { ...L, font: "anton", weight: 400, color: "#fbbf24" }),
          text("Sunday 26 July after service · Riverside Park", 0.08, 0.62, 0.84, 0.08, 0.045, { ...L, color: "#cbd5e1", weight: 400 }),
        ],
      },
    ],
  }),
  church({
    id: "ch-weekly-services",
    name: "Weekly Services Story",
    desc: "Purple story listing every service of the week.",
    size: "ig-story",
    bg: "#2e1065",
    layers: () => [
      grad(0, 0, 1, 1, ["#4c1d95", "#2e1065"], 180),
      ...cross(0.5, 0.07, 0.09, "#e9d5ff", 0.5625, 0.016),
      text("Our weekly\nservices", 0.08, 0.19, 0.84, 0.13, 0.055, { font: "playfair", weight: 700, color: white, leading: 1.1 }),
      ...[
        ["SUNDAY", "Worship · 9 AM & 11 AM"],
        ["WEDNESDAY", "Bible study · 7 PM"],
        ["FRIDAY", "Prayer & praise · 7 PM"],
      ].flatMap(([day, what], i) => [
        rect(0.1, 0.38 + i * 0.15, 0.8, 0.12, "rgba(255,255,255,0.1)", { radius: 0.2 }),
        text(day, 0.14, 0.395 + i * 0.15, 0.72, 0.04, 0.022, { ...L, color: "#d8b4fe", weight: 800 }),
        text(what, 0.14, 0.44 + i * 0.15, 0.72, 0.04, 0.024, { ...L, color: white }),
      ]),
      text("Everyone is welcome", 0.1, 0.88, 0.8, 0.04, 0.02, { color: "#e9d5ff", weight: 400 }),
    ],
  }),
  church({
    id: "ch-harvest-thanksgiving",
    name: "Harvest Thanksgiving",
    desc: "Amber poster for a harvest or thanksgiving service.",
    size: "poster",
    bg: "#fff7e6",
    layers: () => [
      ...["#b45309", "#d97706", "#f59e0b", "#a16207"].map((c, i) => shape("diamond", 0.1 + i * 0.2, 0.06, 0.12, 0.09, c, { rot: 45 })),
      text("Give thanks", 0.06, 0.22, 0.88, 0.14, 0.11, { font: "dancing", weight: 700, color: "#78350f" }),
      text("HARVEST THANKSGIVING SERVICE", 0.06, 0.38, 0.88, 0.05, 0.028, { color: "#b45309", weight: 800 }),
      text("Give thanks to the Lord, for he is good; his love endures forever.", 0.12, 0.47, 0.76, 0.12, 0.028, { font: "lora", color: "#78350f", weight: 400, leading: 1.5 }),
      rect(0.12, 0.66, 0.76, 0.18, "#78350f", { radius: 0.08 }),
      text("Sunday 4 October · 10 AM\nBring a gift for the food bank", 0.12, 0.69, 0.76, 0.12, 0.03, { color: "#fef3c7", leading: 1.6 }),
    ],
  }),
  church({
    id: "ch-gospel-concert",
    name: "Gospel Concert",
    desc: "Black-and-gold A4 flyer for a gospel music night.",
    size: "a4",
    bg: "#0b0b0b",
    layers: () => [
      ...[0.12, 0.3, 0.7, 0.86, 0.5].map((x, i) => shape("star", x - 0.03, 0.06 + (i % 3) * 0.05, 0.06, 0.04, gold)),
      text("GOSPEL", 0.05, 0.2, 0.9, 0.16, 0.13, { font: "anton", weight: 400, color: gold, leading: 1 }),
      text("Concert", 0.05, 0.35, 0.9, 0.12, 0.09, { font: "dancing", weight: 700, color: white }),
      text("A night of praise with the Grace Mass Choir", 0.08, 0.5, 0.84, 0.05, 0.026, { color: "#e5e5e5", weight: 400 }),
      rect(0.1, 0.6, 0.8, 0.004, gold),
      text("SAT 22 AUGUST · 6 PM", 0.08, 0.63, 0.84, 0.05, 0.034, { color: white, weight: 800 }),
      text("City Hall Auditorium · Free entry", 0.08, 0.7, 0.84, 0.04, 0.026, { color: gold, weight: 600 }),
    ],
  }),
  church({
    id: "ch-revival",
    name: "Revival Crusade",
    desc: "Fiery poster for a revival or crusade outreach.",
    size: "poster",
    bg: "#1c0a00",
    layers: () => [
      grad(0, 0.35, 1, 0.65, ["rgba(234,88,12,0)", "#ea580c"], 180),
      ...[0.15, 0.4, 0.62, 0.82].map((x, i) => shape("triangle", x - 0.08, 0.66 - (i % 2) * 0.06, 0.16, 0.3, i % 2 ? "#f59e0b" : "#dc2626")),
      text("REVIVAL", 0.05, 0.12, 0.9, 0.16, 0.13, { font: "anton", weight: 400, color: "#fde68a", leading: 1 }),
      text("CRUSADE 2026", 0.05, 0.28, 0.9, 0.06, 0.045, { font: "montserrat", weight: 800, color: white }),
      text("Three nights of healing, power & salvation", 0.08, 0.36, 0.84, 0.05, 0.026, { color: "#fed7aa", weight: 400 }),
      text("18–20 SEPT · 6 PM DAILY\nVictory Stadium", 0.08, 0.86, 0.84, 0.09, 0.03, { color: white, weight: 800, leading: 1.4 }),
    ],
  }),
  church({
    id: "ch-giving",
    name: "Tithes & Offering",
    desc: "Clean green post sharing how to give online.",
    size: "ig-post",
    bg: "#ecfdf5",
    layers: () => [
      shape("heart", 0.41, 0.08, 0.18, 0.18, "#059669", { sq: true }),
      text("Give generously", 0.1, 0.3, 0.8, 0.12, 0.085, { font: "playfair", weight: 700, color: "#064e3b" }),
      text("Each of you should give what you have decided in your heart. — 2 Corinthians 9:7", 0.14, 0.44, 0.72, 0.1, 0.026, { font: "lora", color: "#065f46", weight: 400, leading: 1.5 }),
      rect(0.14, 0.6, 0.72, 0.24, white, { radius: 0.1 }),
      text("Bank: Hope Bank\nAccount: 0123 456 789\nGrace Community Church", 0.14, 0.63, 0.72, 0.18, 0.03, { color: "#064e3b", leading: 1.55 }),
    ],
  }),
  church({
    id: "ch-fb-cover",
    name: "Church Facebook Cover",
    desc: "A welcoming page cover with service times.",
    size: "fb-cover",
    bg: "#f8fafc",
    layers: () => [
      grad(0.55, 0, 0.45, 1, ["#1e3a8a", "#3b82f6"], 120),
      ...cross(0.78, 0.18, 0.64, white, 2.63, 0.008),
      text("Grace Community Church", 0.05, 0.24, 0.5, 0.18, 0.12, { ...L, font: "playfair", weight: 700, color: "#0f172a" }),
      text("A place to belong, believe and become.", 0.05, 0.46, 0.5, 0.1, 0.065, { ...L, color: "#334155", weight: 400 }),
      text("SUNDAYS · 9 AM & 11 AM", 0.05, 0.66, 0.5, 0.1, 0.06, { ...L, color: "#1d4ed8", weight: 800 }),
    ],
  }),
  church({
    id: "ch-order-of-service",
    name: "Order of Service (2 pages)",
    desc: "A folded programme: cover and the order of worship.",
    size: "invite",
    bg: "#fffdf8",
    pages: [
      {
        layers: () => [
          rect(0.06, 0.05, 0.88, 0.9, "rgba(0,0,0,0)", { stroke: gold, strokeW: 0.003 }),
          ...cross(0.5, 0.16, 0.18, gold, 0.714, 0.016),
          text("Sunday\nWorship", 0.1, 0.42, 0.8, 0.2, 0.08, { font: "playfair", weight: 700, color: "#2b2118", leading: 1.1 }),
          text("ORDER OF SERVICE", 0.1, 0.64, 0.8, 0.04, 0.024, { color: "#8a6d1d", weight: 800 }),
          text("Grace Community Church", 0.1, 0.84, 0.8, 0.04, 0.022, { font: "lora", color: "#6b5a3e", weight: 400 }),
        ],
      },
      {
        layers: () => [
          text("Order of Worship", 0.1, 0.07, 0.8, 0.07, 0.045, { font: "playfair", weight: 700, color: "#2b2118" }),
          rect(0.42, 0.15, 0.16, 0.003, gold),
          ...["Call to worship", "Opening hymn", "Prayer & confession", "Scripture reading", "Sermon", "Offering", "Closing hymn", "Benediction"].map((item, i) =>
            text(item, 0.14, 0.2 + i * 0.085, 0.72, 0.05, 0.028, { ...L, color: "#3f3426", weight: i === 4 ? 700 : 400 })
          ),
        ],
      },
    ],
  }),
  church({
    id: "ch-join-choir",
    name: "Join the Choir",
    desc: "Bright post inviting new voices to the church choir.",
    size: "ig-post",
    bg: "#fef3c7",
    layers: () => [
      dot(0.62, 0.08, 0.3, "#f59e0b"),
      dot(0.08, 0.66, 0.22, "#fb7185"),
      text("♪ ♫", 0.08, 0.12, 0.4, 0.12, 0.1, { ...L, color: "#b45309" }),
      text("Join the\nchoir", 0.08, 0.3, 0.84, 0.3, 0.13, { ...L, font: "playfair", weight: 700, color: "#451a03", leading: 1.05 }),
      text("Sing to the Lord a new song. All voices welcome!", 0.08, 0.62, 0.84, 0.06, 0.032, { ...L, color: "#78350f", weight: 400 }),
      text("Rehearsals · Thursdays 6 PM", 0.4, 0.82, 0.52, 0.05, 0.03, { align: "right", color: "#451a03", weight: 800 }),
    ],
  }),
  church({
    id: "ch-bible-study",
    name: "Bible Study",
    desc: "Clean portrait post for a midweek Bible study.",
    size: "ig-portrait",
    bg: "#ffffff",
    layers: () => [
      rect(0, 0, 1, 0.46, "#134e4a"),
      rect(0.36, 0.14, 0.14, 0.2, "#f0fdfa", { radius: 0.06 }),
      rect(0.5, 0.14, 0.14, 0.2, "#ccfbf1", { radius: 0.06 }),
      text("Midweek\nBible Study", 0.08, 0.52, 0.84, 0.18, 0.07, { font: "playfair", weight: 700, color: "#134e4a", leading: 1.1 }),
      text("Studying the book of John together", 0.08, 0.72, 0.84, 0.04, 0.026, { color: "#0f766e", weight: 400 }),
      text("WEDNESDAYS · 7 PM · ROOM 3", 0.08, 0.84, 0.84, 0.04, 0.026, { color: "#134e4a", weight: 800 }),
    ],
  }),
  church({
    id: "ch-kids-church",
    name: "Kids Church",
    desc: "Playful poster for kids church or vacation Bible school.",
    size: "poster",
    bg: "#e0f2fe",
    layers: () => [
      dot(-0.1, -0.06, 0.4, "#fde047"),
      shape("star", 0.74, 0.08, 0.16, 0.12, "#f97316"),
      shape("heart", 0.08, 0.74, 0.14, 0.1, "#ec4899"),
      shape("hexagon", 0.78, 0.76, 0.14, 0.1, "#22c55e"),
      text("KIDS\nCHURCH", 0.08, 0.2, 0.84, 0.3, 0.12, { font: "anton", weight: 400, color: "#1d4ed8", leading: 1.05 }),
      text("Songs, stories, crafts and lots of fun!", 0.1, 0.52, 0.8, 0.05, 0.03, { color: "#1e3a8a" }),
      rect(0.2, 0.62, 0.6, 0.08, "#f97316", { radius: 0.5 }),
      text("SUNDAYS · 10 AM", 0.2, 0.638, 0.6, 0.05, 0.03, { color: white, weight: 800 }),
      text("Ages 4–11", 0.1, 0.74, 0.8, 0.04, 0.026, { color: "#1e3a8a", weight: 600 }),
    ],
  }),
  church({
    id: "ch-pastor-appreciation",
    name: "Pastor Appreciation",
    desc: "An elegant card to thank and honour your pastor.",
    size: "invite",
    bg: "#1f2937",
    layers: () => [
      rect(0.06, 0.04, 0.88, 0.92, "rgba(0,0,0,0)", { stroke: gold, strokeW: 0.003 }),
      text("With gratitude", 0.1, 0.2, 0.8, 0.08, 0.05, { font: "dancing", weight: 700, color: gold }),
      text("Pastor\nAppreciation\nSunday", 0.1, 0.32, 0.8, 0.3, 0.075, { font: "playfair", weight: 700, color: white, leading: 1.15 }),
      rect(0.42, 0.65, 0.16, 0.003, gold),
      text("Honouring Pastor & Mrs. Adeyemi\nfor 20 years of faithful service", 0.1, 0.69, 0.8, 0.08, 0.024, { color: "#e5e7eb", weight: 400, leading: 1.5 }),
      text("Sunday 18 October · 10 AM", 0.1, 0.84, 0.8, 0.04, 0.026, { color: gold, weight: 700 }),
    ],
  }),
];

const say = (content, y, h, size, style = {}, extra = {}) => text(content, 0.07, y, 0.86, h, size, { color: white, ...style }, extra);
const later = { at: 0.4 };

// Listed under Church as well as Video (the Video filter matches every timed template).
export const CHURCH_VIDEOS = [
  video({
    id: "chv-sunday-reel",
    name: "Sunday Service Reel",
    desc: "Vertical invite: hook, service times, location.",
    ratio: "9:16",
    scenes: [
      { dur: 3, bg: ["#0b1d3a", "#1e3a8a"], layers: () => [...cross(0.5, 0.14, 0.14, "#fde68a", 0.5625, 0.016), say("THIS\nSUNDAY", 0.34, 0.2, 0.08, { font: "anton", weight: 400, anim: "rise", leading: 1.05 })] },
      { dur: 3, bg: ["#1e3a8a", "#312e81"], enter: "slide", layers: () => [say("Join us for worship", 0.3, 0.06, 0.035, { weight: 700 }), say("9:00 AM\n11:00 AM", 0.4, 0.16, 0.06, { font: "anton", weight: 400, color: "#fde68a", leading: 1.2 }, later)] },
      { dur: 3, bg: ["#312e81", "#0b1d3a"], enter: "zoomin", layers: () => [say("Grace Community Church", 0.38, 0.1, 0.04, { font: "playfair", weight: 700 }), say("12 Hope Avenue · Everyone welcome", 0.52, 0.05, 0.022, { color: "#c7d2fe", weight: 400 }, later)] },
    ],
  }),
  video({
    id: "chv-easter-promo",
    name: "Easter Promo",
    desc: "Landscape Easter announcement with a sunrise reveal.",
    ratio: "16:9",
    scenes: [
      { dur: 3, bg: ["#2e1065", "#7c3aed"], layers: () => [dot(0.35, 0.25, 0.3, "#fcd34d", { tin: { type: "zoomin", dur: 0.9 } }), ...cross(0.5, 0.2, 0.6, "#2e1065", 1.778, 0.012, { at: 0.6 })] },
      { dur: 3.5, bg: ["#7c3aed", "#c084fc"], enter: "fade", layers: () => [say("He is Risen", 0.3, 0.24, 0.16, { font: "playfair", weight: 700, anim: "rise" }), say("EASTER SUNDAY · 10 AM", 0.6, 0.1, 0.05, { weight: 800, color: "#fef3c7" }, later)] },
    ],
  }),
  video({
    id: "chv-sermon-intro",
    name: "Sermon Series Intro",
    desc: "A short title opener for a sermon series on screen.",
    ratio: "16:9",
    scenes: [
      { dur: 2.5, bg: ["#0f2236", "#16324f"], layers: () => [rect(0.35, 0.48, 0.3, 0.008, "#a9d6e5", { tin: { type: "wipe", dur: 0.8 } }), say("A NEW SERMON SERIES", 0.36, 0.1, 0.045, { weight: 800, color: "#a9d6e5" }, later)] },
      { dur: 3.5, bg: ["#16324f", "#2a6f97"], enter: "zoomin", layers: () => [say("Rooted", 0.28, 0.3, 0.22, { font: "playfair", weight: 700, anim: "rise" }), say("Growing deep in faith, hope and love", 0.62, 0.1, 0.05, { weight: 400 }, later)] },
    ],
  }),
].map((template) => ({ ...template, category: "Church" }));
