// Premium timed templates: three scenes (opener, detail, call to action) drawn
// from shapes and type, one row per template.

import { rect, text, video } from "@/lib/design-templates/helpers";
import { THEMES } from "@/lib/design-templates/themes";

// [name, ratio, opener, detail, call to action]
const ROWS = [
  ["Brand Story Reel", "9:16", "Our\nstory", "Made by hand\nsince day one", "Visit us"],
  ["Fashion Drop", "9:16", "New\ndrop", "Twelve pieces,\nlimited run", "Shop now"],
  ["Gym Promo", "9:16", "Train\nhard", "Coached classes\nall week", "Join today"],
  ["Cafe Teaser", "9:16", "Fresh\nroast", "Beans from\nsmall farms", "Come in"],
  ["Real Estate Tour", "16:9", "Open house", "Light, space\nand a garden", "Book a viewing"],
  ["Course Trailer", "16:9", "Learn by doing", "Six weeks of\nlive practice", "Enrol now"],
  ["Conference Opener", "16:9", "Welcome", "Two days of\nsharp ideas", "Take your seat"],
  ["App Explainer", "16:9", "Meet your\nnew desk", "Plan, write\nand share", "Try it free"],
  ["Channel Outro", "16:9", "Thanks for\nwatching", "New videos\nevery week", "Subscribe"],
  ["Recipe Short", "9:16", "10 minute\ndinner", "Five simple\ningredients", "Save this"],
  ["Wedding Save the Date", "1:1", "Save the\ndate", "Nadia & Femi\n12 October", "Invite to follow"],
  ["Birthday Video", "1:1", "Happy\nbirthday", "Another year\nof brilliance", "With love"],
  ["Charity Appeal", "1:1", "Every gift\ncounts", "Meals for 300\nfamilies", "Donate today"],
  ["Flash Deal Video", "1:1", "24 hour\ndeal", "Up to 40% off\nbestsellers", "Shop fast"],
  ["Music Release", "1:1", "New\nsingle", "Out this\nFriday", "Listen"],
  ["Travel Countdown", "9:16", "Pack your\nbags", "Summer routes\nnow open", "Book a trip"],
  ["Hiring Video", "16:9", "Join the\nteam", "Remote friendly,\nreal ownership", "Apply now"],
  ["Year in Review", "16:9", "What a\nyear", "Thank you for\nbuilding with us", "See you next year"],
  ["Spa Calm Reel", "9:16", "Slow\ndown", "Treatments that\nrestore", "Reserve"],
  ["Restaurant Launch", "1:1", "Now\nserving", "A seasonal\nsupper menu", "Book a table"],
];

const ENTER = ["fade", "slide", "zoom"];
const slug = (value) => value.toLowerCase().replace(/[^a-z0-9]+/g, "-");

export const PREMIUM_VIDEOS = ROWS.map(([name, ratio, opener, detail, cta], i) => {
  const t = THEMES[(i * 3 + 1) % THEMES.length];
  const tall = ratio === "9:16";
  const big = tall ? 0.075 : 0.13;
  const title = (content, size) => text(content, 0.08, 0.3, 0.84, 0.4, size, { font: t.head, weight: t.weight, color: t.ink, leading: 1.1 });
  const bar = (y) => rect(0.42, y, 0.16, 0.008, t.accent, { at: 0.3 });
  return video({
    id: `pv-${slug(name)}`,
    name,
    desc: `${t.label} three-scene ${ratio} video for ${name.toLowerCase()}.`,
    ratio,
    scenes: [
      { dur: 3, bg: [t.bg, t.accent2], layers: () => [title(opener, big), bar(0.74)] },
      { dur: 3.5, bg: t.bg, enter: ENTER[i % 3], layers: () => [rect(0.06, 0.06, 0.88, 0.88, "rgba(0,0,0,0)", { stroke: t.accent, strokeW: 0.005 }), title(detail, big * 0.65)] },
      {
        dur: 3,
        bg: [t.accent2, t.bg],
        enter: ENTER[(i + 1) % 3],
        layers: () => [bar(0.28), title(cta, big * 0.8), rect(0.3, 0.76, 0.4, 0.012, t.accent, { radius: 0.5, at: 0.6 })],
      },
    ],
  });
});
