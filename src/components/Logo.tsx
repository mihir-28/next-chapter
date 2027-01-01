/** The symbol: an N whose last stroke is a bookmark. See brand/next-chapter-brand-book.pdf. */
export default function Logo({ className = "", onViolet = false, motion }: { className?: string; onViolet?: boolean; motion?: "arrive" | "wait" }) {
  return (
    <svg viewBox="8 4 84 82" preserveAspectRatio="xMidYMin meet" className={className} aria-hidden="true">
      <path className={motion === "arrive" ? "sink" : ""} fill={onViolet ? "#F8F3FF" : "var(--logo-n)"} d="M14 4H30.5A7 7 0 0 1 36.4 7.3L64 50.5V86H58.5A7 7 0 0 1 52.6 82.7L32 50.5V80A6 6 0 0 1 26 86H14A6 6 0 0 1 8 80V10A6 6 0 0 1 14 4Z" />
      <path className={motion === "arrive" ? "drop" : motion === "wait" ? "waiting" : ""} style={{ transformBox: "fill-box", animationDelay: motion === "arrive" ? "0.35s" : undefined }} fill={onViolet ? "#FFD25A" : "var(--logo-ribbon)"} d="M68 4H86A6 6 0 0 1 92 10V86L80 75 68 86Z" />
    </svg>
  );
}
