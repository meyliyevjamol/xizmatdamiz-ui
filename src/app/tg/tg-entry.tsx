"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { LogoMark, Wordmark } from "@/components/brand";
import { waitWebApp } from "@/lib/tg-client";

export function TgEntry({ next }: { next: string | null }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      const w = await waitWebApp();
      if (!alive) return;
      if (!w) {
        router.replace(next ?? "/");
        return;
      }
      const r = await fetch("/api/auth/webapp", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ initData: w.initData, next }),
      }).catch(() => null);
      const j = (await r?.json().catch(() => null)) as { next?: string; error?: string } | null;
      if (!alive) return;
      if (!r?.ok || !j?.next) return setError(j?.error ?? "Kirib bo‘lmadi. Ilovani yopib, qayta oching.");
      router.replace(j.next);
      router.refresh();
    })();
    return () => {
      alive = false;
    };
  }, [next, router]);

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-surface px-8 text-center">
      <LogoMark className="size-14" />
      <Wordmark />
      {error ? <p role="alert" className="text-[15px] text-rose">{error}</p> : <Loader2 className="mt-2 size-6 animate-spin text-muted" />}
    </div>
  );
}
