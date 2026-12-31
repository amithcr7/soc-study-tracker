/* Master ID open access (Amith 2026-12-31): server sends isMaster flag;
   UI then shows no course locks for Master ID. Server enforces the same
   rule; normal students keep sequential locking. */
let masterOpen = false;
export function setMasterOpen(v: boolean) { masterOpen = v; }
export function isMasterOpen(): boolean { return masterOpen; }
export const MASTER_OPEN_NOTE = "👑 Master ID — open access: every course is unlocked for you.";
