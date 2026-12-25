import Link from "next/link";
import { cn } from "@/lib/utils";

export function Logo({
  href = "/",
  className,
  showTamil = false,
}: {
  href?: string;
  className?: string;
  showTamil?: boolean;
}) {
  return (
    <Link
      href={href}
      aria-label="ANNAI home"
      className={cn("group inline-flex items-center gap-2", className)}
    >
      <span className="font-heading text-[1.35rem] leading-none font-extrabold tracking-tight text-primary">
        ANNAI
      </span>
      <span
        aria-hidden="true"
        className="mt-1 size-2 shrink-0 rounded-[3px] bg-accent transition-transform duration-300 group-hover:translate-x-0.5"
      />
      {showTamil ? (
        <span className="sr-only" lang="ta">
          அன்னை
        </span>
      ) : null}
    </Link>
  );
}
