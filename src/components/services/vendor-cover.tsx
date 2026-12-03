import { cn } from "@/lib/utils";
import { vendorCategory } from "@/lib/wedding-data";
import { CategoryIcon } from "./category-icon";

/** Vendor image, or an elegant generated cover (category colour + girih pattern + icon) when no photo is uploaded. */
export function VendorCover({
  category,
  image,
  name,
  className,
  big,
}: {
  category: string;
  image: string | null;
  name: string;
  className?: string;
  big?: boolean;
}) {
  const c = vendorCategory(category);
  if (image)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={image} alt={name} className={cn("size-full object-cover", className)} loading="lazy" />;
  return (
    <div className={cn("relative grid size-full place-items-center overflow-hidden", className)} style={{ background: `linear-gradient(135deg, ${c.color} 0%, ${c.color}dd 55%, ${c.color}aa 100%)` }}>
      <div
        className="absolute inset-0 opacity-[0.13]"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='48' height='48' viewBox='0 0 48 48'%3E%3Cg fill='none' stroke='%23fff' stroke-width='1'%3E%3Crect x='14' y='14' width='20' height='20'/%3E%3Crect x='14' y='14' width='20' height='20' transform='rotate(45 24 24)'/%3E%3C/g%3E%3C/svg%3E\")",
        }}
      />
      <div className="absolute -right-10 -top-10 size-40 rounded-full bg-white/10" />
      <div className="relative flex flex-col items-center gap-2 text-white">
        <span className={cn("grid place-items-center rounded-2xl bg-white/15 ring-1 ring-white/25 backdrop-blur", big ? "size-20" : "size-14")}>
          <CategoryIcon category={category} className={big ? "size-10" : "size-7"} />
        </span>
        {big && <span className="font-display text-[26px] font-semibold">{name}</span>}
      </div>
    </div>
  );
}
