import { cn } from "@/lib/utils";

export function Alert({
  children,
  variant = "info",
  className,
}: {
  children: React.ReactNode;
  variant?: "info" | "success" | "error" | "warning";
  className?: string;
}) {
  const styles = {
    info: "border-teal-200 bg-teal-50 text-teal-900",
    success: "border-emerald-200 bg-emerald-50 text-emerald-900",
    error: "border-rose-200 bg-rose-50 text-rose-900",
    warning: "border-amber-200 bg-amber-50 text-amber-900",
  };
  return (
    <div role="status" className={cn("rounded-xl border px-4 py-3 text-sm", styles[variant], className)}>
      {children}
    </div>
  );
}
