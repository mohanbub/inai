import {
  Accessibility,
  BookOpen,
  Droplets,
  GraduationCap,
  HandHeart,
  HeartHandshake,
  Home,
  ShieldCheck,
  Sprout,
  Stethoscope,
  Users,
  Utensils,
} from "lucide-react";
import { cn } from "@/lib/utils";

const icons = {
  Accessibility,
  BookOpen,
  Droplets,
  GraduationCap,
  HandHeart,
  HeartHandshake,
  Home,
  ShieldCheck,
  Sprout,
  Stethoscope,
  Users,
  Utensils,
} as const;

export type CategoryIconName = keyof typeof icons;

export function CategoryIcon({
  name,
  className,
}: {
  name?: string | null;
  className?: string;
}) {
  const Icon = icons[(name ?? "HeartHandshake") as CategoryIconName] ?? HeartHandshake;
  return <Icon aria-hidden="true" className={cn("size-5", className)} />;
}
