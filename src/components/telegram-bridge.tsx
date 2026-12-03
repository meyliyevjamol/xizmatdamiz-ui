"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { looksLikeMiniApp, waitWebApp, webApp, type TgWebApp } from "@/lib/tg-client";

/** When the site runs inside Telegram (Mini App): native look, back button, links open the Telegram way. */
export function TelegramBridge() {
  const router = useRouter();
  const pathname = usePathname();

  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!looksLikeMiniApp()) return;
    let off: (() => void) | undefined;
    void waitWebApp().then((w) => {
      if (!w) return;
      setReady(true);
      off = setup(w);
    });
    return () => off?.();
  }, []);

  useEffect(() => {
    const w = webApp();
    if (!w?.BackButton) return;
    const root = pathname === "/" || pathname === "/tg" || /^\/kabinet\/[^/]+\/(taklifnoma|mehmonlar|oila)$/.test(pathname) || pathname === `/kabinet`;
    const back = () => router.back();
    if (root) w.BackButton.hide();
    else {
      w.BackButton.show();
      w.BackButton.onClick(back);
    }
    return () => w.BackButton?.offClick(back);
  }, [pathname, router, ready]);

  return null;
}

/** Native look + Telegram-style link handling; returns cleanup. */
function setup(w: TgWebApp) {
  document.documentElement.dataset.tg = "1";
  w.ready();
  w.expand();
  try {
    w.setHeaderColor?.("#fbf8f3");
    w.setBackgroundColor?.("#fbf8f3");
    if (w.isVersionAtLeast?.("7.7")) w.disableVerticalSwipes?.();
  } catch {}
  const onClick = (e: MouseEvent) => {
    const a = (e.target as HTMLElement | null)?.closest?.("a");
    if (!a || !a.href) return;
    const url = new URL(a.href, location.href);
    if (url.hostname === "t.me") {
      e.preventDefault();
      w.openTelegramLink?.(url.toString());
    } else if (url.origin !== location.origin && /^https?:/.test(url.protocol)) {
      e.preventDefault();
      w.openLink?.(url.toString());
    }
  };
  document.addEventListener("click", onClick, true);
  return () => document.removeEventListener("click", onClick, true);
}
