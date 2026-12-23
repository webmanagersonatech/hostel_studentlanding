import { useState, type FormEvent } from "react";
import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import toast from "react-hot-toast";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { Card, Field, inputClass, primaryBtn } from "@/components/ui";
import { errMsg, resetPassword, sendResetOtp, verifyResetOtp } from "@/lib/api";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [step, setStep] = useState<"email" | "otp" | "password">("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [token, setToken] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const run = async (task: () => Promise<void>) => {
    setBusy(true);
    setError("");
    try {
      await task();
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  const sendOtp = () =>
    run(async () => {
      await sendResetOtp(email);
      setOtp("");
      setStep("otp");
      toast.success("OTP sent to your email.");
    });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (step === "email") {
      if (!email.trim()) return setError("Enter your registered email.");
      return sendOtp();
    }
    if (step === "otp") {
      if (otp.length !== 6) return setError("Enter the 6 digit OTP.");
      return run(async () => {
        const res = await verifyResetOtp(email, otp);
        setToken(res.resetToken);
        setUsername(res.username);
        setStep("password");
      });
    }
    if (password.length < 8) return setError("Password must be at least 8 characters.");
    if (password !== confirm) return setError("The passwords do not match.");
    return run(async () => {
      await resetPassword(token, password, confirm);
      toast.success("Password changed. Sign in now.");
      router.replace("/");
    });
  };

  const type = show ? "text" : "password";

  return (
    <main className="mx-auto max-w-md space-y-4 px-4 py-10">
      <Head>
        <title>Forgot password | Hostel Student Portal</title>
      </Head>
      <h1 className="text-2xl font-extrabold text-ink">Forgot password</h1>
      <Card>
        <form onSubmit={submit} className="space-y-4" noValidate>
          {step === "email" && (
            <Field label="Registered email" required>
              <input key="email" className={inputClass} type="email" autoComplete="email" autoFocus value={email} onChange={(e) => setEmail(e.target.value)} />
            </Field>
          )}
          {step === "otp" && (
            <Field label="OTP" required hint={`Sent to ${email}. Valid for 10 minutes.`}>
              <input key="otp" className={inputClass} inputMode="numeric" autoComplete="one-time-code" autoFocus maxLength={6} value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))} />
            </Field>
          )}
          {step === "password" && (
            <>
              <p className="rounded-2xl bg-mist px-4 py-3 text-sm text-muted">
                Your username is <b className="text-ink">{username}</b>
              </p>
              <Field label="New password" required hint="At least 8 characters.">
                <input key="new" className={inputClass} type={type} autoComplete="new-password" autoFocus maxLength={64} value={password} onChange={(e) => setPassword(e.target.value)} />
              </Field>
              <Field label="Confirm password" required>
                <input className={inputClass} type={type} autoComplete="new-password" maxLength={64} value={confirm} onChange={(e) => setConfirm(e.target.value)} />
              </Field>
              <button type="button" onClick={() => setShow((v) => !v)} className="flex items-center gap-1.5 text-sm text-muted hover:text-ink">
                {show ? <EyeOff size={16} /> : <Eye size={16} />} {show ? "Hide" : "Show"} passwords
              </button>
            </>
          )}
          {error && (
            <p role="alert" className="rounded-2xl bg-coral-soft px-3 py-2 text-sm text-coral">
              {error}
            </p>
          )}
          <button type="submit" disabled={busy} className={`${primaryBtn} w-full`}>
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            {step === "email" ? "Send OTP" : step === "otp" ? "Verify OTP" : "Change password"}
          </button>
          {step === "otp" && (
            <div className="flex justify-between text-sm font-semibold text-lagoon">
              <button type="button" onClick={() => { setStep("email"); setError(""); }}>Change email</button>
              <button type="button" disabled={busy} onClick={sendOtp}>Resend OTP</button>
            </div>
          )}
        </form>
      </Card>
      <p className="text-center text-sm">
        <Link href="/" className="font-semibold text-lagoon">Back to sign in</Link>
      </p>
    </main>
  );
}
