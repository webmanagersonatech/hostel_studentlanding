import { useEffect, useRef, useState, type ReactNode } from "react";
import { Loader2, TriangleAlert } from "lucide-react";

export const inputClass =
  "w-full rounded-2xl border border-line bg-white px-4 py-3 text-[15px] text-ink placeholder:text-muted/70 focus:border-lagoon focus:outline-none focus:ring-4 focus:ring-lagoon/15 disabled:bg-mist disabled:text-muted";

/** Main action. */
export const primaryBtn =
  "inline-flex items-center justify-center gap-2 rounded-2xl bg-harbor px-5 py-3 text-[15px] font-bold text-white transition active:scale-[0.98] hover:bg-harbor-deep disabled:cursor-not-allowed disabled:opacity-60";

/** Money action (Pay). Marigold is used for nothing else. */
export const payBtn =
  "inline-flex items-center justify-center gap-2 rounded-2xl bg-marigold px-5 py-3.5 text-[15px] font-extrabold text-ink transition active:scale-[0.98] hover:bg-marigold-deep disabled:cursor-not-allowed disabled:opacity-60";

export const outlineBtn =
  "inline-flex items-center justify-center gap-2 rounded-2xl border border-line bg-white px-5 py-3 text-[15px] font-bold text-harbor transition active:scale-[0.98] hover:bg-mist disabled:cursor-not-allowed disabled:opacity-60";

export function Spinner({ label }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-muted">
      <Loader2 className="h-5 w-5 animate-spin" />
      {label && <span className="text-sm font-medium">{label}</span>}
    </div>
  );
}

export function Card({ title, action, children, className = "" }: { title?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-3xl bg-white p-5 shadow-[0_1px_2px_rgba(16,34,45,0.05),0_12px_28px_-16px_rgba(16,34,45,0.22)] ${className}`}>
      {(title || action) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          {title && <h2 className="text-[17px] font-extrabold text-ink">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Field({ label, required, hint, children, className = "" }: { label: string; required?: boolean; hint?: string; children: ReactNode; className?: string }) {
  return (
    <label className={`flex flex-col gap-1.5 ${className}`}>
      <span className="text-sm font-semibold text-ink">
        {label} {required && <span className="text-coral">*</span>}
      </span>
      {children}
      {hint && <span className="text-xs text-muted">{hint}</span>}
    </label>
  );
}

/** Read-only label/value pair. */
export function Info({ label, value }: { label: string; value?: ReactNode }) {
  return (
    <div>
      <dt className="text-[13px] text-muted">{label}</dt>
      <dd className="mt-0.5 break-words text-[15px] font-semibold text-ink">{value || value === 0 ? value : "—"}</dd>
    </div>
  );
}

const TONES: Record<string, { pill: string; dot: string }> = {
  paid: { pill: "bg-leaf-soft text-leaf", dot: "bg-leaf" },
  approved: { pill: "bg-leaf-soft text-leaf", dot: "bg-leaf" },
  partial: { pill: "bg-marigold-soft text-[#8a5a00]", dot: "bg-marigold-deep" },
  pending: { pill: "bg-marigold-soft text-[#8a5a00]", dot: "bg-marigold-deep" },
  present: { pill: "bg-leaf-soft text-leaf", dot: "bg-leaf" },
  absent: { pill: "bg-coral-soft text-coral", dot: "bg-coral" },
  leave: { pill: "bg-mist text-muted", dot: "bg-muted" },
  unpaid: { pill: "bg-coral-soft text-coral", dot: "bg-coral" },
  rejected: { pill: "bg-coral-soft text-coral", dot: "bg-coral" },
  failed: { pill: "bg-coral-soft text-coral", dot: "bg-coral" },
};

export function StatusBadge({ status, label }: { status: string; label?: string }) {
  const t = TONES[status] || { pill: "bg-mist text-muted", dot: "bg-muted" };
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold ${t.pill}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${t.dot}`} />
      {label || status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <p className="rounded-2xl bg-mist px-4 py-8 text-center text-sm font-medium text-muted">{children}</p>;
}

export function ErrorBox({ children, onRetry }: { children: ReactNode; onRetry?: () => void }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl bg-coral-soft px-4 py-3 text-sm font-medium text-coral">
      <span>{children}</span>
      {onRetry && (
        <button onClick={onRetry} className="font-extrabold underline">
          Retry
        </button>
      )}
    </div>
  );
}

/** Round progress meter. `value` is 0 to 1. Fills once when it appears. */
export function Ring({ value, size = 132, stroke = 12, tone = "lagoon", children }: { value: number; size?: number; stroke?: number; tone?: "lagoon" | "leaf"; children?: ReactNode }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const id = requestAnimationFrame(() => setShown(Math.min(1, Math.max(0, value))));
    return () => cancelAnimationFrame(id);
  }, [value]);
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#e3ecef" strokeWidth={stroke} />
        <circle
          className="ring-progress"
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={tone === "leaf" ? "#17825a" : "#0a7f8c"}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - shown)}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>
    </div>
  );
}

/** Round avatar: photo or first letter. */
export function Avatar({ src, name, size = 40 }: { src?: string; name?: string; size?: number }) {
  const style = { width: size, height: size };
  // eslint-disable-next-line @next/next/no-img-element
  if (src) return <img src={src} alt="" style={style} className="rounded-full border-2 border-white/40 object-cover" />;
  return (
    <div style={{ ...style, fontSize: size * 0.4 }} className="flex items-center justify-center rounded-full bg-lagoon-soft font-extrabold text-harbor">
      {(name || "S").charAt(0).toUpperCase()}
    </div>
  );
}

/** Yes / no popup, used instead of window.confirm. Esc or a tap outside closes it. */
export function ConfirmDialog({ open, title, children, confirmLabel, cancelLabel, onConfirm, onClose }: { open: boolean; title: string; children: ReactNode; confirmLabel: string; cancelLabel: string; onConfirm: () => void; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (open && !d?.open) d?.showModal();
    if (!open && d?.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      aria-labelledby="confirm-title"
      className="animate-sheetUp m-auto w-[calc(100%-2rem)] max-w-sm rounded-3xl bg-white p-0 text-ink shadow-2xl backdrop:bg-ink/55"
    >
      <div className="p-6 text-center">
        <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-coral-soft text-coral">
          <TriangleAlert className="h-7 w-7" aria-hidden />
        </span>
        <h2 id="confirm-title" className="text-lg font-extrabold">{title}</h2>
        <div className="mt-2 text-sm text-muted">{children}</div>
        <div className="mt-6 grid grid-cols-2 gap-3">
          <button type="button" autoFocus onClick={onClose} className={outlineBtn}>{cancelLabel}</button>
          <button type="button" onClick={onConfirm} className="inline-flex items-center justify-center rounded-2xl bg-coral px-4 py-3 text-[15px] font-bold text-white transition hover:brightness-90 active:scale-[0.98]">{confirmLabel}</button>
        </div>
      </div>
    </dialog>
  );
}
