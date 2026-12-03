import { TgEntry } from "./tg-entry";

export const metadata = { title: "Xizmatdamiz24", robots: { index: false } };

/** Mini App entry point (bot menu button and inline web_app buttons open /tg?next=…). */
export default async function TgPage({ searchParams }: PageProps<"/tg">) {
  const { next } = await searchParams;
  return <TgEntry next={typeof next === "string" ? next : null} />;
}
