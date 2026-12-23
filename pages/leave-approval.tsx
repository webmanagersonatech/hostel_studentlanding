import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/router";
import Head from "next/head";
import { Loader2 } from "lucide-react";
import { Card, ErrorBox, Info, Spinner, StatusBadge, outlineBtn, primaryBtn } from "@/components/ui";
import { decideParentLeave, errMsg, viewParentLeave, type ParentLeave, type ParentLink } from "@/lib/api";
import { fmtDate } from "@/lib/format";

/**
 * Opened from the parent's mail. No login.
 * Nothing is saved until the button is pressed: mail scanners open links on their own.
 */
export default function LeaveApprovalPage() {
  const { isReady, query } = useRouter();
  const id = String(query.id || "");
  const action = query.action === "approve" ? "approved" : query.action === "reject" ? "rejected" : null;

  const [leave, setLeave] = useState<ParentLeave | null>(null);
  const [loadError, setLoadError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [busy, setBusy] = useState<"approved" | "rejected" | null>(null);

  const load = useCallback(async () => {
    const link: ParentLink = { id };
    setLoadError("");
    try {
      setLeave(await viewParentLeave(link));
    } catch (e) {
      setLoadError(errMsg(e, "Could not load the leave request."));
    }
  }, [id]);

  useEffect(() => {
    if (isReady) load();
  }, [isReady, load]);


  const decide = async (status: "approved" | "rejected") => {
    setBusy(status);
    setSaveError("");
    try {
      setLeave(await decideParentLeave({ id }, status));
    } catch (e) {
      setSaveError(errMsg(e, "Could not save your answer."));
      await load();
    } finally {
      setBusy(null);
    }
  };

  const open = leave?.status === "pending" && leave.parentStatus === "pending";
  // The button the parent pressed in the mail comes first.
  const choices: ("approved" | "rejected")[] = action === "rejected" ? ["rejected", "approved"] : ["approved", "rejected"];

  return (
    <main className="mx-auto max-w-lg space-y-4 px-4 py-10">
      <Head>
        <title>Parent approval</title>
        <meta name="referrer" content="no-referrer" />
      </Head>
      <h1 className="text-2xl font-extrabold text-ink">Parent approval</h1>
      {loadError ? (
        <ErrorBox onRetry={load}>{loadError}</ErrorBox>
      ) : !leave ? (
        <Spinner />
      ) : (
        <Card title="Leave request">
          <dl className="grid grid-cols-2 gap-4">
            <Info label="Student" value={leave.student} />
            <Info label="Register no." value={leave.regNo} />
            <Info label="From" value={fmtDate(leave.from)} />
            <Info label="To" value={fmtDate(leave.to)} />
            <div className="col-span-2">
              <Info label="Reason" value={leave.reason} />
            </div>
            <Info
              label="Parent approval"
              value={<StatusBadge status={leave.parentStatus} label={leave.parentStatus === "approved" ? "Approved" : leave.parentStatus === "rejected" ? "Rejected" : "Not yet approved"} />}
            />
            <Info label="Warden decision" value={<StatusBadge status={leave.status} />} />
          </dl>

          {saveError && <p className="mt-4 rounded-2xl bg-coral-soft px-3 py-2 text-sm text-coral">{saveError}</p>}

          {open ? (
            <div className="mt-6 flex flex-wrap gap-3">
              {choices.map((c, i) => (
                <button key={c} onClick={() => decide(c)} disabled={!!busy} className={i === 0 ? primaryBtn : outlineBtn}>
                  {busy === c && <Loader2 className="h-4 w-4 animate-spin" />}
                  {c === "approved" ? "Confirm approve" : "Confirm reject"}
                </button>
              ))}
            </div>
          ) : (
            <p className="mt-6 text-sm font-medium text-muted">
              {leave.parentStatus === "approved" || leave.parentStatus === "rejected"
                ? "Your answer has been recorded. Thank you."
                : "The warden has already decided this request."}
            </p>
          )}
        </Card>
      )}
    </main>
  );
}
