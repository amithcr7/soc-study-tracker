import { useEffect, useState, type FormEvent } from "react";
import { api } from "./api";
import { FIELDS } from "./fields";
import { ShieldLogo } from "./logo";
import { MasterBadge } from "./master-badge";
import { PACE_LIST, pacePlan, paceSplitText, type StudyPace } from "./study";


export const TOKEN_KEY = "soc-study-token";
export function loadToken(): string | null {
  try { return window.localStorage.getItem(TOKEN_KEY); } catch { return null; }
}
export function saveToken(token: string | null) {
  try {
    if (token) window.localStorage.setItem(TOKEN_KEY, token);
    else window.localStorage.removeItem(TOKEN_KEY);
  } catch { /* private mode */ }
}
export type AuthUser = { id: number; name: string; email: string; createdAt: string; hasRecoveryCode: boolean; avatarId: string; avatarFrame: string; pace: StudyPace; isMaster: boolean; role: "master" | "learner" };

/** Three selectable study-pace cards (1h / 2h / 3+ hours a day). */
export function PacePicker(props: {
  value: StudyPace;
  onChange: (pace: StudyPace) => void;
  disabled?: boolean;
}) {
  return (
    <div className="grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Choose how many hours you can study every day">
      {PACE_LIST.map((plan) => {
        const selected = props.value === plan.pace;
        return (
          <button key={plan.pace} type="button" role="radio" aria-checked={selected}
            aria-label={`${plan.label}. ${paceSplitText(plan)}. ${plan.finishEstimate}.`}
            disabled={props.disabled}
            onClick={() => props.onChange(plan.pace)}
            className={`rounded-2xl px-3.5 py-3 text-left disabled:opacity-60 ${selected ? "bg-[var(--accent)] text-[var(--on-accent)] ring-2 ring-[var(--accent)]" : "bg-[var(--surface-2)] ring-1 ring-[var(--border)]"}`}>
            <span className="block font-bold">{plan.pace === 3 ? "🚀 " : plan.pace === 2 ? "⚖️ " : "🐢 "}{plan.label}</span>
            <span className={`mt-1 block text-[13px] leading-snug ${selected ? "" : "text-[var(--dim)]"}`}>{paceSplitText(plan)}</span>
            <span className={`mt-1 block text-[13px] font-semibold ${selected ? "" : "text-[var(--accent)]"}`}>{plan.finishEstimate}</span>
            <span className={`mt-1 block text-[12px] leading-snug ${selected ? "" : "text-[var(--dim)]"}`}>{plan.blurb}</span>
            {selected && <span className="mt-1.5 block text-[13px] font-bold">✓ Selected</span>}
          </button>
        );
      })}
    </div>
  );
}
export type AuthMode = "login" | "register" | "forgot";

const inputCls = "mt-1.5 w-full rounded-xl bg-[var(--surface-2)] px-4 py-3 ring-1 ring-[var(--border)] outline-none focus:ring-2 focus:ring-[var(--accent)]";
const labelCls = "block text-sm font-semibold";

