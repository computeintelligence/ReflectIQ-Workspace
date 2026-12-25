import { createElement, useState } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  Anchor, Apple, Atom, Award, Bell, Bike, Book, Bookmark, Briefcase, Building2, Cake, Calendar, Camera, Car, Cat, ChartColumn, ChartPie,
  CircleCheck, Clock, Cloud, Code, Coffee, Compass, Cpu, CreditCard, Crown, Database, DollarSign, Dog, Eye, FileText, Fish, Flag,
  Flame, Flower2, Folder, Gem, Gift, Globe, GraduationCap, Hammer, Handshake, Heart, Hourglass, House, Image, Info, Key, Landmark,
  Layers, Leaf, Lightbulb, Link, Lock, Mail, MapPin, Megaphone, MessageCircle, Mic, Moon, Mountain, Music, Palette, Paperclip, Pencil,
  Phone, Plane, Puzzle, Rocket, Scale, Search, Send, Settings, Share2, Shield, Ship, ShoppingCart, Smile, Sparkles, Sprout, Star, Sun,
  Tag, Target, Telescope, Tent, Terminal, ThumbsUp, Trees, TrendingUp, Trophy, Truck, TriangleAlert, Umbrella, User, Users, Video,
  Wallet, Wifi, Wrench, Zap,
} from "lucide-react";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { svgUrl } from "@/lib/chartRender";
import { cn } from "@/lib/utils";

const ICON_SETS = [
  { id: "business", label: "Business", icons: { Briefcase, Building2, ChartColumn, ChartPie, TrendingUp, DollarSign, Wallet, CreditCard, Handshake, Target, Trophy, Award, Scale, Landmark, Megaphone, ShoppingCart } },
  { id: "people", label: "People & talk", icons: { User, Users, Smile, ThumbsUp, Heart, Mail, Phone, MessageCircle, Send, Bell, Mic, Share2, Link, Paperclip, Eye, GraduationCap } },
  { id: "tech", label: "Tech", icons: { Cpu, Database, Code, Terminal, Wifi, Settings, Lock, Key, Shield, Zap, Layers, Globe, Search, Rocket, Atom, Telescope } },
  { id: "world", label: "Nature & travel", icons: { Sun, Moon, Cloud, Umbrella, Mountain, Trees, Leaf, Flower2, Sprout, Flame, Tent, Compass, MapPin, Plane, Ship, Car, Truck, Bike, Anchor, Dog, Cat, Fish, Apple, Coffee, Cake } },
  { id: "ideas", label: "Ideas & marks", icons: { Lightbulb, Sparkles, Star, Gem, Crown, Gift, Flag, Bookmark, Tag, Puzzle, Palette, Pencil, Hammer, Wrench, Book, FileText, Folder, Image, Camera, Video, Music, Calendar, Clock, Hourglass, Info, CircleCheck, TriangleAlert } },
];

const COLORS = ["#6d4aff", "#2F5FB8", "#0ea5e9", "#10b981", "#f59e0b", "#ef4444", "#ec4899", "#1f2430"];

const EMOJI = "😀 😊 😍 🤩 😎 🤔 👍 👏 🙌 💡 🎯 🚀 ⭐ ✨ 🔥 💎 🏆 🎉 🎁 📌 📎 📅 📈 📊 💼 🧠 ❤️ ✅ ❌ ⚠️ ❓ ➡️ ⬆️ ⬇️ 🔔 🔒 🌍 🌱 ☀️ 🌙 ☕ 🍎 📚 ✏️ 🖊️ 📷 🎵 💬 📞 ✉️ 🏠 🚗 ✈️".split(" ");

const ORNAMENTS = ["✦  ✦  ✦", "• • •", "❖", "◆ ◇ ◆", "— ✻ —", "❧", "☙", "⁂", "✿", "❦"];

function iconUrl(Icon, color) {
  const body = renderToStaticMarkup(createElement(Icon, { size: 96, color, strokeWidth: 1.75 }));
  return svgUrl(body.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"'));
}

// Insert › Assets: icons that drop in as crisp pictures in the colour you pick,
// emoji, and little ornaments for dividing a page.
export default function AssetsMenu({ onIcon, onText }) {
  const [tab, setTab] = useState("icons");
  const [color, setColor] = useState(COLORS[0]);
  const [set, setSet] = useState(ICON_SETS[0].id);
  const active = ICON_SETS.find((entry) => entry.id === set) || ICON_SETS[0];

  return (
    <div className="w-[320px] p-2">
      <div className="mb-2 flex gap-1 rounded-lg bg-[#F1F3F7] p-0.5">
        {[
          ["icons", "Icons"],
          ["emoji", "Emoji"],
          ["ornaments", "Ornaments"],
        ].map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={cn("flex-1 rounded-md py-1 text-[12px] font-medium", tab === id ? "bg-white text-[#264E9B] shadow-sm" : "text-[#4B5262]")}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "icons" && (
        <>
          <div className="mb-2 flex flex-wrap gap-1">
            {ICON_SETS.map((entry) => (
              <button
                key={entry.id}
                type="button"
                onClick={() => setSet(entry.id)}
                className={cn("rounded-full border px-2 py-0.5 text-[11px]", set === entry.id ? "border-[#2F5FB8] bg-[#EAF0FB] text-[#264E9B]" : "border-[#E1E4EA] text-[#4B5262]")}
              >
                {entry.label}
              </button>
            ))}
          </div>
          <div className="mb-2 flex items-center gap-1.5">
            {COLORS.map((swatch) => (
              <button
                key={swatch}
                type="button"
                aria-label={`Icon colour ${swatch}`}
                aria-pressed={color === swatch}
                onClick={() => setColor(swatch)}
                style={{ background: swatch }}
                className={cn("h-5 w-5 rounded-full border-2", color === swatch ? "border-[#1F2430]" : "border-white shadow-[0_0_0_1px_#E1E4EA]")}
              />
            ))}
          </div>
          <div className="grid max-h-[220px] grid-cols-7 gap-0.5 overflow-y-auto">
            {Object.entries(active.icons).map(([name, Icon]) => (
              <DropdownMenuItem
                key={name}
                title={name}
                onSelect={() => onIcon(iconUrl(Icon, color), name)}
                className="flex h-10 w-10 items-center justify-center rounded-md p-0 focus:bg-[#EAF0FB]"
              >
                <Icon className="h-5 w-5" style={{ color }} aria-hidden="true" />
              </DropdownMenuItem>
            ))}
          </div>
        </>
      )}

      {tab === "emoji" && (
        <div className="grid max-h-[260px] grid-cols-8 gap-0.5 overflow-y-auto">
          {EMOJI.map((emoji) => (
            <DropdownMenuItem key={emoji} onSelect={() => onText(emoji)} className="flex h-9 w-9 items-center justify-center rounded-md p-0 text-[18px] focus:bg-[#EAF0FB]">
              {emoji}
            </DropdownMenuItem>
          ))}
        </div>
      )}

      {tab === "ornaments" && (
        <div className="grid grid-cols-2 gap-1">
          {ORNAMENTS.map((ornament) => (
            <DropdownMenuItem key={ornament} onSelect={() => onText(ornament)} className="justify-center rounded-md py-2 text-[15px] text-[#4B5262] focus:bg-[#EAF0FB]">
              {ornament}
            </DropdownMenuItem>
          ))}
        </div>
      )}
    </div>
  );
}
