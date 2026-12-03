import { randomBytes } from "crypto";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { getUser, isAdminUser } from "@/lib/auth";

const UPLOAD_DIR = process.env.UPLOAD_DIR ?? path.join(process.cwd(), "uploads");
const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

// Guests (landing-page editor) may upload a compressed couple photo; simple per-IP limit.
const hits = new Map<string, number[]>();
function limited(ip: string) {
  const now = Date.now();
  const list = (hits.get(ip) ?? []).filter((t) => now - t < 3_600_000);
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return list.length > 30;
}

export async function POST(req: Request) {
  const user = await getUser();
  const { getAdmin } = await import("@/lib/admin-auth");
  const admin = isAdminUser(user) || !!(await getAdmin());
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "?";
  if (!admin && limited(ip)) return Response.json({ error: "Juda ko‘p yuklash. Birozdan so‘ng urinib ko‘ring" }, { status: 429 });
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return Response.json({ error: "Fayl yo‘q" }, { status: 400 });
  const ext = TYPES[file.type];
  if (!ext) return Response.json({ error: "Faqat JPG, PNG yoki WEBP" }, { status: 400 });
  const max = admin ? 6 : 4;
  if (file.size > max * 1024 * 1024) return Response.json({ error: `Fayl ${max} MB dan oshmasin` }, { status: 400 });
  await mkdir(UPLOAD_DIR, { recursive: true });
  const name = `${Date.now().toString(36)}-${randomBytes(6).toString("hex")}.${ext}`;
  await writeFile(path.join(UPLOAD_DIR, name), Buffer.from(await file.arrayBuffer()));
  return Response.json({ url: `/api/files/${name}` });
}
