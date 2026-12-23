import {
  Briefcase,
  Building2,
  Bus,
  Droplets,
  GraduationCap,
  HeartPulse,
  Landmark,
  Layers,
  Leaf,
  ShieldAlert,
} from "lucide-react";
import { cn } from "@/lib/utils";

const ICON_MAP = {
  "building-2": Building2,
  "heart-pulse": HeartPulse,
  "graduation-cap": GraduationCap,
  leaf: Leaf,
  bus: Bus,
  landmark: Landmark,
  briefcase: Briefcase,
  droplets: Droplets,
  "shield-alert": ShieldAlert,
  layers: Layers,
} as const;

export function CategoryIcon({
  icon,
  className,
}: {
  icon?: string | null;
  className?: string;
}) {
  const IconComp =
    ICON_MAP[(icon as keyof typeof ICON_MAP) || "layers"] || Layers;
  return <IconComp className={cn("h-4 w-4", className)} aria-hidden="true" />;
}
