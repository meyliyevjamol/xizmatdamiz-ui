"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

function TelegramIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden>
      <path d="M21.9 4.3 18.7 19.5c-.2 1.1-.9 1.4-1.8.9l-4.9-3.6-2.4 2.3c-.3.3-.5.5-1 .5l.4-5 9.1-8.2c.4-.4-.1-.6-.6-.2L6.2 13.3l-4.8-1.5c-1-.3-1.1-1 .2-1.5L20.5 3c.9-.3 1.7.2 1.4 1.3z" />
    </svg>
  );
}

export function TelegramLogin({ next }: { next?: string }) {
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => () => { if (timer.current) clearInterval(timer.current); }, []);

  const start = async () => {
    setStarting(true);
    // open window synchronously so mobile browsers don't block it
    const win = window.open("about:blank", "_blank");
    try {
      const r = await fetch("/api/auth/telegram", { method: "POST" });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      if (win) win.location.href = j.url;
      else window.location.href = j.url;
      setToken(j.token);
      if (timer.current) clearInterval(timer.current);
      timer.current = setInterval(async () => {
        const s = await fetch(`/api/auth/telegram?t=${j.token}`).then((x) => x.json()).catch(() => null);
        if (s?.status === "OK") {
          clearInterval(timer.current!);
          toast.success("Xush kelibsiz!");
          router.push(next && next.startsWith("/") ? next : "/kabinet");
          router.refresh();
        } else if (s?.status === "EXPIRED") {
          clearInterval(timer.current!);
          setToken(null);
          toast.error("Vaqt tugadi, qaytadan urinib ko‘ring");
        }
      }, 2000);
    } catch (e) {
      win?.close();
      toast.error(e instanceof Error && e.message ? e.message : "Telegram orqali kirish ishlamadi");
    } finally {
      setStarting(false);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={start}
        disabled={starting}
        className="flex h-13 w-full items-center justify-center gap-2.5 rounded-xl bg-[#2aabee] text-[15px] font-bold text-white shadow-[0_4px_14px_-4px_rgb(42_171_238/0.6)] transition hover:brightness-105 active:scale-[0.98] disabled:opacity-70"
      >
        {starting ? <Loader2 className="size-5 animate-spin" /> : <TelegramIcon />}
        Telegram orqali kirish
      </button>
      {token && (
        <div className="flex items-center gap-2 rounded-xl bg-[#2aabee]/8 px-3.5 py-2.5 text-[12.5px] text-ink-2 ring-1 ring-[#2aabee]/20">
          <Loader2 className="size-4 shrink-0 animate-spin text-[#2aabee]" />
          Botda <b>“Start”</b> ni bosing — sahifa o‘zi ochiladi.
        </div>
      )}
    </div>
  );
}
