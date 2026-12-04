import { useEffect, useState } from "react";
import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import { ArrowLeft, Printer } from "lucide-react";
import { useRequireAuth } from "@/context/PortalContext";
import { Spinner, ErrorBox, primaryBtn, outlineBtn } from "@/components/ui";
import { errMsg, getReceipt, type Receipt } from "@/lib/api";
import { fmtDateTime, money, yearLabel } from "@/lib/format";

export default function ReceiptPage() {
  const router = useRouter();
  const status = useRequireAuth();
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [error, setError] = useState("");

  const id = typeof router.query.id === "string" ? router.query.id : "";

  useEffect(() => {
    if (status !== "authed" || !id) return;
    let alive = true;
    getReceipt(id)
      .then((r) => alive && setReceipt(r))
      .catch((e) => alive && setError(errMsg(e, "Could not load the receipt.")));
    return () => {
      alive = false;
    };
  }, [status, id]);

  if (status !== "authed") return <Spinner label="Loading…" />;

  return (
    <div className="min-h-screen bg-mist px-4 py-6">
      <Head>
        <title>{`${receipt ? `Receipt ${receipt.receiptNo}` : "Receipt"} | Hostel Student Portal`}</title>
      </Head>
      <div className="no-print mx-auto mb-4 flex max-w-2xl items-center justify-between">
        <Link href="/fees" className={outlineBtn}>
          <ArrowLeft className="h-4 w-4" /> Back to fees
        </Link>
        {receipt && (
          <button onClick={() => window.print()} className={primaryBtn}>
            <Printer className="h-4 w-4" /> Print / Save as PDF
          </button>
        )}
      </div>

      {error && (
        <div className="mx-auto max-w-2xl">
          <ErrorBox>{error}</ErrorBox>
        </div>
      )}
      {!receipt && !error && <Spinner label="Loading receipt…" />}

      {receipt && (
        <div className="print-area mx-auto max-w-2xl rounded-3xl bg-white p-8 shadow-[0_12px_28px_-16px_rgba(16,34,45,0.3)]">
          <div className="border-b border-line pb-4 text-center">
            <h1 className="text-xl font-bold text-harbor">{receipt.hostelName || "Hostel"}</h1>
            <p className="text-sm text-muted">Hostel fee payment receipt</p>
          </div>

          <div className="mt-5 flex flex-wrap justify-between gap-2 text-sm">
            <p>
              <span className="text-muted">Receipt no:</span> <span className="font-semibold">{receipt.receiptNo}</span>
            </p>
            <p>
              <span className="text-muted">Date:</span> <span className="font-semibold">{fmtDateTime(receipt.paidAt)}</span>
            </p>
          </div>

          <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
            <Row k="Student" v={receipt.studentName} />
            <Row k="Student ID" v={receipt.studentCode} />
            <Row k="Register no." v={receipt.regNo} />
            <Row k="College" v={receipt.college} />
            <Row k="Programme" v={receipt.program} />
            <Row k="Fee for" v={`${yearLabel(receipt.year)}${receipt.academicYear ? ` (${receipt.academicYear})` : ""}`} />
            <Row k="Fee plan" v={receipt.planName} />
            <Row k="Room option" v={[receipt.category, receipt.sharing].filter(Boolean).join(" · ")} />
          </dl>

          <div className="mt-6 rounded-2xl bg-mist p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-muted">Amount paid</span>
              <span className="text-2xl font-bold text-ink">{money(receipt.amount)}</span>
            </div>
            {receipt.yearTotal != null && (
              <p className="mt-1 text-right text-xs text-muted">Total fee for this year: {money(receipt.yearTotal)}</p>
            )}
          </div>

          <dl className="mt-5 grid grid-cols-1 gap-y-2 text-xs text-muted">
            <Row k="Payment mode" v={receipt.mode} small />
            <Row k="Payment ID" v={receipt.paymentId} small />
            <Row k="Order ID" v={receipt.orderId} small />
          </dl>

          <p className="mt-8 border-t border-line pt-4 text-center text-xs text-muted">This is a computer-generated receipt.</p>
        </div>
      )}
    </div>
  );
}

function Row({ k, v, small }: { k: string; v?: string; small?: boolean }) {
  return (
    <div className={small ? "flex gap-2" : ""}>
      <dt className={small ? "w-28 shrink-0" : "text-xs  text-muted"}>{k}</dt>
      <dd className={small ? "break-all text-ink" : "mt-0.5 break-words font-medium text-ink"}>{v || "—"}</dd>
    </div>
  );
}
