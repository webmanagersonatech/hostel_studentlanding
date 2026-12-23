import { useEffect, useState, type FormEvent } from "react";
import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import { BedDouble, Eye, EyeOff, Loader2 } from "lucide-react";
import { usePortal } from "@/context/PortalContext";
import { errMsg, loginStudent } from "@/lib/api";
import { Field, inputClass } from "@/components/ui";

export default function LoginPage() {
  const router = useRouter();
  const { status, signIn } = usePortal();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");

  // Already signed in (valid token in localStorage) -> go straight to the dashboard.
  useEffect(() => {
    if (status === "authed") router.replace("/dashboard");
  }, [status, router]);

  const expired = router.query.expired === "1";

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      setMsg("Enter your username and password.");
      return;
    }
    setLoading(true);
    setMsg("");
    try {
      const { token } = await loginStudent(username, password);
      await signIn(token); // saves the token in localStorage and loads the profile
      router.replace("/dashboard");
    } catch (err) {
      setMsg(errMsg(err, "Login failed. Please try again."));
      setLoading(false);
    }
  };

  return (
    <>
      <Head>
        <title>Sign in | Hostel Student Portal</title>
      </Head>
      <div className="relative flex min-h-screen flex-col bg-harbor md:items-center md:justify-center md:px-4">
        {/* hostel photo under a harbor tint */}
        <div className="absolute inset-0 bg-cover bg-center opacity-30" style={{ backgroundImage: 'url("/images/hero-1.webp")' }} />
        <div className="absolute inset-0 bg-gradient-to-b from-harbor/20 via-harbor/45 to-harbor-deep/70" />

        <div className="relative z-10 flex flex-1 flex-col md:w-full md:max-w-md md:flex-none">
          <div className="px-7 pb-10 pt-[max(3.5rem,env(safe-area-inset-top))] text-white md:pb-6">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-marigold text-ink shadow-lg">
              <BedDouble className="h-7 w-7" />
            </span>
            <h1 className="mt-6 text-[34px] font-extrabold leading-[1.1]">Your hostel,
              <br />in your pocket.</h1>
            <p className="mt-3 max-w-xs text-[15px] text-white/75">Check your fees, pay online and ask for leave. Sign in with the details the hostel office gave you.</p>
          </div>

          <form
            onSubmit={submit}
            noValidate
            className="animate-sheetUp mt-auto space-y-4 rounded-t-[2rem] bg-white px-6 pb-[max(2rem,env(safe-area-inset-bottom))] pt-7 shadow-2xl md:mt-0 md:rounded-[2rem]"
          >
            <h2 className="text-xl font-extrabold text-ink">Sign in</h2>
            {expired && !msg && <p className="rounded-2xl bg-marigold-soft px-4 py-3 text-sm font-medium text-[#8a5a00]">Your session ended. Please sign in again.</p>}
            {msg && (
              <p role="alert" className="rounded-2xl bg-coral-soft px-4 py-3 text-sm font-medium text-coral">
                {msg}
              </p>
            )}

            <Field label="Username">
              <input
                id="username"
                className={inputClass}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                placeholder="e.g. k3m9xqa72bnd"
              />
            </Field>

            <Field label="Password">
              <div className="relative">
                <input
                  id="password"
                  className={`${inputClass} pr-12`}
                  type={show ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  placeholder="Your password"
                />
                <button
                  type="button"
                  onClick={() => setShow((v) => !v)}
                  className="absolute inset-y-0 right-0 flex items-center px-4 text-muted hover:text-ink"
                  aria-label={show ? "Hide password" : "Show password"}
                >
                  {show ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>
            </Field>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-harbor py-3.5 text-[15px] font-extrabold text-white transition active:scale-[0.98] hover:bg-harbor-deep disabled:opacity-60"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {loading ? "Signing in…" : "Sign in"}
            </button>

            <p className="text-center text-sm">
              <Link href="/forgot-password" className="font-semibold text-lagoon hover:underline">Forgot password?</Link>
            </p>
          </form>
        </div>
      </div>
    </>
  );
}
