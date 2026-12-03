import { cn } from "@/lib/utils";
import { CategoryIcon } from "./category-icon";

/** Vendor photo, or a quiet placeholder with the category icon when none is uploaded. */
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
  if (image)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={image} alt={name} className={cn("size-full object-cover", className)} loading="lazy" />;
  return (
    <div className={cn("grid size-full place-items-center bg-line-2 text-faint", className)}>
      <div className="flex flex-col items-center gap-3 px-4 text-center">
        <CategoryIcon category={category} className={big ? "size-12" : "size-8"} />
        {big && <span className="text-lg font-semibold text-muted">{name}</span>}
      </div>
    </div>
  );
}
