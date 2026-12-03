/** Re-mounts on every navigation inside a wedding, so each page fades in. Opacity only: no transform, so sticky and fixed children are unaffected. */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="animate-page-in">{children}</div>;
}
