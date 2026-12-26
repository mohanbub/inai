"use client";

import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";

export function SubmitButton({
  children,
  variant = "primary",
  size,
  className,
}: {
  children: React.ReactNode;
  variant?: "default" | "primary" | "emerald" | "outline" | "destructive";
  size?: "default" | "sm" | "lg";
  className?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant={variant} size={size} disabled={pending} className={className}>
      {pending ? "…" : children}
    </Button>
  );
}
