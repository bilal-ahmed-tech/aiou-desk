/** A new page eases in (short fade and rise) each time the address changes; the frame around it stays put. */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-in">{children}</div>;
}
