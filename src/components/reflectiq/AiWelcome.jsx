import { useWorkspace } from "@/hooks/useWorkspace";
import { firstWord } from "@/lib/format";
import { CalendarIcon, LayersIcon, TeamIcon } from "@/components/reflectiq/welcome-icons";

const CARDS = [
  {
    icon: LayersIcon,
    text: "Contribute ideas, offer feedback, and manage tasks — all in sync.",
    label: "Fast Start",
    prompt: "Help me plan my work: list the tasks I should tackle first and the next step for each.",
  },
  {
    icon: TeamIcon,
    text: "Stay connected, share ideas, and align goals effortlessly. Boost your productivity with AI Bot",
    label: "Collaborate with Team",
    prompt: "Write a short team update covering what we finished, what is next and where we need help.",
  },
  {
    icon: CalendarIcon,
    text: "Organize your time efficiently, set clear priorities, and stay focused",
    label: "Planning",
    prompt: "Plan my week: block time for my priorities and leave room for meetings.",
  },
];

// An empty conversation: a greeting, three ways to begin, and the assistant
// itself peeking over the last card.
export default function AiWelcome({ onPick }) {
  const { displayName } = useWorkspace();
  return (
    <section aria-labelledby="ai-welcome" className="mx-auto w-full max-w-[528px] pt-4 sm:pt-7 xl:max-w-[660px]">
      <h1 id="ai-welcome" className="max-w-[440px] font-display text-[27px] font-medium leading-[1.03] tracking-[-0.02em] text-ink sm:text-[31px] xl:max-w-[540px] xl:text-[39px]">
        <span className="text-[#5c6b78] dark:text-ink-muted">Hi {firstWord(displayName)},</span> Ready to Achieve Great Things?
      </h1>

      <ul className="mt-28 grid items-start gap-1 sm:mt-9 sm:grid-cols-3 xl:mt-12 xl:gap-1.5">
        {CARDS.map(({ icon: Icon, text, label, prompt }, index) => (
          <li key={label} className={index === 2 ? "relative max-sm:order-first" : undefined}>
            {index === 2 && (
              <>
                <img src="/images/robot.webp" alt="" width="640" height="624" className="pointer-events-none absolute bottom-[calc(100%-7px)] left-[20%] z-10 w-[98px] xl:w-[122px]" />
                <p className="absolute bottom-[calc(100%+58px)] left-[70%] z-10 whitespace-nowrap rounded-xl rounded-bl-[3px] bg-white px-2.5 py-1.5 text-[11px] leading-[1.25] text-[#4b5160] shadow-[0_10px_24px_-16px_rgba(35,38,90,0.6)] max-sm:left-auto max-sm:right-2 xl:bottom-[calc(100%+76px)] xl:text-[12.5px]">
                  Hey there! 👋<br />
                  <span className="font-medium text-[#17162b]">Need a boost?</span>
                </p>
              </>
            )}
            <button type="button" onClick={() => onPick(prompt)} className="block w-full rounded-2xl bg-surface p-4 text-left shadow-[0_18px_36px_-32px_rgba(35,38,90,0.7)] transition-transform duration-200 hover:-translate-y-0.5 sm:pb-4 sm:pt-6 xl:px-[22px] xl:pb-5 xl:pt-7">
              <Icon className="h-8 w-8 xl:h-9 xl:w-9" />
              <span className="mt-3 block text-[15px] leading-[1.28] text-ink sm:mt-5 xl:text-[18px]">{text}</span>
              <span className="mt-3 block text-[11px] text-ink-muted xl:text-[12.5px]">{label}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