/** Shows a one-time recovery code once, with copy + "I saved it" gate. */
export function RecoveryCodePanel(props: {
  code: string;
  continueLabel: string;
  onContinue: () => void;
}) {
  const [saved, setSaved] = useState(false);
  const [copyMsg, setCopyMsg] = useState("");
  const download = () => {
    const text = `Cyber Sec Academy — my recovery code\n\n${props.code}\n\nKeep this file safe. If you forget your password, use this code on the Forgot password page (or ask for a code by email). The recovery code works only one time; after a reset you get a new code.\n`;
    const url = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "cyber-sec-recovery-code.txt";
    a.click();
    URL.revokeObjectURL(url);
    setCopyMsg("Downloaded ✓ Keep the file somewhere safe, like your notes app or a pen drive.");
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(props.code);
      setCopyMsg("Copied ✓ Now paste it somewhere safe, like your notes app.");
    } catch {
      setCopyMsg("Copy did not work here — press and hold the code to copy it, or write it down on paper.");
    }
  };
  return (
    <div className="mt-5">
      <p className="rounded-xl bg-[var(--surface-2)] px-3.5 py-2.5 text-sm leading-relaxed font-semibold">
        ⚠️ Save this code. If you forget your password, you can reset it with a code sent to your email,
        or with this recovery code. We show this code only one time — we cannot show it again later.
      </p>
      <p aria-label={`Your recovery code is ${props.code}`}
        className="mt-4 rounded-2xl bg-[var(--surface-2)] px-4 py-5 text-center font-mono text-2xl font-bold tracking-widest select-all ring-1 ring-[var(--border)] sm:text-3xl">
        {props.code}
      </p>
      <button type="button" aria-label="Copy recovery code" onClick={copy}
        className="mt-3 w-full rounded-full py-3 font-bold ring-1 ring-[var(--border)]">
        📋 Copy code
      </button>
      <button type="button" aria-label="Download recovery code as a text file" onClick={download}
        className="mt-2 w-full rounded-full py-3 font-bold ring-1 ring-[var(--border)]">
        ⬇️ Download code (text file)
      </button>
      {copyMsg && <p role="status" className="mt-2 text-center text-sm font-semibold text-[var(--dim)]">{copyMsg}</p>}
      <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl bg-[var(--surface-2)] px-3.5 py-3 text-sm font-semibold">
        <input type="checkbox" aria-label="I saved my recovery code" checked={saved}
          onChange={(e) => setSaved(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0" />
        I saved my recovery code in a safe place
      </label>
      <button type="button" disabled={!saved} aria-label={props.continueLabel} onClick={props.onContinue}
        className="mt-4 w-full rounded-full bg-[var(--accent)] py-3.5 font-bold text-[var(--on-accent)] disabled:opacity-50">
        {props.continueLabel}
      </button>
      {!saved && <p className="mt-2 text-center text-[13px] text-[var(--dim)]">Tick the box above to continue.</p>}
    </div>
  );
}

export function AuthPage(props: {
  mode: AuthMode;
  message?: string;
  onModeChange: (mode: AuthMode, message?: string) => void;
  onAuthed: (token: string, user: AuthUser, isNew: boolean) => void;
  onBack: () => void;
}) {
  const isRegister = props.mode === "register";
  const isForgot = props.mode === "forgot";
  const [name, setName] = useState("");
  const [pace, setPace] = useState<StudyPace>(3);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [recoveryCode, setRecoveryCode] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  /* After register / password reset: show the new recovery code once first. */
  const [shownCode, setShownCode] = useState<string | null>(null);
  /* Forgot password: email code (default, two steps) or recovery code. */
  const [forgotMethod, setForgotMethod] = useState<"email" | "recovery">("email");
  const [emailStep, setEmailStep] = useState<"request" | "verify">("request");
  const [emailCode, setEmailCode] = useState("");
  const [notice, setNotice] = useState("");
  const [cooldown, setCooldown] = useState(0);
  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);
  const emailRequestStep = isForgot && forgotMethod === "email" && emailStep === "request";
  const emailVerifyStep = isForgot && forgotMethod === "email" && emailStep === "verify";
  const [pendingAuth, setPendingAuth] = useState<{ token: string; user: AuthUser } | null>(null);

  /* Clear the one-time code panel so the login form can show. The email
     stays filled in for the login screen; secrets typed for the reset go. */
  const clearShownCode = () => {
    setShownCode(null);
    setPendingAuth(null);
    setPassword("");
    setConfirm("");
    setRecoveryCode("");
    setEmailCode("");
    setNotice("");
    setEmailStep("request");
  };
  /* If the mode becomes login while the code panel is up (Continue button,
     top Login button, menu), never leave the panel stuck over the form. */
  useEffect(() => {
    if (props.mode === "login" && shownCode) clearShownCode();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.mode, shownCode]);

  const continueFromRecoveryCode = () => {
    setError("");
    try {
      if (pendingAuth) {
        props.onAuthed(pendingAuth.token, pendingAuth.user, true);
        clearShownCode();
      } else {
        clearShownCode();
        props.onModeChange("login", "✅ Password changed. Login with your new password.");
      }
    } catch {
      setError("Could not open the next screen. Tap Continue again, or tap Login at the top.");
    }
  };

  const sendEmailCode = async () => {
    const res = await api.requestEmailResetCode({ email: email.trim() });
    setNotice(res.message);
    setEmailStep("verify");
    setCooldown(60);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (isRegister && name.trim().length < 2) { setError("Write your name (at least 2 letters)."); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { setError("Write a correct email, like name@example.com."); return; }
    if (isForgot && forgotMethod === "recovery" && recoveryCode.toUpperCase().replace(/[^A-Z0-9]/g, "").length !== 12) {
      setError("Write your recovery code like XXXX-XXXX-XXXX — 12 letters and numbers."); return;
    }
    if (emailVerifyStep && !/^\d{6}$/.test(emailCode.trim())) {
      setError("Type the 6-digit code from your email."); return;
    }
    if (!emailRequestStep && password.length < 8) { setError(isForgot ? "New password must be at least 8 characters." : "Password must be at least 8 characters."); return; }
    if ((isRegister || (isForgot && !emailRequestStep)) && password !== confirm) { setError("Passwords do not match. Type the same password in both boxes."); return; }
    setBusy(true);
    try {
      if (isRegister) {
        const res = await api.register({ name: name.trim(), email: email.trim(), password, pace });
        setPendingAuth({ token: res.token, user: res.user });
        setShownCode(res.recoveryCode);
      } else if (emailRequestStep) {
        await sendEmailCode();
      } else if (emailVerifyStep) {
        const res = await api.resetPasswordWithEmailCode({ email: email.trim(), code: emailCode.trim(), newPassword: password });
        setShownCode(res.recoveryCode);
      } else if (isForgot) {
        const res = await api.resetPasswordWithRecoveryCode({ email: email.trim(), recoveryCode: recoveryCode.trim(), newPassword: password });
        setShownCode(res.recoveryCode);
      } else {
        const res = await api.login({ email: email.trim(), password });
        props.onAuthed(res.token, res.user, false);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Try again.");
    } finally { setBusy(false); }
  };

  const resendEmailCode = async () => {
    setError("");
    setBusy(true);
    try { await sendEmailCode(); }
    catch (err) { setError(err instanceof Error ? err.message : "Something went wrong. Try again."); }
    finally { setBusy(false); }
  };

  return (
    <section className="mx-auto mt-8 w-full max-w-md px-1 pb-14">
      <button type="button" aria-label="Back to course preview" onClick={props.onBack}
        className="rounded-full px-4 py-2 text-sm font-semibold ring-1 ring-[var(--border)]">← Course preview</button>
      <div className="mt-4 rounded-3xl bg-[var(--surface)] p-6 ring-1 ring-[var(--border)]">
        <ShieldLogo className="h-14 w-14 drop-shadow-[0_4px_10px_rgba(8,145,178,0.45)]" />
        <h2 className="mt-4 text-2xl font-bold">
          {shownCode
            ? pendingAuth ? "Save your recovery code" : "Password changed ✅ Save your new recovery code"
            : isRegister ? "Create your account" : isForgot ? "Forgot password?" : "Welcome back"}
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
          {shownCode
            ? pendingAuth
              ? "Your account is ready! One last step before Week 1 — save this code."
              : "Your old recovery code is finished. This new code is for next time — save it, then login with your new password."
            : isRegister
              ? "Free account. Your lessons, XP, badges, streak and boss fights are saved only for you — nobody else can see them."
              : isForgot
                ? forgotMethod === "email"
                  ? emailStep === "request"
                    ? "No problem. Type the email you registered with. We will send a 6-digit code to that email."
                    : "Check your email inbox (and spam folder). Type the 6-digit code and a new password. The code works for 15 minutes and only one time."
                  : "Type the email you registered with, the recovery code you saved, and a new password. The code works only one time — after the reset, you get a new code."
                : "Login to continue your lessons, XP, badges and streak — exactly where you left them."}
        </p>
        {props.message && !shownCode && (
          <p role="status" className="mt-3 rounded-xl bg-[var(--surface-2)] px-3.5 py-2.5 text-sm font-semibold">{props.message}</p>
        )}
        {shownCode && error && (
          <p role="alert" className="mt-3 rounded-xl bg-[var(--surface-2)] px-3.5 py-2.5 text-sm font-semibold text-[var(--red)]">{error}</p>
        )}
        {shownCode ? (
          <RecoveryCodePanel
            code={shownCode}
            continueLabel={pendingAuth ? "Continue — start Week 1 🚀" : "Continue — login with new password ▶"}
            onContinue={continueFromRecoveryCode}
          />
        ) : null}
        {!shownCode && (<>
        <form onSubmit={submit} className="mt-5 space-y-4" noValidate>
          {isForgot && (
            <div className="grid grid-cols-2 gap-2" role="group" aria-label="Choose how to reset your password">
              <button type="button" aria-label="Reset with a code sent to my email" aria-pressed={forgotMethod === "email"}
                onClick={() => { setForgotMethod("email"); setError(""); }}
                className={`rounded-full py-2.5 text-sm font-bold ${forgotMethod === "email" ? "bg-[var(--accent)] text-[var(--on-accent)]" : "ring-1 ring-[var(--border)]"}`}>
                📧 Code by email
              </button>
              <button type="button" aria-label="Reset with my saved recovery code" aria-pressed={forgotMethod === "recovery"}
                onClick={() => { setForgotMethod("recovery"); setError(""); }}
                className={`rounded-full py-2.5 text-sm font-bold ${forgotMethod === "recovery" ? "bg-[var(--accent)] text-[var(--on-accent)]" : "ring-1 ring-[var(--border)]"}`}>
                🗝️ Recovery code
              </button>
            </div>
          )}
          {isForgot && forgotMethod === "email" && notice && (
            <p role="status" className="rounded-xl bg-[var(--surface-2)] px-3.5 py-2.5 text-sm font-semibold">📧 {notice}</p>
          )}
          {isRegister && (
            <label className={labelCls}>Your name
              <input {...FIELDS.register.name} aria-label="Your name" autoComplete="name" value={name}
                onChange={(e) => setName(e.target.value)} placeholder="Enter your full name" className={inputCls} />
            </label>
          )}
          <label className={labelCls}>Email
            {isRegister ? (
              <input {...FIELDS.register.email} type="email" aria-label="Email"
                autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com" className={inputCls} />
            ) : isForgot ? (
              <input {...FIELDS.resetPasswordWithRecoveryCode.email} type="email" aria-label="Email"
                autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)}
                placeholder="The email you registered with" className={inputCls} />
            ) : (
              <input {...FIELDS.login.email} type="email" aria-label="Email"
                autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com" className={inputCls} />
            )}
          </label>
          {isForgot && forgotMethod === "recovery" && (
            <label className={labelCls}>Recovery code
              <input {...FIELDS.resetPasswordWithRecoveryCode.recoveryCode} type="text" aria-label="Recovery code"
                autoComplete="off" autoCapitalize="characters" spellCheck={false} value={recoveryCode}
                onChange={(e) => setRecoveryCode(e.target.value)}
                placeholder="XXXX-XXXX-XXXX" className={`${inputCls} font-mono tracking-widest uppercase`} />
              <span className="mt-1 block text-[13px] font-normal text-[var(--dim)]">The code you saved when you registered (or made on your Profile page).</span>
            </label>
          )}
          {emailVerifyStep && (
            <label className={labelCls}>6-digit code from your email
              <input {...FIELDS.resetPasswordWithEmailCode.code} type="text" aria-label="6-digit code from your email"
                autoComplete="one-time-code" spellCheck={false} value={emailCode}
                onChange={(e) => setEmailCode(e.target.value.replace(/[^0-9]/g, "").slice(0, 6))}
                placeholder="123456" className={`${inputCls} text-center font-mono text-2xl tracking-[0.4em]`} />
              <span className="mt-1 block text-[13px] font-normal text-[var(--dim)]">The code works for 15 minutes. Wrong email? Change the email above and send a new code.</span>
            </label>
          )}
          {!emailRequestStep && (
          <label className={labelCls}>{isForgot ? "New password" : "Password"}
            <span className="relative block">
              {isRegister ? (
                <input {...FIELDS.register.password}
                  type={showPassword ? "text" : "password"} aria-label="Password"
                  autoComplete="new-password" value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters" className={`${inputCls} pr-20`} />
              ) : isForgot ? (
                <input {...FIELDS.resetPasswordWithRecoveryCode.newPassword}
                  type={showPassword ? "text" : "password"} aria-label="New password"
                  autoComplete="new-password" value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters" className={`${inputCls} pr-20`} />
              ) : (
                <input {...FIELDS.login.password} autoFocus={!!props.message && !!email}
                  type={showPassword ? "text" : "password"} aria-label="Password"
                  autoComplete="current-password" value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Your password" className={`${inputCls} pr-20`} />
              )}
              <button type="button" aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword((s) => !s)}
                className="absolute top-1/2 right-2 -translate-y-1/2 rounded-full px-3 py-1.5 text-sm font-semibold text-[var(--accent)]">
                {showPassword ? "Hide" : "Show"}
              </button>
            </span>
          </label>
          )}
          {isRegister && (
            <div>
              <p className={labelCls}>How many hours can you study every day?</p>
              <p className="mt-0.5 mb-2 text-[13px] font-normal text-[var(--dim)]">Pick one. You can change it anytime in your Profile. Your daily mission will match your choice.</p>
              <PacePicker value={pace} onChange={setPace} disabled={busy} />
            </div>
          )}
          {(isRegister || (isForgot && !emailRequestStep)) && (
            <label className={labelCls}>{isForgot ? "Type new password again" : "Type password again"}
              <input type={showPassword ? "text" : "password"} aria-label="Confirm password"
                autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)}
                placeholder="Same password again" className={inputCls} />
            </label>
          )}
          {!isRegister && !isForgot && (
            <p className="text-right">
              <button type="button" aria-label="Forgot password? Reset it with an email code or your recovery code"
                onClick={() => { setError(""); setNotice(""); setEmailStep("request"); setForgotMethod("email"); props.onModeChange("forgot"); }}
                className="py-1 text-sm font-bold text-[var(--accent)] underline">
                Forgot password?
              </button>
            </p>
          )}
          {error && <p role="alert" className="rounded-xl bg-[var(--surface-2)] px-3.5 py-2.5 text-sm font-semibold text-[var(--red)]">{error}</p>}
          <button type="submit" disabled={busy}
            aria-label={isRegister ? "Register and start learning" : emailRequestStep ? "Send a 6-digit reset code to my email" : isForgot ? "Reset my password" : "Login and continue learning"}
            className="w-full rounded-full bg-[var(--accent)] py-3.5 font-bold text-[var(--on-accent)] disabled:opacity-60">
            {busy ? "Please wait…" : isRegister ? "Register — start Week 1 🚀" : emailRequestStep ? "Send code to my email 📧" : isForgot ? "Reset my password 🔑" : "Login — continue learning ▶"}
          </button>
          {emailVerifyStep && (
            <p className="text-center text-sm text-[var(--dim)]">
              Did not get the code?{" "}
              <button type="button" disabled={busy || cooldown > 0} aria-label="Send the email code again"
                onClick={resendEmailCode}
                className="font-bold text-[var(--accent)] underline disabled:opacity-50 disabled:no-underline">
                {cooldown > 0 ? `Send again in ${cooldown}s` : "Send code again"}
              </button>
            </p>
          )}
        </form>
        {isRegister && (
          <p className="mt-4 rounded-xl bg-[var(--surface-2)] px-3.5 py-2.5 text-[13px] leading-relaxed text-[var(--dim)]">
            🗝️ After you register, we show a <strong>recovery code</strong> one time. Save or download it —
            if you forget your password, reset it with a code sent to your email, or with that recovery code.
          </p>
        )}
        {isForgot && (
          <p className="mt-4 rounded-xl bg-[var(--surface-2)] px-3.5 py-2.5 text-[13px] leading-relaxed text-[var(--dim)]">
            No access to your email <em>and</em> lost your recovery code? Then the password cannot be reset — keep both safe.
            After a reset, all other devices are logged out for safety, and you get a new recovery code.
          </p>
        )}
        <p className="mt-5 text-center text-sm text-[var(--dim)]">
          {isRegister ? "Already have an account? " : isForgot ? "Remember your password? " : "New here? "}
          <button type="button" aria-label={isRegister || isForgot ? "Go to login page" : "Go to register page"}
            onClick={() => { setError(""); props.onModeChange(isRegister || isForgot ? "login" : "register"); }}
            className="font-bold text-[var(--accent)] underline">
            {isRegister || isForgot ? "Login" : "Register free"}
          </button>
        </p>
        </>)}
      </div>
      <p className="mt-4 px-2 text-center text-[13px] leading-relaxed text-[var(--dim)]">
        🔒 Your password and recovery code are saved only as strong scrambled hashes — never as plain text. Progress saved before accounts existed is not shown to new accounts; everyone starts fresh with their own progress.
      </p>
    </section>
  );
}

