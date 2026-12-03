"use client";

/** Minimal typing of window.Telegram.WebApp (Mini App SDK). */
export type TgWebApp = {
  initData: string;
  initDataUnsafe?: { start_param?: string };
  platform?: string;
  version?: string;
  ready: () => void;
  expand: () => void;
  close: () => void;
  isVersionAtLeast?: (v: string) => boolean;
  setHeaderColor?: (c: string) => void;
  setBackgroundColor?: (c: string) => void;
  disableVerticalSwipes?: () => void;
  openLink?: (url: string) => void;
  openTelegramLink?: (url: string) => void;
  HapticFeedback?: { notificationOccurred: (t: "success" | "error" | "warning") => void };
  BackButton?: { show: () => void; hide: () => void; onClick: (cb: () => void) => void; offClick: (cb: () => void) => void };
};

export function webApp(): TgWebApp | null {
  if (typeof window === "undefined") return null;
  const w = (window as unknown as { Telegram?: { WebApp?: TgWebApp } }).Telegram?.WebApp;
  return w && w.initData ? w : null;
}

export const inMiniApp = () => !!webApp();

/** Waits (briefly) for telegram-web-app.js to load. */
export async function waitWebApp(ms = 6000): Promise<TgWebApp | null> {
  if (looksLikeMiniApp()) void loadTelegramSdk();
  const t = Date.now();
  while (Date.now() - t < ms) {
    const w = webApp();
    if (w) return w;
    await new Promise((r) => setTimeout(r, 60));
  }
  return null;
}

/** True when this page was opened as a Telegram Mini App (hash params on first load, remembered for the session). */
export function looksLikeMiniApp() {
  if (typeof window === "undefined") return false;
  try {
    if (/tgWebAppData|tgWebAppVersion/.test(location.hash)) {
      sessionStorage.setItem("xz_tg", "1");
      return true;
    }
    return sessionStorage.getItem("xz_tg") === "1";
  } catch {
    return /tgWebAppData/.test(location.hash);
  }
}

let loading: Promise<void> | null = null;
/** Injects telegram-web-app.js once (only inside Telegram). */
export function loadTelegramSdk() {
  if (typeof window === "undefined") return Promise.resolve();
  if ((window as unknown as { Telegram?: { WebApp?: unknown } }).Telegram?.WebApp) return Promise.resolve();
  loading ??= new Promise<void>((resolve) => {
    const s = document.createElement("script");
    s.src = "https://telegram.org/js/telegram-web-app.js?59";
    s.onload = () => resolve();
    s.onerror = () => resolve();
    document.head.appendChild(s);
  });
  return loading;
}

/**
 * Inside the Mini App the draft is claimed directly (files arrive in the bot chat); outside it the
 * browser goes to the bot deep link. Returns the cabinet path to open next, or null.
 */
export async function deliverDraft(code: string | undefined, bot: string | undefined): Promise<string | null> {
  const w = webApp();
  if (w && code) {
    const r = await fetch("/api/draft/claim", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code, initData: w.initData }) });
    const j = (await r.json().catch(() => ({}))) as { next?: string; error?: string };
    if (!r.ok) throw new Error(j.error ?? "Yuborib bo‘lmadi");
    w.HapticFeedback?.notificationOccurred("success");
    return j.next ?? "/kabinet";
  }
  if (bot) window.location.href = bot;
  return null;
}
