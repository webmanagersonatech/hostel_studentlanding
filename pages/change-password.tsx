import { useState, type FormEvent } from "react";
import toast from "react-hot-toast";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import PortalShell from "@/components/PortalShell";
import { Card, Field, inputClass, primaryBtn } from "@/components/ui";
import { usePortal } from "@/context/PortalContext";
import { changePassword, errMsg } from "@/lib/api";

export default function ChangePasswordPage() {
  const { replaceToken } = usePortal();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!current) return setError("Enter your current password.");
    if (next.length < 8) return setError("New password must be at least 8 characters.");
    if (next === current) return setError("New password must be different from the current password.");
    if (next !== confirm) return setError("The new passwords do not match.");
    setSaving(true);
    setError("");
    try {
      const token = await changePassword(current, next);
      replaceToken(token); // the old token stops working, so keep the new one in localStorage
      toast.success("Password changed.");
      setCurrent("");
      setNext("");
      setConfirm("");
    } catch (err) {
      setError(errMsg(err, "Could not change the password."));
    } finally {
      setSaving(false);
    }
  };

  const type = show ? "text" : "password";

  return (
    <PortalShell title="Password" subtitle="Keep your account safe">
      <Card title="Change your password" >
        <form onSubmit={submit} className="space-y-4" noValidate>
          <Field label="Current password" required>
            <input className={inputClass} type={type} value={current} onChange={(e) => setCurrent(e.target.value)} autoComplete="current-password" />
          </Field>
          <Field label="New password" required hint="At least 8 characters.">
            <input className={inputClass} type={type} value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" />
          </Field>
          <Field label="Confirm new password" required>
            <input className={inputClass} type={type} value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" />
          </Field>
          <button type="button" onClick={() => setShow((v) => !v)} className="flex items-center gap-1.5 text-sm text-muted hover:text-ink">
            {show ? <EyeOff size={16} /> : <Eye size={16} />} {show ? "Hide" : "Show"} passwords
          </button>
          {error && <p className="rounded-2xl bg-coral-soft px-3 py-2 text-sm text-coral">{error}</p>}
          <button type="submit" disabled={saving} className={primaryBtn}>
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            {saving ? "Saving…" : "Change password"}
          </button>
        </form>
      </Card>
    </PortalShell>
  );
}
