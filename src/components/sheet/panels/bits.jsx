import { field, ghost, solid } from "@/components/slides/studio/ui";
import { cn } from "@/lib/utils";

export const main = cn(solid, "w-full bg-[#217346] hover:bg-[#1a5c38]");
export const Label = ({ text, children }) => <label className="block text-[12px] text-[#4b5262]">{text}<span className="mt-0.5 block text-[#262626]">{children}</span></label>;
export const Box = ({ children }) => <div className="space-y-3 p-3">{children}</div>;
export const Small = ({ children, bad }) => <p className={cn("text-[12px] leading-snug", bad ? "text-[#b42318]" : "text-[#5b6475]")}>{children}</p>;
export const when = (iso) => new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
export { cn, field, ghost };
