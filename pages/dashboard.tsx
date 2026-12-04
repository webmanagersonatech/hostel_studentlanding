import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { BedDouble, CalendarDays, ChevronRight, GraduationCap } from "lucide-react";
import PortalShell from "@/components/PortalShell";
import { Card, ErrorBox, Ring, Spinner, StatusBadge, payBtn, outlineBtn } from "@/components/ui";
import { usePortal } from "@/context/PortalContext";
import { errMsg, getFees, listLeaves, type FeesData, type Leave } from "@/lib/api";
import { fmtDate, money, yearLabel } from "@/lib/format";

export default function DashboardPage() {
  const { profile } = usePortal();
  const [fees, setFees] = useState<FeesData | null>(null);
  const [leaves, setLeaves] = useState<Leave[] | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const [f, l] = await Promise.all([getFees(), listLeaves()]);
      setFees(f);
      setLeaves(l);
    } catch (e) {
      setError(errMsg(e, "Could not load your dashboard."));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const alloc = profile?.allocation;
  const pendingLeaves = (leaves || []).filter((l) => l.status === "pending").length;
  const nextLeave = (leaves || []).find((l) => l.status !== "rejected");

  const t = fees?.totals;
  const hasFees = !!fees && fees.years.length > 0 && !!t;
  const share = hasFees && t!.total > 0 ? t!.paid / t!.total : 0;
  const settled = hasFees && t!.balance <= 0;

  return (
    <PortalShell title={`Hi, ${profile?.firstname || "there"}`}>
      {error && <ErrorBox onRetry={load}>{error}</ErrorBox>}

      {/* The one thing students open the app for: how much is paid and how much is left. */}
      <Card>
        {!fees ? (
          error ? null : <Spinner />
        ) : !hasFees ? (
          <p className="py-2 text-[15px] text-muted">Your fee structure has not been set yet. Please contact the hostel office.</p>
        ) : (
          <div className="flex items-center gap-5">
            <Ring value={share} tone={settled ? "leaf" : "lagoon"}>
              <span className="text-[26px] font-extrabold leading-none text-ink">{Math.round(share * 100)}%</span>
              <span className="mt-1 text-xs font-semibold text-muted">paid</span>
            </Ring>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-muted">{settled ? "All fees paid" : "Left to pay"}</p>
              <p className={`text-[30px] font-extrabold leading-tight ${settled ? "text-leaf" : "text-ink"}`}>{money(t!.balance)}</p>
              <p className="mt-0.5 text-sm text-muted">
                {money(t!.paid)} paid of {money(t!.total)}
              </p>
              <Link href="/fees" className={`${settled ? outlineBtn : payBtn} mt-3 w-full`}>
                {settled ? "View receipts" : "Pay fees"}
              </Link>
            </div>
          </div>
        )}
      </Card>

      <div className="grid grid-cols-2 gap-4">
        <Link href="/profile" className="block rounded-3xl bg-white p-4 shadow-[0_1px_2px_rgba(16,34,45,0.05),0_12px_28px_-16px_rgba(16,34,45,0.22)] transition active:scale-[0.98]">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-lagoon-soft text-lagoon">
            <BedDouble className="h-5 w-5" />
          </span>
          <p className="mt-3 text-sm text-muted">My room</p>
          {alloc ? (
            <>
              <p className="text-[19px] font-extrabold leading-tight text-ink">Room {alloc.room}</p>
              <p className="text-sm text-muted">
                {alloc.block} · Bed {alloc.bedNo}
              </p>
            </>
          ) : (
            <p className="text-[15px] font-bold text-ink">Not allotted yet</p>
          )}
        </Link>

        <Link href="/leaves" className="block rounded-3xl bg-white p-4 shadow-[0_1px_2px_rgba(16,34,45,0.05),0_12px_28px_-16px_rgba(16,34,45,0.22)] transition active:scale-[0.98]">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-lagoon-soft text-lagoon">
            <CalendarDays className="h-5 w-5" />
          </span>
          <p className="mt-3 text-sm text-muted">Leave</p>
          {!leaves ? (
            <p className="text-[15px] font-bold text-ink">…</p>
          ) : pendingLeaves > 0 ? (
            <>
              <p className="text-[19px] font-extrabold leading-tight text-ink">{pendingLeaves} waiting</p>
              <p className="text-sm text-muted">for a decision</p>
            </>
          ) : (
            <>
              <p className="text-[15px] font-bold text-ink">Nothing waiting</p>
              <p className="text-sm text-muted">Tap to apply</p>
            </>
          )}
        </Link>
      </div>

      {nextLeave && (
        <Link href="/leaves" className="flex items-center justify-between gap-3 rounded-3xl bg-white p-4 shadow-[0_1px_2px_rgba(16,34,45,0.05),0_12px_28px_-16px_rgba(16,34,45,0.22)]">
          <div className="min-w-0">
            <p className="text-sm text-muted">Latest leave request</p>
            <p className="font-extrabold text-ink">
              {fmtDate(nextLeave.from).slice(0, 6)} – {fmtDate(nextLeave.to).slice(0, 6)}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <StatusBadge status={nextLeave.status} />
            <ChevronRight className="h-5 w-5 text-muted" />
          </div>
        </Link>
      )}

      <Card title="My course">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-mist text-harbor">
            <GraduationCap className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="font-extrabold text-ink">{profile?.program || "Course not set"}</p>
            <p className="text-sm text-muted">{profile?.college}</p>
            <p className="mt-1 text-sm text-muted">
              {[profile?.year ? yearLabel(profile.year) : "", profile?.academicYear].filter(Boolean).join(" · ")}
            </p>
          </div>
        </div>
      </Card>
    </PortalShell>
  );
}
