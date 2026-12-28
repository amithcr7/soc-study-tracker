// "👑 Master ID" badge for the site owner's account.
//
// The server decides who the Master ID is (ADMIN_EMAILS env, with the
// owner's account as the default) and sends an `isMaster` / `role` flag in
// the profile and leaderboard payloads. This component only renders that
// flag — there is no email check anywhere in the client. Normal learner
// accounts render nothing.

export function MasterBadge(props: { show?: boolean; className?: string }) {
  if (!props.show) return null;
  return (
    <span
      aria-label="Master ID — site owner account"
      title="Master ID — site owner account"
      className={`inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-400/20 px-2 py-0.5 text-[11px] font-extrabold whitespace-nowrap text-[var(--amber)] ring-1 ring-[var(--amber)] ${props.className ?? ""}`}
    >
      <span aria-hidden="true">👑</span> Master ID
    </span>
  );
}
