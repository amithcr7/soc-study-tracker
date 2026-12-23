import { useState, type FormEvent } from "react";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import type { Actions } from "../../server/src/actions";
import { api } from "./api";

const FIELDS = actionFields<typeof Actions>();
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
export type AuthUser = { id: number; name: string; email: string; createdAt: string };

const inputCls = "mt-1.5 w-full rounded-xl bg-[var(--surface-2)] px-4 py-3 ring-1 ring-[var(--border)] outline-none focus:ring-2 focus:ring-[var(--accent)]";
const labelCls = "block text-sm font-semibold";

export function AuthPage(props: {
  mode: "login" | "register";
  message?: string;
  onModeChange: (mode: "login" | "register") => void;
  onAuthed: (token: string, user: AuthUser, isNew: boolean) => void;
  onBack: () => void;
}) {
  const isRegister = props.mode === "register";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (isRegister && name.trim().length < 2) { setError("Write your name (at least 2 letters)."); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { setError("Write a correct email, like name@example.com."); return; }
    if (password.length < 8) { setError("Password must be at least 8 characters."); return; }
    if (isRegister && password !== confirm) { setError("Passwords do not match. Type the same password in both boxes."); return; }
    setBusy(true);
    try {
      const res = isRegister
        ? await api.register({ name: name.trim(), email: email.trim(), password })
        : await api.login({ email: email.trim(), password });
      props.onAuthed(res.token, res.user, isRegister);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Try again.");
    } finally { setBusy(false); }
  };

  return (
    <section className="mx-auto mt-8 w-full max-w-md px-1 pb-14">
      <button type="button" aria-label="Back to course preview" onClick={props.onBack}
        className="rounded-full px-4 py-2 text-sm font-semibold ring-1 ring-[var(--border)]">← Course preview</button>
      <div className="mt-4 rounded-3xl bg-[var(--surface)] p-6 ring-1 ring-[var(--border)]">
        <div aria-hidden="true" className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--accent)] text-3xl text-[var(--on-accent)]">
          {isRegister ? "🎓" : "👋"}
        </div>
        <h2 className="mt-4 text-2xl font-bold">{isRegister ? "Create your account" : "Welcome back"}</h2>
        <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
          {isRegister
            ? "Free account. Your lessons, XP, badges, streak and boss fights are saved only for you — nobody else can see them."
            : "Login to continue your lessons, XP, badges and streak — exactly where you left them."}
        </p>
        {props.message && (
          <p role="status" className="mt-3 rounded-xl bg-[var(--surface-2)] px-3.5 py-2.5 text-sm font-semibold">{props.message}</p>
        )}
        <form onSubmit={submit} className="mt-5 space-y-4" noValidate>
          {isRegister && (
            <label className={labelCls}>Your name
              <input {...FIELDS.register.name} aria-label="Your name" autoComplete="name" value={name}
                onChange={(e) => setName(e.target.value)} placeholder="e.g. Amith" className={inputCls} />
            </label>
          )}
          <label className={labelCls}>Email
            {isRegister ? (
              <input {...FIELDS.register.email} type="email" aria-label="Email"
                autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com" className={inputCls} />
            ) : (
              <input {...FIELDS.login.email} type="email" aria-label="Email"
                autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com" className={inputCls} />
            )}
          </label>
          <label className={labelCls}>Password
            <span className="relative block">
              {isRegister ? (
                <input {...FIELDS.register.password}
                  type={showPassword ? "text" : "password"} aria-label="Password"
                  autoComplete="new-password" value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters" className={`${inputCls} pr-20`} />
              ) : (
                <input {...FIELDS.login.password}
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
          {isRegister && (
            <label className={labelCls}>Type password again
              <input type={showPassword ? "text" : "password"} aria-label="Confirm password"
                autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)}
                placeholder="Same password again" className={inputCls} />
            </label>
          )}
          {error && <p role="alert" className="rounded-xl bg-[var(--surface-2)] px-3.5 py-2.5 text-sm font-semibold text-[var(--red)]">{error}</p>}
          <button type="submit" disabled={busy}
            aria-label={isRegister ? "Register and start learning" : "Login and continue learning"}
            className="w-full rounded-full bg-[var(--accent)] py-3.5 font-bold text-[var(--on-accent)] disabled:opacity-60">
            {busy ? "Please wait…" : isRegister ? "Register — start Week 1 🚀" : "Login — continue learning ▶"}
          </button>
        </form>
        {isRegister && (
          <p className="mt-4 rounded-xl bg-[var(--surface-2)] px-3.5 py-2.5 text-[13px] leading-relaxed text-[var(--dim)]">
            ⚠️ Use an email you remember and save your password somewhere safe. Password reset by email is not available yet — but you can change your password anytime after login (Profile page).
          </p>
        )}
        <p className="mt-5 text-center text-sm text-[var(--dim)]">
          {isRegister ? "Already have an account? " : "New here? "}
          <button type="button" aria-label={isRegister ? "Go to login page" : "Go to register page"}
            onClick={() => { setError(""); props.onModeChange(isRegister ? "login" : "register"); }}
            className="font-bold text-[var(--accent)] underline">
            {isRegister ? "Login" : "Register free"}
          </button>
        </p>
      </div>
      <p className="mt-4 px-2 text-center text-[13px] leading-relaxed text-[var(--dim)]">
        🔒 Your password is saved only as a strong scrambled hash — never as plain text. Progress saved before accounts existed is not shown to new accounts; everyone starts fresh with their own progress.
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
}) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [nextConfirm, setNextConfirm] = useState("");
  const [pwError, setPwError] = useState("");
  const [pwBusy, setPwBusy] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [deleteBusy, setDeleteBusy] = useState(false);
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
    ["🎂 Member since", memberSince],
  ];

  return (
    <section className="mt-6 space-y-4">
      <div className="rounded-3xl bg-[var(--surface)] p-6 ring-1 ring-[var(--border)]">
        <div className="flex items-center gap-4">
          <span aria-hidden="true" className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-3xl font-bold text-[var(--on-accent)]">{initial}</span>
          <div className="min-w-0">
            <h2 className="truncate text-2xl font-bold">{props.user.name}</h2>
            <p className="truncate text-sm text-[var(--dim)]">{props.user.email}</p>
            <p className="text-sm text-[var(--dim)]">Member since {memberSince}</p>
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
