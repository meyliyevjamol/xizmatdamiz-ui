import { db } from "@/lib/db";
import { getUser } from "@/lib/auth";
import { track } from "@/lib/analytics";

/** Counts an invitation open (client-side ping, so link-preview bots aren't counted). Members of the wedding are skipped. */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { slug?: string; g?: string } | null;
  if (!body?.slug) return Response.json({ ok: false });
  const w = await db.wedding.findUnique({ where: { slug: body.slug }, select: { id: true, invitation: { select: { isPublished: true } } } });
  if (!w?.invitation?.isPublished) return Response.json({ ok: false });
  const user = await getUser();
  if (user && (await db.weddingMember.findUnique({ where: { weddingId_userId: { weddingId: w.id, userId: user.id } } }))) return Response.json({ ok: true, skipped: true });
  await db.invitation.update({ where: { weddingId: w.id }, data: { viewsCount: { increment: 1 } } });
  if (body.g) {
    const g = await db.guest.findFirst({ where: { code: body.g, weddingId: w.id } });
    if (g) await db.guest.update({ where: { id: g.id }, data: { views: { increment: 1 }, openedAt: g.openedAt ?? new Date() } });
  }
  track("invitation_viewed", { weddingId: w.id }, body.g ? { guest: true } : undefined);
  return Response.json({ ok: true });
}