export function ProfileTab(props: {
  token: string;
  user: AuthUser;
  xpTotal: number;
  levelLabel: string;
  badgesEarned: number;
  badgesTotal: number;
  lessonsDone: number;
  lessonsTotal: number;
  streak: number;
  onLogout: () => void;
  onDeleted: () => void;
  onNotice: (msg: string) => void;
  onPaceChange?: () => void;
}) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [nextConfirm, setNextConfirm] = useState("");
  const [pwError, setPwError] = useState("");
  const [pwBusy, setPwBusy] = useState(false);
  const [hasCode, setHasCode] = useState(props.user.hasRecoveryCode);
  const [rcPassword, setRcPassword] = useState("");
  const [rcError, setRcError] = useState("");
  const [rcBusy, setRcBusy] = useState(false);
  const [rcNewCode, setRcNewCode] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [pace, setPace] = useState<StudyPace>(props.user.pace ?? 3);
  const [paceBusy, setPaceBusy] = useState(false);
  const [paceError, setPaceError] = useState("");
  const changePace = async (next: StudyPace) => {
    if (next === pace || paceBusy) return;
    const prev = pace;
    setPace(next);
    setPaceError("");
    setPaceBusy(true);
    try {
      await api.setStudyPace({ token: props.token, pace: next });
      props.onNotice(`⏱️ Study pace changed to ${pacePlan(next).label}. Your Today mission now uses ${paceSplitText(pacePlan(next))}.`);
      props.onPaceChange?.();
    } catch (err) {
      setPace(prev);
      setPaceError(err instanceof Error ? err.message : "Could not change pace. Try again.");
    } finally { setPaceBusy(false); }
  };
  const memberSince = new Date(props.user.createdAt).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" });
  const initial = (props.user.name.trim()[0] ?? "?").toUpperCase();

  const changePassword = async (e: FormEvent) => {
    e.preventDefault();
    setPwError("");
    if (!current) { setPwError("Type your current password."); return; }
    if (next.length < 8) { setPwError("New password must be at least 8 characters."); return; }
    if (next !== nextConfirm) { setPwError("New passwords do not match. Type the same password in both boxes."); return; }
    setPwBusy(true);
    try {
      await api.changePassword({ token: props.token, currentPassword: current, newPassword: next });
      setCurrent(""); setNext(""); setNextConfirm("");
      props.onNotice("✅ Password changed. Other devices were logged out for safety.");
    } catch (err) {
      setPwError(err instanceof Error ? err.message : "Could not change password. Try again.");
    } finally { setPwBusy(false); }
  };

  const makeRecoveryCode = async (e: FormEvent) => {
    e.preventDefault();
    setRcError("");
    if (!rcPassword) { setRcError("Type your current password."); return; }
    setRcBusy(true);
    try {
      const res = await api.regenerateRecoveryCode({ token: props.token, currentPassword: rcPassword });
      setRcPassword("");
      setHasCode(true);
      setRcNewCode(res.recoveryCode);
    } catch (err) {
      setRcError(err instanceof Error ? err.message : "Could not make a recovery code. Try again.");
    } finally { setRcBusy(false); }
  };

  const deleteAccount = async (e: FormEvent) => {
    e.preventDefault();
    setDeleteError("");
    if (!deletePassword) { setDeleteError("Type your password to confirm."); return; }
    setDeleteBusy(true);
    try {
      await api.deleteAccount({ token: props.token, password: deletePassword });
      props.onDeleted();
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : "Could not delete account. Try again.");
      setDeleteBusy(false);
    }
  };

  const stats: [string, string][] = [
    ["⭐ Level", props.levelLabel],
    ["XP total", props.xpTotal.toLocaleString()],
    ["🏅 Badges", `${props.badgesEarned}/${props.badgesTotal}`],
    ["📚 Lessons done", `${props.lessonsDone}/${props.lessonsTotal}`],
    ["🔥 Streak", `${props.streak} day${props.streak === 1 ? "" : "s"}`],
    ["⏱️ Study pace", pacePlan(pace).label],
    ["🎂 Member since", memberSince],
  ];

  return (
    <section className="mt-6 space-y-4">
      <div className="rounded-3xl bg-[var(--surface)] p-6 ring-1 ring-[var(--border)]">
        <div className="flex items-center gap-4">
          <span aria-hidden="true" className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-3xl font-bold text-[var(--on-accent)]">{initial}</span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <h2 className="truncate text-2xl font-bold">{props.user.name}</h2>
              <MasterBadge show={props.user.isMaster} />
            </div>
            <p className="truncate text-sm text-[var(--dim)]">{props.user.email}</p>
            <p className="text-sm text-[var(--dim)]">{props.user.isMaster ? "👑 Master ID — site owner account · " : ""}Member since {memberSince}</p>
          </div>
        </div>
        <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {stats.map(([label, value]) => (
            <div key={label} className="rounded-2xl bg-[var(--surface-2)] px-3.5 py-3">
              <dt className="text-xs font-semibold text-[var(--dim)]">{label}</dt>
              <dd className="mt-0.5 font-bold">{value}</dd>
            </div>
          ))}
        </dl>
        <button type="button" aria-label="Logout of your account" onClick={props.onLogout}
          className="mt-5 w-full rounded-full py-3 font-bold ring-1 ring-[var(--border)]">Logout</button>
        <p className="mt-2 text-center text-[13px] text-[var(--dim)]">Your progress stays saved. Login again anytime to continue.</p>
      </div>

      <div className="rounded-3xl bg-[var(--surface)] p-6 ring-1 ring-[var(--border)]">
        <h3 className="text-lg font-bold">⏱️ Study pace</h3>
        <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
          How many hours can you study every day? Your Today mission, timer and daily goal change to match. You can change this anytime — your progress stays safe.
        </p>
        <div className="mt-4">
          <PacePicker value={pace} onChange={changePace} disabled={paceBusy} />
        </div>
        {paceBusy && <p role="status" className="mt-2 text-sm font-semibold text-[var(--dim)]">Saving your pace…</p>}
        {paceError && <p role="alert" className="mt-2 rounded-xl bg-[var(--surface-2)] px-3.5 py-2.5 text-sm font-semibold text-[var(--red)]">{paceError}</p>}
      </div>

      <div className="rounded-3xl bg-[var(--surface)] p-6 ring-1 ring-[var(--border)]">
        <h3 className="text-lg font-bold">🔑 Change password</h3>
        <form onSubmit={changePassword} className="mt-4 space-y-4" noValidate>
          <label className={labelCls}>Current password
            <input {...FIELDS.changePassword.currentPassword} type="password" aria-label="Current password"
              autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} className={inputCls} />
          </label>
          <label className={labelCls}>New password
            <input {...FIELDS.changePassword.newPassword} type="password" aria-label="New password"
              autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)}
              placeholder="At least 8 characters" className={inputCls} />
          </label>
          <label className={labelCls}>Type new password again
            <input type="password" aria-label="Confirm new password" autoComplete="new-password"
              value={nextConfirm} onChange={(e) => setNextConfirm(e.target.value)} className={inputCls} />
          </label>
          {pwError && <p role="alert" className="rounded-xl bg-[var(--surface-2)] px-3.5 py-2.5 text-sm font-semibold text-[var(--red)]">{pwError}</p>}
          <button type="submit" disabled={pwBusy} aria-label="Save new password"
            className="w-full rounded-full bg-[var(--accent)] py-3 font-bold text-[var(--on-accent)] disabled:opacity-60">
            {pwBusy ? "Saving…" : "Save new password"}
          </button>
        </form>
      </div>

      <div className="rounded-3xl bg-[var(--surface)] p-6 ring-1 ring-[var(--border)]">
        <h3 className="text-lg font-bold">🗝️ Recovery code</h3>
        {rcNewCode ? (
          <>
            <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
              Here is your new recovery code. Your old code (if you had one) does not work anymore.
            </p>
            <RecoveryCodePanel code={rcNewCode} continueLabel="Done — I saved my code ✓"
              onContinue={() => { setRcNewCode(null); props.onNotice("🗝️ Recovery code saved. Keep it safe — you can also reset by email code."); }} />
          </>
        ) : (
          <>
            <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
              {hasCode
                ? "You have a recovery code ✅ If you forget your password, reset it with a code sent to your email, or with this recovery code on the “Forgot password?” page. Lost the code? Make a new one here — the old code will stop working."
                : "⚠️ You don't have a recovery code yet. Make one now while you are logged in, as a backup way to reset a forgotten password (email code also works)."}
            </p>
            <form onSubmit={makeRecoveryCode} className="mt-4 space-y-4" noValidate>
              <label className={labelCls}>Your current password
                <input {...FIELDS.regenerateRecoveryCode.currentPassword} type="password" aria-label="Current password to make a recovery code"
                  autoComplete="current-password" value={rcPassword} onChange={(e) => setRcPassword(e.target.value)} className={inputCls} />
              </label>
              {rcError && <p role="alert" className="rounded-xl bg-[var(--surface-2)] px-3.5 py-2.5 text-sm font-semibold text-[var(--red)]">{rcError}</p>}
              <button type="submit" disabled={rcBusy}
                aria-label={hasCode ? "Make a new recovery code" : "Make my recovery code"}
                className="w-full rounded-full bg-[var(--accent)] py-3 font-bold text-[var(--on-accent)] disabled:opacity-60">
                {rcBusy ? "Making…" : hasCode ? "Make a new recovery code" : "Make my recovery code"}
              </button>
            </form>
          </>
        )}
      </div>

      <div className="rounded-3xl bg-[var(--surface)] p-6 ring-1 ring-[var(--red)]">
        <h3 className="text-lg font-bold text-[var(--red)]">Delete my account</h3>
        <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
          This permanently deletes your account and all your progress — lessons, XP, badges, streak, notes, everything. It cannot be undone.
        </p>
        {!deleteOpen ? (
          <button type="button" aria-label="Start deleting my account" onClick={() => setDeleteOpen(true)}
            className="mt-4 rounded-full px-5 py-2.5 font-bold text-[var(--red)] ring-1 ring-[var(--red)]">Delete my account…</button>
        ) : (
          <form onSubmit={deleteAccount} className="mt-4 space-y-3" noValidate>
            <label className={labelCls}>Type your password to confirm
              <input {...FIELDS.deleteAccount.password} type="password" aria-label="Password to confirm account deletion"
                autoComplete="current-password" value={deletePassword} onChange={(e) => setDeletePassword(e.target.value)} className={inputCls} />
            </label>
            {deleteError && <p role="alert" className="rounded-xl bg-[var(--surface-2)] px-3.5 py-2.5 text-sm font-semibold text-[var(--red)]">{deleteError}</p>}
            <div className="flex flex-wrap gap-2">
              <button type="submit" disabled={deleteBusy} aria-label="Yes, permanently delete my account and all progress"
                className="rounded-full bg-[var(--red)] px-5 py-2.5 font-bold text-white disabled:opacity-60">
                {deleteBusy ? "Deleting…" : "Yes, delete everything"}
              </button>
              <button type="button" aria-label="Cancel account deletion" onClick={() => { setDeleteOpen(false); setDeletePassword(""); setDeleteError(""); }}
                className="rounded-full px-5 py-2.5 font-bold ring-1 ring-[var(--border)]">Cancel — keep my account</button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
