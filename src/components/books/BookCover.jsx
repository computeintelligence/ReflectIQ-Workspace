import { Image } from "@/components/ui/image";
import { BookOpen } from "lucide-react";
import { cn } from "@/lib/utils";
import CoverDesign from "@/components/cover/CoverDesign";

export default function BookCover({ book, className }) {
  if (book?.cover_url) {
    return (
      <Image
        src={book.cover_url}
        alt={`Cover of ${book.title}`}
        fittingType="fill"
        className={cn("overflow-hidden rounded-xl ring-1 ring-inset ring-line", className)}
      />
    );
  }

  if (book?.cover_theme) {
    return (
      <div className={cn("overflow-hidden rounded-xl", className)}>
        <CoverDesign
          theme={book.cover_theme}
          title={book.title}
          subtitle={book.subtitle}
          author={book.cover_author}
          size="sm"
          withAspect={false}
        />
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className={cn(
        "flex items-center justify-center rounded-xl bg-gradient-to-br from-brand-violet/15 via-brand-blue/10 to-brand-pink/20 ring-1 ring-inset ring-line",
        className
      )}
    >
      <BookOpen className="h-6 w-6 text-brand-violet/70" />
    </div>
  );
}