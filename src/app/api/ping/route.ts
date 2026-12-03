import { track } from "@/lib/analytics";

/** Anonymous landing-page visit (once per browser session, sent from the client). */
export async function POST() {
  track("landing_view");
  return Response.json({ ok: true });
}
