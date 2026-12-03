import "server-only";
import { db } from "./db";
import { getUser } from "./auth";

/** Weddings where the current user can add things (not viewer). */
export async function myEditableWeddings() {
  const user = await getUser();
  if (!user) return { user: null, weddings: [] };
  const rows = await db.weddingMember.findMany({
    where: { userId: user.id, role: { not: "VIEWER" } },
    include: { wedding: { select: { id: true, groomName: true, brideName: true, weddingDate: true } } },
    orderBy: { createdAt: "desc" },
  });
  return {
    user,
    weddings: rows.map((r) => ({
      id: r.wedding.id,
      label: `${r.wedding.groomName} & ${r.wedding.brideName}`,
      date: r.wedding.weddingDate ? r.wedding.weddingDate.toISOString().slice(0, 10) : null,
    })),
  };
}
