import { listVendors, parseFilters } from "@/lib/vendors";

/** Public: a few catalog cards for the “next steps” screen (region → district fallback to the whole region). */
export async function GET(req: Request) {
  const sp = Object.fromEntries(new URL(req.url).searchParams);
  const f = parseFilters(sp);
  let rows = await listVendors(f, 8);
  let scope: "district" | "region" | "all" = f.district ? "district" : f.region ? "region" : "all";
  if (!rows.length && f.district) {
    rows = await listVendors({ ...f, district: undefined }, 8);
    scope = "region";
  }
  if (!rows.length && f.region) {
    rows = await listVendors({ ...f, region: undefined, district: undefined }, 8);
    scope = "all";
  }
  return Response.json({ scope, vendors: rows });
}
