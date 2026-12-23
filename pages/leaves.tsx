import { useCallback, useEffect, useState, type FormEvent } from "react";
import toast from "react-hot-toast";
import { Loader2, Send, X } from "lucide-react";
import PortalShell from "@/components/PortalShell";
import { Card, ConfirmDialog, EmptyState, ErrorBox, Field, Spinner, StatusBadge, inputClass, primaryBtn } from "@/components/ui";
import { cancelLeave, createLeave, errMsg, listLeaves, type Leave } from "@/lib/api";
import { fmtDate, todayStr } from "@/lib/format";

export default function LeavesPage() {
  const [leaves, setLeaves] = useState<Leave[] | null>(null);
  const [loadError, setLoadError] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [cancelling, setCancelling] = useState("");
  const [toCancel, setToCancel] = useState<Leave | null>(null);

  const load = useCallback(async () => {
    setLoadError("");
    try {
      setLeaves(await listLeaves());
    } catch (e) {
      setLoadError(errMsg(e, "Could not load your leave requests."));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!from) return setFormError("Choose the start date.");
    if (!to) return setFormError("Choose the end date.");
    if (to < from) return setFormError("The end date can’t be before the start date.");
    if (reason.trim().length < 3) return setFormError("Enter the reason for your leave.");
    setSaving(true);
    setFormError("");
    try {
      await createLeave({ from, to, reason: reason.trim() });
      toast.success("Leave request sent.");
      setFrom("");
      setTo("");
      setReason("");
      await load();
    } catch (err) {
      setFormError(errMsg(err, "Could not send the leave request."));
    } finally {
      setSaving(false);
    }
  };

  const cancel = async (l: Leave) => {
    setToCancel(null);
    setCancelling(l.id);
    try {
      await cancelLeave(l.id);
      toast.success("Leave request cancelled.");
      await load();
    } catch (err) {
      toast.error(errMsg(err, "Could not cancel the request."));
      await load();
    } finally {
      setCancelling("");
    }
  };

  const today = todayStr();

  return (
    <PortalShell title="Leave" subtitle="Ask the warden for time away">
      <Card title="Apply for leave">
        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2" noValidate>
          <Field label="From" required>
            <input
              type="date"
              className={inputClass}
              min={today}
              value={from}
              onChange={(e) => {
                setFrom(e.target.value);
                if (to && e.target.value > to) setTo(e.target.value);
              }}
            />
          </Field>
          <Field label="To" required>
            <input type="date" className={inputClass} min={from || today} value={to} onChange={(e) => setTo(e.target.value)} />
          </Field>
          <Field label="Reason" required className="sm:col-span-2" hint={`${reason.length}/500`}>
            <textarea className={inputClass} rows={3} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Why do you need leave? Mention where you will be staying." />
          </Field>
          {formError && <p className="rounded-2xl bg-coral-soft px-3 py-2 text-sm text-coral sm:col-span-2">{formError}</p>}
          <div className="sm:col-span-2">
            <button type="submit" disabled={saving} className={primaryBtn}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              {saving ? "Sending…" : "Send request"}
            </button>
          </div>
        </form>
      </Card>

      <Card title="My requests">
        {loadError ? (
          <ErrorBox onRetry={load}>{loadError}</ErrorBox>
        ) : !leaves ? (
          <Spinner />
        ) : leaves.length === 0 ? (
          <EmptyState>You have not applied for any leave yet.</EmptyState>
        ) : (
          <ul className="divide-y divide-line">
            {leaves.map((l) => (
              <li key={l.id} className="flex flex-col gap-2 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-ink">
                      {fmtDate(l.from)} – {fmtDate(l.to)}
                    </span>
                    <StatusBadge status={l.status} />
                  </div>
                  <p className="break-words text-sm text-muted">{l.reason}</p>
                  {l.parentStatus !== "not_sent" && (
                    <p className="text-sm text-muted">
                      <span className="font-medium">Parent approval:</span>{" "}
                      {l.parentStatus === "pending" ? "Not yet approved" : l.parentStatus === "approved" ? "Approved" : "Rejected"}
                    </p>
                  )}
                  {l.remark && (
                    <p className="text-sm text-muted">
                      <span className="font-medium">Warden’s remark:</span> {l.remark}
                    </p>
                  )}
                  <p className="text-xs text-muted">Requested on {fmtDate(l.createdAt)}</p>
                </div>
                {l.status === "pending" && (
                  <button
                    onClick={() => setToCancel(l)}
                    disabled={cancelling === l.id}
                    className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-2xl border border-coral/30 px-3 py-1.5 text-sm font-semibold text-coral transition hover:bg-coral-soft disabled:opacity-60"
                  >
                    {cancelling === l.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <X className="h-4 w-4" />}
                    Cancel
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>

      <ConfirmDialog
        open={!!toCancel}
        title="Cancel this leave request?"
        confirmLabel="Cancel leave"
        cancelLabel="Keep it"
        onConfirm={() => toCancel && cancel(toCancel)}
        onClose={() => setToCancel(null)}
      >
        {toCancel && `${fmtDate(toCancel.from)} – ${fmtDate(toCancel.to)}`}
      </ConfirmDialog>
    </PortalShell>
  );
}
