import { Image } from "@/components/ui/image";
import { BRAND_LOGO_URL } from "@/lib/brand";

const PROOF = ["Private to you", "Saves as you go", "Any device"];

// The supplied logo, given the room it deserves, next to the promises that
// matter before someone signs up.
export default function BrandPlate() {
  return (
    <div className="mt-12 overflow-hidden rounded-3xl bg-surface px-6 py-6 shadow-soft ring-1 ring-line/60 sm:px-8">
      <div className="flex flex-col items-center gap-6 sm:flex-row sm:justify-between sm:gap-10">
        <Image
          src={BRAND_LOGO_URL}
          alt="ReflectIQ — AI that reflects, work that flows"
          fittingType="fit"
          className="h-24 w-auto rounded-2xl bg-white sm:h-28"
        />
        <ul className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
          {PROOF.map((item) => (
            <li key={item} className="flex items-center gap-2 text-[13px] font-medium text-ink-muted">
              <span className="h-1.5 w-1.5 rounded-full bg-brand-violet" aria-hidden="true" />
              {item}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}