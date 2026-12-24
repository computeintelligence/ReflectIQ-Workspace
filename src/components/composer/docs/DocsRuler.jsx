// The horizontal ruler above the page: eighteen numbered marks between two
// margin arrows, like a word processor.
export default function DocsRuler() {
  return (
    <div className="flex items-end gap-0 border-b border-line bg-canvas px-4 pb-0.5 pt-1" aria-hidden="true">
      <span className="mr-1 h-0 w-0 border-x-4 border-t-[6px] border-x-transparent border-t-brand-violet" />
      <div className="flex min-w-0 flex-1 items-end">
        {Array.from({ length: 18 }, (_, index) => (
          <span
            key={index}
            className="flex-1 border-l border-line/70 pl-0.5 text-[9px] leading-none tabular-nums text-ink-muted"
          >
            {index + 1}
          </span>
        ))}
      </div>
      <span className="ml-1 h-0 w-0 border-x-4 border-t-[6px] border-x-transparent border-t-brand-violet" />
    </div>
  );
}