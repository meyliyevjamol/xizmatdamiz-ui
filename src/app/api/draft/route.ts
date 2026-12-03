import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { customAlphabet } from "nanoid";
import { z } from "zod";
import { db } from "@/lib/db";
import { track } from "@/lib/analytics";
import { BOT_USERNAME } from "@/lib/telegram";
import { fromDateInput, isUploadUrl } from "@/lib/utils";
import { TEMPLATE_IDS } from "@/components/invitation/templates";
import { FONT_IDS } from "@/components/invitation/fonts";
import { MUSIC_IDS } from "@/components/invitation/music-tracks";
import { LEVELS, isRegion } from "@/lib/calc";
import { isDistrict } from "@/lib/districts";
import { getUser } from "@/lib/auth";
import { DRAFT_KEY_COOKIE, DRAFT_KEY_TTL_MS } from "@/lib/draft-login";

const newCode = customAlphabet("abcdefghijkmnpqrstuvwxyz23456789", 8);
const str = (max: number) => z.string().trim().max(max).optional().nullable();

const schema = z.object({
  code: z.string().regex(/^[a-z0-9]{8}$/).optional().nullable(),
  kind: z.enum(["invite", "calc"]).default("invite"),
  go: z.boolean().optional(), // user pressed "Telegram'ga olish"
  groomName: str(40),
  brideName: str(40),
  weddingDate: str(10),
  eventTime: z.string().regex(/^\d{2}:\d{2}$/).optional().nullable().or(z.literal("")),
  venueName: str(120),
  venueAddress: str(200),
  region: str(60),
  district: str(60),
  guestCount: z.number().int().min(10).max(5000).optional().nullable(),
  level: str(20),
  templateId: str(30),
  fontId: str(30),
  headline: str(120),
  message: str(600),
  hosts: str(120),
  photoUrl: str(200),
  musicTrack: str(20),
});

/** Loginless landing editor / calculator: create or update a GuestDraft, optionally return the bot deep link. */
export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Noto‘g‘ri ma’lumot" }, { status: 400 });
  const d = parsed.data;
  const data = {
    kind: d.kind,
    groomName: d.groomName ?? "",
    brideName: d.brideName ?? "",
    weddingDate: fromDateInput(d.weddingDate ?? undefined),
    eventTime: d.eventTime || null,
    venueName: d.venueName || null,
    venueAddress: d.venueAddress || null,
    region: isRegion(d.region) ? d.region : null,
    district: isRegion(d.region) && isDistrict(d.region, d.district) ? d.district : null,
    guestCount: d.guestCount ?? null,
    level: LEVELS.some((l) => l.id === d.level) ? d.level : null,
    templateId: TEMPLATE_IDS.includes(d.templateId ?? "") ? d.templateId! : "naqsh",
    fontId: FONT_IDS.includes(d.fontId ?? "") ? d.fontId! : "auto",
    headline: d.headline || null,
    message: d.message || null,
    hosts: d.hosts ?? null,
    photoUrl: isUploadUrl(d.photoUrl) ? d.photoUrl : null,
    musicTrack: MUSIC_IDS.includes(d.musicTrack ?? "") ? d.musicTrack! : null,
  };
  let draft = d.code ? await db.guestDraft.findUnique({ where: { code: d.code } }) : null;
  if (draft) draft = await db.guestDraft.update({ where: { id: draft.id }, data });
  else {
    draft = await db.guestDraft.create({ data: { ...data, code: newCode() } });
    if (d.kind === "invite") track("draft_started", { draftId: draft.id });
    else track("calc_opened", { draftId: draft.id });
  }
  if (d.go) {
    if (d.kind === "invite" && (data.groomName.length < 2 || data.brideName.length < 2)) {
      return Response.json({ error: "Kuyov va kelinning ismini yozing", code: draft.code }, { status: 400 });
    }
    track(d.kind === "invite" ? "bot_redirect_clicked" : "calc_bot_clicked", { draftId: draft.id });
    // “remember this browser”: once the bot claims the draft, this browser may sign in by itself (see /api/draft/session)
    if (!(await getUser())) {
      const secret = randomBytes(24).toString("base64url");
      await db.guestDraft.update({ where: { id: draft.id }, data: { browserKey: createHash("sha256").update(secret).digest("hex"), browserKeyAt: new Date() } });
      (await cookies()).set(DRAFT_KEY_COOKIE, `${draft.code}.${secret}`, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/api/draft",
        maxAge: DRAFT_KEY_TTL_MS / 1000,
      });
    }
  }
  return Response.json({ code: draft.code, bot: `https://t.me/${BOT_USERNAME}?start=draft_${draft.code}` });
}
