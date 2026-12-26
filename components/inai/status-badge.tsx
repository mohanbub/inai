import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const tones: Record<string, string> = {
  published: "border-secondary/40 bg-secondary/15 text-foreground",
  verified: "border-secondary/40 bg-secondary/15 text-foreground",
  approved: "border-secondary/40 bg-secondary/15 text-foreground",
  fulfilled: "border-secondary/40 bg-secondary/15 text-foreground",
  completed: "border-primary/25 bg-primary/10 text-foreground",
  read: "border-border bg-muted text-muted-foreground",
  pending: "border-accent/60 bg-accent/25 text-foreground",
  pledged: "border-accent/60 bg-accent/25 text-foreground",
  submitted: "border-border bg-muted text-foreground",
  under_review: "border-accent/60 bg-accent/25 text-foreground",
  info_requested: "border-accent/60 bg-accent/25 text-foreground",
  new: "border-secondary/40 bg-secondary/15 text-foreground",
  draft: "border-border bg-muted text-muted-foreground",
  archived: "border-border bg-muted text-muted-foreground",
  closed: "border-border bg-muted text-muted-foreground",
  rejected: "border-destructive/30 bg-destructive/10 text-destructive",
  failed: "border-destructive/30 bg-destructive/10 text-destructive",
  suspended: "border-destructive/30 bg-destructive/10 text-destructive",
  refunded: "border-border bg-muted text-foreground",
};

export function StatusBadge({
  status,
  label,
  className,
}: {
  status: string;
  label: string;
  className?: string;
}) {
  return (
    <Badge
      variant="outline"
      className={cn("font-medium", tones[status] ?? "border-border bg-muted", className)}
    >
      {label}
    </Badge>
  );
}
