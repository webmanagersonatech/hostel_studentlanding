export const money = (n: number | null | undefined) =>
  `₹${(Number(n) || 0).toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;

/** Accepts "YYYY-MM-DD" or an ISO date-time. Shows 04 Dec 2026. */
export function fmtDate(v?: string | null): string {
  if (!v) return "—";
  const d = /^\d{4}-\d{2}-\d{2}$/.test(v) ? new Date(`${v}T00:00:00`) : new Date(v);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

export function fmtDateTime(v?: string | null): string {
  if (!v) return "—";
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

/** Today as YYYY-MM-DD in the browser's local time (for <input type="date" min>). */
export function todayStr(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export const yearLabel = (y?: string) => {
  const n = Number(y);
  if (!n) return y ? `Year ${y}` : "—";
  const suffix = n === 1 ? "st" : n === 2 ? "nd" : n === 3 ? "rd" : "th";
  return `${n}${suffix} year`;
};

export const levelLabel = (l?: string) =>
  ({ SCHOOL: "School", DIPLOMA: "Diploma", UG: "Undergraduate", PG: "Postgraduate", PG_DIPLOMA: "PG Diploma" } as Record<string, string>)[l || ""] || (l || "—");
