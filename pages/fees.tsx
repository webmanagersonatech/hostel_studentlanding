import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import toast from "react-hot-toast";
import { CreditCard, Loader2, Receipt as ReceiptIcon, RefreshCw } from "lucide-react";
import PortalShell from "@/components/PortalShell";
import { Card, EmptyState, ErrorBox, Info, Spinner, StatusBadge, inputClass, outlineBtn, payBtn } from "@/components/ui";
import { usePortal } from "@/context/PortalContext";
import { createPayment, errMsg, getFees, syncPayment, verifyPayment, type FeeYear, type FeesData } from "@/lib/api";
import { fmtDateTime, money, yearLabel } from "@/lib/format";
import { loadRazorpay } from "@/lib/razorpay";

export default function FeesPage() {
  const router = useRouter();
  const { profile } = usePortal();
  const [data, setData] = useState<FeesData | null>(null);
  const [error, setError] = useState("");
  const [paying, setPaying] = useState(""); // feeId being paid
  const [checking, setChecking] = useState(false);
  // per-year choice: pay everything or a part
  const [mode, setMode] = useState<Record<string, "full" | "part">>({});
  const [partAmount, setPartAmount] = useState<Record<string, string>>({});
  const autoChecked = useRef(false);

  const load = useCallback(async (): Promise<FeesData | null> => {
    setError("");
    try {
      const d = await getFees();
      setData(d);
      return d;
    } catch (e) {
      setError(errMsg(e, "Could not load your fees."));
      return null;
    }
  }, []);

  // Asks the server (which asks Razorpay) about payments that were started but never confirmed.
  const checkPending = useCallback(
    async (d: FeesData, quiet: boolean) => {
      const orders = d.years.flatMap((y) => y.pending.map((p) => p.orderId));
      if (orders.length === 0) return;
      setChecking(true);
      let confirmed = 0;
      for (const orderId of orders) {
        try {
          const p = await syncPayment(orderId);
          if (p.status === "paid") confirmed += 1;
        } catch (e) {
          if (!quiet) toast.error(errMsg(e, "Could not check the payment status."));
        }
      }
      setChecking(false);
      if (confirmed > 0) {
        toast.success(confirmed === 1 ? "Your payment was confirmed." : `${confirmed} payments were confirmed.`);
        await load();
      } else if (!quiet) {
        toast("No completed payment found for these attempts.");
      }
    },
    [load]
  );

  useEffect(() => {
    load().then((d) => {
      if (d && !autoChecked.current) {
        autoChecked.current = true;
        checkPending(d, true);
      }
    });
  }, [load, checkPending]);

  const pay = async (y: FeeYear) => {
    let amount: number | undefined;
    if (mode[y.feeId] === "part") {
      amount = Number(partAmount[y.feeId]);
      if (!amount || amount < 1) return toast.error("Enter the amount you want to pay.");
      if (amount > y.balance) return toast.error(`Amount cannot be more than the balance (${money(y.balance)}).`);
    }

    setPaying(y.feeId);
    try {
      const ready = await loadRazorpay();
      if (!ready || !window.Razorpay) throw new Error("Could not open the payment window. Check your internet connection and try again.");
      const order = await createPayment(y.feeId, amount);

      const rzp = new window.Razorpay({
        key: order.key,
        amount: order.amount,
        currency: order.currency,
        order_id: order.orderId,
        name: profile?.hostelName || "Hostel fees",
        description: `${yearLabel(y.year)} hostel fee`,
        prefill: order.prefill,
        theme: { color: "#0b3954" },
        handler: async (resp: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => {
          try {
            const p = await verifyPayment(resp);
            toast.success("Payment successful.");
            router.push(`/receipt/${p.id}`);
          } catch (e) {
            toast.error(`${errMsg(e, "Could not confirm the payment.")} If money was deducted, tap “Check payment status”.`, { duration: 8000 });
            await load();
          } finally {
            setPaying("");
          }
        },
        modal: {
          ondismiss: () => {
            setPaying("");
            load();
          },
        },
      });
      rzp.on("payment.failed", (r: any) => {
        toast.error(r?.error?.description || "Payment failed. Please try again.");
      });
      rzp.open();
    } catch (e) {
      toast.error(errMsg(e, "Could not start the payment."));
      setPaying("");
    }
  };

  // A year earlier than the one the student is in now (numeric years only; unknown labels are never flagged).
  const isPrevious = (y: FeeYear) => {
    const cur = Number(data?.currentYear);
    const yr = Number(y.year);
    return Number.isFinite(cur) && Number.isFinite(yr) && cur > 0 && yr > 0 && yr < cur;
  };

  const hasPending = !!data?.years.some((y) => y.pending.length > 0);

  return (
    <PortalShell title="Fees" subtitle="Pay online and keep your receipts">
      {error && <ErrorBox onRetry={load}>{error}</ErrorBox>}
      {!data && !error && <Spinner label="Loading your fees…" />}

      {data && (
        <>
          <div className="grid grid-cols-3 gap-3">
            <SummaryTile label="Total" value={money(data.totals.total)} />
            <SummaryTile label="Paid" value={money(data.totals.paid)} tone="green" />
            <SummaryTile label="Left" value={money(data.totals.balance)} tone={data.totals.balance > 0 ? "red" : "green"} />
          </div>

          {!data.onlinePaymentEnabled && data.totals.balance > 0 && (
            <p className="rounded-2xl bg-marigold-soft px-4 py-3 text-sm font-medium text-[#8a5a00]">
              Online payment is not available right now. Please pay at the hostel office.
            </p>
          )}

          {hasPending && (
            <div className="flex flex-col gap-3 rounded-2xl bg-lagoon-soft px-4 py-3 text-sm text-harbor sm:flex-row sm:items-center sm:justify-between">
              <span className="font-medium">
                A payment you started is not confirmed yet. If money left your account, check its status. If you cancelled it, ignore this.
              </span>
              <button onClick={() => checkPending(data, false)} disabled={checking} className={outlineBtn}>
                {checking ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
                Check payment status
              </button>
            </div>
          )}

          {data.years.length === 0 ? (
            <Card>
              <EmptyState>Your hostel fee structure has not been set yet. Please contact the hostel office.</EmptyState>
            </Card>
          ) : (
            data.years.map((y) => {
              const share = y.total > 0 ? Math.min(100, Math.round((y.paid / y.total) * 100)) : 0;
              const choosingPart = mode[y.feeId] === "part";
              const toPay = choosingPart ? Number(partAmount[y.feeId]) || 0 : y.balance;
              return (
                <Card
                  key={y.feeId}
                  title={yearLabel(y.year)}
                  action={
                    <div className="flex items-center gap-2">
                      {y.year === data.currentYear && <span className="whitespace-nowrap rounded-full bg-harbor px-2.5 py-1 text-xs font-bold text-white">Current</span>}
                      <StatusBadge status={y.status} label={y.status === "paid" ? "Paid" : y.status === "partial" ? "Part paid" : "Unpaid"} />
                    </div>
                  }
                >
                  {y.academicYear && <p className="-mt-2 mb-3 text-sm text-muted">Academic year {y.academicYear}</p>}
                  <div className="grid grid-cols-3 gap-2 text-left">
                    <div>
                      <p className="text-[13px] text-muted">Fee</p>
                      <p className="text-lg font-extrabold text-ink">{money(y.total)}</p>
                    </div>
                    <div>
                      <p className="text-[13px] text-muted">Paid</p>
                      <p className="text-lg font-extrabold text-leaf">{money(y.paid)}</p>
                    </div>
                    <div>
                      <p className="text-[13px] text-muted">Left</p>
                      <p className={`text-lg font-extrabold ${y.balance > 0 ? "text-coral" : "text-leaf"}`}>{money(y.balance)}</p>
                    </div>
                  </div>
                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-mist" role="progressbar" aria-valuenow={share} aria-valuemin={0} aria-valuemax={100} aria-label="Fee paid">
                    <div className={`h-full rounded-full ${y.balance > 0 ? "bg-lagoon" : "bg-leaf"}`} style={{ width: `${share}%` }} />
                  </div>

                  <dl className="mt-4 grid grid-cols-2 gap-3 rounded-2xl bg-mist p-4">
                    <Info label="Fee plan" value={y.planName} />
                    <Info label="Room option" value={[y.category, y.sharing].filter(Boolean).join(" · ")} />
                    <Info label="Accommodation" value={money(y.accommodationFee)} />
                    <Info label="Mess" value={money(y.messFee)} />
                  </dl>

                  {y.balance > 0 && isPrevious(y) && (
                    <p className="mt-4 rounded-2xl bg-marigold-soft px-4 py-3 text-sm font-medium text-[#8a5a00]">
                      This is a previous year’s due of <b>{money(y.balance)}</b>. You can pay it online below.
                    </p>
                  )}

                  {y.balance > 0 && data.onlinePaymentEnabled && (
                    <div className="mt-4 space-y-3">
                      <div className="grid grid-cols-2 gap-1 rounded-2xl bg-mist p-1" role="radiogroup" aria-label="How much to pay">
                        {(["full", "part"] as const).map((m) => {
                          const on = (mode[y.feeId] || "full") === m;
                          return (
                            <button
                              key={m}
                              type="button"
                              role="radio"
                              aria-checked={on}
                              onClick={() => setMode((x) => ({ ...x, [y.feeId]: m }))}
                              className={`rounded-xl py-2.5 text-sm font-bold transition ${on ? "bg-white text-harbor shadow-sm" : "text-muted"}`}
                            >
                              {m === "full" ? `Full ${money(y.balance)}` : "Part payment"}
                            </button>
                          );
                        })}
                      </div>
                      {choosingPart && (
                        <input
                          className={inputClass}
                          type="number"
                          min={1}
                          max={y.balance}
                          step="0.01"
                          inputMode="decimal"
                          placeholder={`Amount, up to ${money(y.balance)}`}
                          aria-label="Amount to pay"
                          value={partAmount[y.feeId] || ""}
                          onChange={(e) => setPartAmount((p) => ({ ...p, [y.feeId]: e.target.value }))}
                        />
                      )}
                      <button onClick={() => pay(y)} disabled={!!paying} className={`${payBtn} w-full`}>
                        {paying === y.feeId ? <Loader2 className="h-4 w-4 animate-spin" /> : <CreditCard className="h-4 w-4" />}
                        {paying === y.feeId ? "Opening payment…" : toPay > 0 ? `Pay ${money(toPay)}` : "Pay online"}
                      </button>
                    </div>
                  )}

                  {y.payments.length > 0 && (
                    <div className="mt-5">
                      <h3 className="mb-2 text-sm font-extrabold text-ink">Payments made</h3>
                      <ul className="divide-y divide-line">
                        {y.payments.map((p) => (
                          <li key={p.id} className="flex items-center justify-between gap-3 py-3">
                            <div className="min-w-0">
                              <p className="font-extrabold text-ink">{money(p.amount)}</p>
                              <p className="truncate text-[13px] text-muted">
                                {fmtDateTime(p.paidAt)} · {p.mode && p.mode !== "online" ? p.mode.toUpperCase() : "Online"}
                              </p>
                              <p className="truncate text-xs text-muted">{p.receiptNo}</p>
                            </div>
                            <Link href={`/receipt/${p.id}`} className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-lagoon-soft px-3 py-2 text-sm font-bold text-harbor">
                              <ReceiptIcon className="h-4 w-4" /> Receipt
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </Card>
              );
            })
          )}
        </>
      )}
    </PortalShell>
  );
}

function SummaryTile({ label, value, tone }: { label: string; value: string; tone?: "green" | "red" }) {
  const color = tone === "green" ? "text-leaf" : tone === "red" ? "text-coral" : "text-ink";
  return (
    <div className="rounded-3xl bg-white p-3.5 shadow-[0_1px_2px_rgba(16,34,45,0.05),0_12px_28px_-16px_rgba(16,34,45,0.22)]">
      <p className="text-[13px] text-muted">{label}</p>
      <p className={`mt-0.5 break-words text-lg font-extrabold leading-tight ${color}`}>{value}</p>
    </div>
  );
}
