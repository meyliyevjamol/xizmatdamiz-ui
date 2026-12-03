import type { ReactNode } from "react";
import { Logo } from "./brand";

/** Sign-in / sign-up: one centred column, nothing else on the page. */
export function AuthShell({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-surface sm:bg-paper">
      <header className="container-page flex h-16 shrink-0 items-center">
        <Logo />
      </header>
      <main className="flex flex-1 items-start justify-center px-4 pb-12 pt-6 sm:items-center sm:pt-0">
        <div className="w-full max-w-[420px] sm:rounded-2xl sm:border sm:border-line sm:bg-surface sm:p-8">
          <h1 className="text-2xl font-bold tracking-tight sm:text-[28px]">{title}</h1>
          <p className="mb-6 mt-1.5 text-[15px] text-muted">{description}</p>
          {children}
        </div>
      </main>
      <footer className="pb-6 text-center text-xs text-faint">© {new Date().getFullYear()} Xizmatdamiz24</footer>
    </div>
  );
}
