import { Building2, CakeSlice, Camera, Car, ChefHat, Flower2, Gem, Mic2, Music2, Printer, Shirt, Sparkles, type LucideIcon } from "lucide-react";
import { vendorCategory } from "@/lib/wedding-data";

const ICONS: Record<string, LucideIcon> = { Building2, CakeSlice, Camera, Car, ChefHat, Flower2, Gem, Mic2, Music2, Printer, Shirt, Sparkles };

export function CategoryIcon({ category, className }: { category: string; className?: string }) {
  const Icon = ICONS[vendorCategory(category).icon] ?? Building2;
  return <Icon className={className} />;
}
