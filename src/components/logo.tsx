import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

export function Logo({
  className,
  showWordmark = true,
  light = false,
}: {
  className?: string;
  showWordmark?: boolean;
  light?: boolean;
}) {
  return (
    <Link href="/" className={cn("inline-flex items-center gap-2.5", className)} aria-label="INAI home">
      <Image src="/logo.svg" alt="INAI logo" width={38} height={38} className="rounded-xl" priority />
      {showWordmark && (
        <span className="flex flex-col leading-none">
          <span className={cn("text-xl font-bold tracking-[0.14em]", light ? "text-white" : "text-navy-900")}>
            INAI
          </span>
          <span className={cn("text-[10px] font-medium tracking-wide", light ? "text-teal-200" : "text-teal-700")}>
            Connecting People. Creating Impact.
          </span>
        </span>
      )}
    </Link>
  );
}
