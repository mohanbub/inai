import { cn } from "@/lib/utils";

export function PageHeader({
  eyebrow,
  title,
  lede,
  className,
  children,
}: {
  eyebrow?: React.ReactNode;
  title: React.ReactNode;
  lede?: React.ReactNode;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <header className={cn("flex flex-col gap-3", className)}>
      {eyebrow ? (
        <p className="font-mono text-xs font-medium tracking-[0.18em] text-secondary uppercase">
          {eyebrow}
        </p>
      ) : null}
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <h1 className="max-w-3xl text-3xl leading-tight font-bold text-primary sm:text-4xl">
          {title}
        </h1>
        {children ? <div className="flex flex-wrap gap-2">{children}</div> : null}
      </div>
      {lede ? (
        <p className="max-w-2xl text-base leading-relaxed text-muted-foreground">{lede}</p>
      ) : null}
    </header>
  );
}
