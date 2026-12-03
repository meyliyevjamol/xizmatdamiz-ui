"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { createSession, destroySession, normalizePhone } from "@/lib/auth";

export type AuthState = { error?: string; fields?: Record<string, string> } | undefined;

const signupSchema = z.object({
  fullName: z.string().trim().min(2, "Ismingizni kiriting"),
  phone: z.string(),
  password: z.string().min(6, "Parol kamida 6 ta belgidan iborat bo‘lsin"),
});

function safeNext(v: FormDataEntryValue | null) {
  const s = typeof v === "string" ? v : "";
  return s.startsWith("/") && !s.startsWith("//") ? s : "/kabinet";
}

export async function signup(_: AuthState, formData: FormData): Promise<AuthState> {
  const raw = Object.fromEntries(formData) as Record<string, string>;
  const parsed = signupSchema.safeParse(raw);
  if (!parsed.success) return { error: parsed.error.issues[0].message, fields: raw };
  const phone = normalizePhone(parsed.data.phone);
  if (!phone) return { error: "Telefon raqamni to‘g‘ri kiriting: +998 90 123 45 67", fields: raw };

  const exists = await db.user.findUnique({ where: { phone } });
  if (exists) return { error: "Bu raqam bilan ro‘yxatdan o‘tilgan. Kirish sahifasidan foydalaning.", fields: raw };

  const user = await db.user.create({
    data: { phone, fullName: parsed.data.fullName, passwordHash: await bcrypt.hash(parsed.data.password, 10) },
  });
  await createSession(user.id);
  redirect(safeNext(formData.get("next")));
}

export async function login(_: AuthState, formData: FormData): Promise<AuthState> {
  const raw = Object.fromEntries(formData) as Record<string, string>;
  const phone = normalizePhone(raw.phone ?? "");
  if (!phone) return { error: "Telefon raqamni to‘g‘ri kiriting", fields: raw };
  const user = await db.user.findUnique({ where: { phone } });
  if (!user || !(await bcrypt.compare(raw.password ?? "", user.passwordHash ?? "$invalid"))) {
    return { error: "Telefon raqam yoki parol noto‘g‘ri", fields: raw };
  }
  await createSession(user.id);
  redirect(safeNext(formData.get("next")));
}

export async function logout() {
  await destroySession();
  redirect("/");
}
