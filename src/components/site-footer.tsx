import Link from "next/link";
import { Logo } from "./brand";

/** Public pages footer. `className` lets pages with a sticky bottom bar add room for it. */
export function SiteFooter({ botUsername, className }: { botUsername: string; className?: string }) {
  const cols = [
    {
      title: "Bo‘limlar",
      links: [
        { href: "/", label: "Taklifnoma yaratish" },
        { href: "/xizmatlar", label: "Xizmatlar katalogi" },
        { href: "/kalkulyator", label: "Xarajatlar kalkulyatori" },
      ],
    },
    {
      title: "Hisob",
      links: [
        { href: "/kirish", label: "Kirish" },
        { href: "/kabinet", label: "Kabinet" },
      ],
    },
    {
      title: "Xizmat ko‘rsatuvchilarga",
      links: [
        { href: `https://t.me/${botUsername}?start=vendor`, label: "Xizmatingizni qo‘shing", external: true },
        { href: `https://t.me/${botUsername}`, label: "Telegram bot", external: true },
      ],
    },
  ];
  return (
    <footer className={`border-t border-line bg-surface ${className ?? ""}`}>
      <div className="container-page grid gap-8 py-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-muted">To‘y taklifnomasi, xarajatlar va xizmatlar — bitta joyda, bepul.</p>
        </div>
        {cols.map((c) => (
          <div key={c.title}>
            <div className="text-[13px] font-medium text-faint">{c.title}</div>
            <ul className="mt-3 flex flex-col gap-2.5">
              {c.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} target={"external" in l ? "_blank" : undefined} className="text-sm text-ink-2 transition-colors hover:text-brand">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-line-2">
        <div className="container-page py-4 text-[13px] text-faint">© {new Date().getFullYear()} Xizmatdamiz24</div>
      </div>
    </footer>
  );
}
