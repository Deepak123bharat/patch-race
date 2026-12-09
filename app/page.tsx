import { useEffect, useState } from "react";
import Arena from "./arena";
import { puzzles } from "./puzzles";
import { project } from "./game";
import { guestSession, type Session } from "./hosting";

export default function Page() {
  const [session, setSession] = useState<Session | null>(window.PATCHRACE_HOSTED ? null : guestSession);
  useEffect(() => {
    if (!window.PATCHRACE_HOSTED) return;
    fetch("/api/session", { cache: "no-store", signal: AbortSignal.timeout(4000) })
      .then(async res => res.ok ? await res.json() as Session : guestSession)
      .then(setSession)
      .catch(() => setSession(guestSession));
  }, []);
  if (!session) return <main className="wrap"><p role="status">Opening PatchRace…</p></main>;
  return <Arena cards={puzzles.map(project)} session={session} />;
}
