import "server-only";
import { customAlphabet } from "nanoid";
import { db } from "./db";
import { slugify } from "./utils";
import { seedExpenses } from "./seed-expenses";
import { JOURNEY, STAGE_IDS, stageIndex } from "./journey";
import { REGIONS, WHO_OPTIONS } from "./wedding-data";
import { isDistrict } from "./districts";

const suffix = customAlphabet("abcdefghijkmnpqrstuvwxyz23456789", 4);

export async function uniqueSlug(groom: string, bride: string) {
  const base = slugify(`${groom}-va-${bride}`) || "toy";
  let slug = base;
  for (let i = 0; i < 5; i++) {
    if (!(await db.wedding.findUnique({ where: { slug } }))) return slug;
    slug = `${base}-${suffix()}`;
  }
  return `${base}-${suffix()}${suffix()}`;
}

export const DEFAULT_MESSAGE =
  "Hayotimizdagi eng baxtli kunni siz bilan birga nishonlashni istaymiz. Marhamat qilib, to‘yimizning aziz mehmoni bo‘ling!";
/** Default “from whom” line: the couple themselves (no generic “ikki oila”). */
export const defaultHosts = (groom: string, bride: string) => `Hurmat bilan, ${groom.trim()} va ${bride.trim()}`;
export const DEFAULT_HEADLINE = "Nikoh to‘yimizga taklif etamiz";

export type NewWedding = {
  userId: string;
  groomName: string;
  brideName: string;
  who?: string; // WHO_OPTIONS id
  stage?: string;
  region?: string | null;
  district?: string | null;
  weddingDate?: Date | null;
  guestCount?: number;
  budget?: bigint;
  bazm?: { time?: string | null; placeName?: string | null; address?: string | null };
  invitation?: {
    templateId?: string;
    fontId?: string;
    headline?: string | null;
    message?: string | null;
    hosts?: string | null;
    photoUrl?: string | null;
    musicTrack?: string | null;
    isPublished?: boolean;
  };
  priceScale?: number;
};

/** Creates a wedding with owner membership, default events, invitation and the expense template. */
export async function createWeddingRecord(o: NewWedding) {
  const who = WHO_OPTIONS.find((w) => w.id === o.who) ?? WHO_OPTIONS[0];
  const stage = STAGE_IDS.includes(o.stage as never) ? o.stage! : "toy";
  const earlierDone = JOURNEY.slice(0, stageIndex(stage)).flatMap((s) => s.items.map((i) => i.id));
  const date = o.weddingDate ?? null;
  const budget = o.budget ?? BigInt(0);
  const inv = o.invitation ?? {};
  const wedding = await db.wedding.create({
    data: {
      ownerId: o.userId,
      slug: await uniqueSlug(o.groomName, o.brideName),
      groomName: o.groomName,
      brideName: o.brideName,
      weddingDate: date,
      guestCount: o.guestCount ?? 200,
      stage,
      region: REGIONS.includes(o.region ?? "") ? o.region : null,
      district: isDistrict(o.region, o.district) ? o.district : null,
      journeyDone: earlierDone,
      budgetKuyov: who.side === "KUYOV" ? budget : BigInt(0),
      budgetKelin: who.side === "KELIN" ? budget : BigInt(0),
      members: { create: { userId: o.userId, side: who.side, role: "OWNER", relation: who.relation, isCouple: who.couple } },
      events: {
        create: [
          { kind: "nahorgi_osh", title: "Nahorgi osh", time: "06:00", date, order: 0 },
          {
            kind: "bazm",
            title: "To‘y bazmi",
            time: o.bazm?.time || "18:00",
            date,
            placeName: o.bazm?.placeName || null,
            address: o.bazm?.address || null,
            order: 1,
          },
        ],
      },
      invitation: {
        create: {
          templateId: inv.templateId ?? "naqsh",
          fontId: inv.fontId ?? "auto",
          headline: inv.headline || DEFAULT_HEADLINE,
          message: inv.message || DEFAULT_MESSAGE,
          hosts: inv.hosts ?? defaultHosts(o.groomName, o.brideName),
          photoUrl: inv.photoUrl ?? null,
          musicTrack: inv.musicTrack ?? null,
          isPublished: inv.isPublished ?? false,
        },
      },
    },
  });
  await seedExpenses(wedding.id, "UMUMIY", o.userId, o.priceScale);
  await seedExpenses(wedding.id, who.side, o.userId, o.priceScale);
  return wedding;
}
