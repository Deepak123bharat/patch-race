import { namespace, rankedRequest, type Session } from "./hosting";
import { localRace } from "./browser-game";
import { useEffect, useState, useRef, type ReactNode } from "react";
import {
  ChevronDown,
  CircleHelp,
  CircleCheck,
  Trophy,
  History,
  Swords,
  Search,
  Play,
  Zap,
  X,
  RotateCcw,
  LoaderCircle,
  BookMarked,
  ListFilter,
  Check,
  CircleAlert,
  CodeXml,
  Timer,
  ExternalLink,
  Lightbulb,
  Signal,
  Link2,
} from "lucide-react";
import { key, parseRepo, base, duration, score, visible, type Card, type Run } from "./game";
import { search } from "./importer";
import { GitHub, RepoIcon, Avatar, avatarColors } from "./icons";
type Race = {
  p: ReturnType<typeof visible>;
  r: Run;
  answer?: string;
  why?: string;
  choices?: string[];
  now?: number;
};
type Board = {
  name: string;
  avatar: number;
  xp: number;
  solved: number;
  elapsed: number;
  me: number;
};
type Profile = { name: string; avatar: number };
type ApiState = { runs: Run[]; board: Board[]; profile: Profile; repos: string[] };
const langs: Record<string, string> = {
  JavaScript: "#f1d34b",
  TypeScript: "#3178c6",
  Python: "#3474a5",
  Java: "#bc5825",
  "C#": "#7a44af",
  Rust: "#d67d5e",
  Go: "#2ab5c6",
  Ruby: "#bb3429",
  Vue: "#42b883",
};
const tabs = [
  { name: "Challenges", icon: Swords },
  { name: "Leaderboard", icon: Trophy },
  { name: "My runs", icon: History },
];
const examples = ["facebook/react", "vuejs/core", "axios/axios"];
const empty: ApiState = {
  repos: [],
  runs: [],
  board: [],
  profile: { name: "Player", avatar: 0 },
};
type Replies = {
  state: ApiState;
  profile: Profile;
  start: Race;
  hint: Pick<Race, "r" | "choices">;
  submit: Pick<Race, "r" | "answer" | "why">;
};
function errorText(err: unknown) {
  return err instanceof Error ? err.message : "Something went wrong. Try again.";
}
function Select({
  label,
  value,
  options,
  onChange,
  icon,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (v: string) => void;
  icon: ReactNode;
}) {
  return (
    <label className="select">
      {icon}
      <span>{value || label}</span>
      <ChevronDown size={15} />
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">{label}</option>
        {options.map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
    </label>
  );
}
function Level({ level }: { level: string }) {
  return (
    <span className={"level " + level}>
      <span className="levels">
        <i />
        <i />
        <i />
      </span>
      {level}
    </span>
  );
}
function XP({ n }: { n: number }) {
  return (
    <span className="xp">
      <Zap size={16} strokeWidth={2.1} fill="#ffad31" color="#ef8610" />
      {n} XP
    </span>
  );
}
function Modal({
  close,
  children,
  big = false,
}: {
  close: () => void;
  children: ReactNode;
  big?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    let el = ref.current!;
    el.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      el.close();
      document.body.style.overflow = "";
    };
  }, []);
  return (
    <dialog
      className={big ? "big" : ""}
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <section className="dialogBody">
        <button type="button" className="iconBtn close" aria-label="Close" onClick={close}>
          <X size={20} />
        </button>
        {children}
      </section>
    </dialog>
  );
}
function Clock({ start, finish, skew }: { start: number; finish: number | null; skew: number }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!finish) {
      const t = setInterval(() => setNow(Date.now()), 500);
      return () => clearInterval(t);
    }
  }, [finish]);
  return (
    <span className="clock">
      <Timer size={17} />
      {duration((finish ?? now + skew) - start)}
    </span>
  );
}
function Help({ close }: { close: () => void }) {
  return (
    <Modal close={close}>
      <h2>How to play</h2>
      {[
        [
          <Search />,
          "Choose a repository",
          "Paste a public GitHub URL or try a featured challenge. Search merged pull requests by title or bug label. Difficulty for imports is estimated from labels and discussion.",
        ],
        [
          <Timer />,
          "Race the clock",
          "Start a bug to see the code. Your timer keeps running if you leave. Fill in the blank or reveal patch choices for 25 XP. Each miss costs 10 XP.",
        ],
        [
          <CodeXml />,
          "Compare your fix",
          "Featured bugs use simplified examples. Imported challenges match the merged code, ignoring indentation and a trailing semicolon. Equivalent solutions may differ. No code is executed.",
        ],
        [
          <Trophy />,
          "Track your progress",
          "Guests save scores in this browser. Sign in with GitHub to rank on featured challenges. Each counts once. Imported challenges are practice.",
        ],
      ].map(([i, title, d], n) => (
        <div key={n} className="tip">
          <span>{i}</span>
          <div>
            <b>{title}</b>
            <p>{d}</p>
          </div>
        </div>
      ))}
      <button className="primary full" onClick={close}>
        Got it
      </button>
    </Modal>
  );
}
function Player({
  profile,
  close,
  save,
}: {
  profile: Profile;
  close: () => void;
  save: (p: Profile) => void;
}) {
  const [name, setName] = useState(profile.name),
    [avatar, setAvatar] = useState(profile.avatar),
    [err, setErr] = useState(""),
    [pending, setPending] = useState(false);
  return (
    <Modal close={close}>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setPending(true);
          try {
            save(await localRace("profile", { name, avatar }, localStorage, namespace + ":solo") as Profile);
            close();
          } catch (e) {
            setErr(errorText(e));
          } finally {
            setPending(false);
          }
        }}
      >
        <h2>Player profile</h2>
        <p className="muted">
          Your progress and profile are saved in this browser.
        </p>
        <label className="field">
          Display name
          <input required maxLength={22} value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <div className="field">Avatar</div>
        <div className="avatars">
          {avatarColors.map((c, i) => (
            <button
              type="button"
              key={c}
              aria-label={"Avatar " + (i + 1)}
              aria-pressed={avatar === i}
              onClick={() => setAvatar(i)}
            >
              <Avatar n={i} />
            </button>
          ))}
        </div>
        {err && <p className="error">{err}</p>}
        <button className="primary full" disabled={pending}>
          Save profile
        </button>
      </form>
    </Modal>
  );
}
export default function Arena({ cards, session }: { cards: Card[]; session: Session }) {
  const user = session.user;
  const [publicBoard, setPublicBoard] = useState(Boolean(user));
  const [scoresLoading, setScoresLoading] = useState(false);
  const practiceKey = user ? namespace + ":practice:" + user.id : namespace + ":solo";
  async function play<K extends "start" | "hint" | "submit">(action: K, card: Card, answer = ""): Promise<Replies[K]> {
    const fields = { repo: card.repo, num: card.num, answer };
    if (user && cards.some(featured => key(featured) === key(card))) return rankedRequest<Replies[K]>(action, fields);
    return await localRace(action, fields, localStorage, practiceKey) as Replies[K];
  }
  const [tab, setTab] = useState(0),
    [modal, setModal] = useState(""),
    [state, setState] = useState<ApiState>(empty);
  const [input, setInput] = useState(""),
    [repo, setRepo] = useState(""),
    [error, setError] = useState(""),
    [warning, setWarning] = useState("");
  const [extras, setExtras] = useState<Card[]>([]),
    [page, setPage] = useState(1),
    [until, setUntil] = useState(""),
    [kind, setKind] = useState("Fix in title"),
    [more, setMore] = useState(false);
  const [loading, setLoading] = useState(false),
    [starting, setStarting] = useState(""),
    [busy, setBusy] = useState(false),
    [fatal, setFatal] = useState("");
  const [filter, setFilter] = useState(""),
    [diff, setDiff] = useState(""),
    [lang, setLang] = useState(""),
    [boardRepo, setBoardRepo] = useState("");
  const [race, setRace] = useState<Race | null>(null),
    [answer, setAnswer] = useState(""),
    [msg, setMsg] = useState(""),
    [skew, setSkew] = useState(0);
  const request = useRef(0),
    boardRequest = useRef(0);
  const [copied, setCopied] = useState(""),
    [invited, setInvited] = useState<Card | null>(null);
  async function share(c: Card) {
    const url = new URL(location.pathname, location.origin);
    url.searchParams.set("repo", c.repo);
    url.searchParams.set("pr", String(c.num));
    try {
      await navigator.clipboard.writeText(url.href);
      setCopied("Link copied");
    } catch {
      setCopied(url.href);
    }
  }
  async function refresh(scope = "", showPublic = publicBoard && tab === 1) {
    const id = ++boardRequest.current;
    setScoresLoading(true);
    try {
      const local = await localRace("state", { boardRepo: scope }, localStorage, practiceKey) as ApiState;
      const next = { ...local };
      if (user) {
        const ranked = await rankedRequest<{ runs: Run[] }>("state");
        next.runs = [...ranked.runs, ...local.runs].sort((a,b) => (b.finish ?? b.start) - (a.finish ?? a.start));
        next.profile = { name: user.login, avatar: 0 };
      }
      if (showPublic) {
        const res = await fetch("/api/board?" + new URLSearchParams({ repo: scope }));
        if (!res.ok) throw Error("Couldn’t load public rankings.");
        const { board } = await res.json() as { board: Board[] };
        next.board = board.map(row => ({ ...row, avatar: 0, me: Number(row.name === user?.login) }));
      }
      if (id === boardRequest.current) {
        setState(next);
        setFatal("");
      }
    } catch (e) {
      if (id === boardRequest.current) setFatal(errorText(e));
    } finally {
      if (id === boardRequest.current) setScoresLoading(false);
    }
  }
  useEffect(() => {
    refresh();
    const q = new URLSearchParams(location.search),
      from = parseRepo(q.get("repo") || ""),
      id = Number(q.get("pr"));
    if (q.get("signin") === "failed") {
      setMsg("GitHub sign-in did not finish. You can retry or keep playing as a guest.");
      setModal("signinError");
      history.replaceState(null, "", location.pathname);
    }
    if (from && id > 0 && Number.isSafeInteger(id)) {
      const card = cards.find((c) => c.repo === from && c.num === id);
      setInvited(
        card || {
          repo: from,
          num: id,
          title: "Pull request #" + id,
          level: "Medium",
          lang: "Code",
        },
      );
      setModal("invite");
      history.replaceState(null, "", location.pathname);
    }
  }, []);
  function clear() {
    setFilter("");
    setDiff("");
    setLang("");
  }
  function reset() {
    request.current++;
    setError("");
    setRepo("");
    setInput("");
    setExtras([]);
    setMore(false);
    setLoading(false);
    setWarning("");
    setKind("Fix in title");
    clear();
  }
  function navigate(i: number) {
    setTab(i);
    clear();
    setBoardRepo("");
    if (i === 1 || i === 2) refresh("", i === 1 && publicBoard);
    window.scrollTo(0, 0);
  }
  async function find(value: string, append = false, mode = "Fix in title") {
    const canonical = parseRepo(value);
    if (!canonical) {
      setError("Enter a public repository URL like https://github.com/owner/repo.");
      return;
    }
    const token = ++request.current,
      pg = append ? page : 1,
      cut = append ? until : "",
      k = mode.split(" ")[0].toLowerCase();
    if (!append) {
      setRepo(canonical);
      setExtras([]);
      setMore(false);
      clear();
      setKind(mode);
      setInput("https://github.com/" + canonical);
    }
    setError("");
    setLoading(true);
    setWarning("");
    try {
      const r = await search(canonical, pg, cut, k);
      if (token !== request.current) return;
      setExtras((old) => [...(append ? old : []), ...r.items]);
      setMore(r.more);
      setPage(r.next ? 1 : pg + 1);
      setUntil(r.next || cut);
    } catch (e) {
      if (token === request.current) {
        const m = errorText(e);
        setWarning(
          (m.includes("GitHub") ? m : "Couldn’t reach GitHub right now.") +
            (cards.some((c) => c.repo === canonical)
              ? " Featured challenges are still playable."
              : ""),
        );
      }
    } finally {
      if (token === request.current) setLoading(false);
    }
  }
  async function start(c: Card) {
    if (starting) return;
    setStarting(key(c));
    setMsg("");
    setAnswer("");
    setModal("start");
    setCopied("");
    try {
      const s = await play("start", c);
      setSkew((s.now || Date.now()) - Date.now());
      setRace(s);
      setModal("race");
      refresh();
    } catch (e) {
      setMsg(errorText(e));
      setModal("failed");
    } finally {
      setStarting("");
    }
  }
  function closeRace() {
    setModal("");
    setRace(null);
    refresh();
  }
  async function act(action: "hint" | "submit") {
    if (!race || busy) return;
    setBusy(true);
    setMsg("");
    try {
      const partial = await play(action, race.p, answer);
      setRace({ ...race, ...partial });
      if (action === "submit" && !partial.r.finish)
        setMsg("That doesn’t match the patch. Try again." + " (−10 XP)");
      if (partial.r.finish) refresh();
    } catch (e) {
      setMsg(errorText(e));
    } finally {
      setBusy(false);
    }
  }
  const runs = new Map(state.runs.map((r) => [r.slug, r]));
  const pool =
    tab === 2 ? state.runs : repo ? [...cards.filter((c) => c.repo === repo), ...extras] : cards;
  const unique = pool.filter((c, i) => pool.findIndex((v) => key(c) === key(v)) === i);
  const filtered = unique.filter(
    (c) =>
      (!filter || filter === c.repo) && (!diff || c.level === diff) && (!lang || c.lang === lang),
  );
  const totalXP = state.runs.reduce((a, b) => a + b.points, 0);
  const repos = [...new Set(unique.map((p) => p.repo))].sort();
  const raceActive = race && !race.r.finish;
  const close = () => setModal("");
  return (
    <>
      <header>
        <div className="wrap bar">
          <button
            className="brand"
            onClick={() => {
              navigate(0);
              reset();
            }}
          >
            <img src="./favicon.svg" alt="" />
            PatchRace
          </button>
          <nav>
            {tabs.map(({ name, icon: Icon }, i) => (
              <button
                key={name}
                aria-current={i === tab ? "page" : undefined}
                onClick={() => navigate(i)}
              >
                <Icon size={18} />
                {name}
              </button>
            ))}
          </nav>
          <div className="tools">
            <button className="help" onClick={() => setModal("help")} aria-label="How to play">
              <CircleHelp size={18} />
              <span>How to play</span>
            </button>
            {session.loginEnabled && !user && <a className="start" href="/auth/login">Sign in with GitHub</a>}
            <span className="divider" />
            <button
              className="player"
              aria-label="Player profile"
              onClick={() => setModal("profile")}
            >
              <Avatar n={state.profile.avatar} />
              <ChevronDown size={16} />
            </button>
          </div>
        </div>
      </header>
      <main className="wrap">
        {tab === 0 && (
          <section className="hero">
            <img className="bug" alt="" src="./bug.svg" />
            <div className="heroCopy">
              <h1>
                Race to fix real bugs<span>.</span>
              </h1>
              <p>Turn any public GitHub repo into timed debugging challenges.</p>
              <form
                className="search"
                onSubmit={(e) => {
                  e.preventDefault();
                  find(input);
                }}
              >
                <GitHub />
                <input
                  aria-label="GitHub repository URL"
                  spellCheck={false}
                  autoComplete="off"
                  value={input}
                  onChange={(e) => {
                    setInput(e.target.value);
                    setError("");
                  }}
                  placeholder="Paste a GitHub repository URL"
                />
                {input && (
                  <button
                    className="iconBtn"
                    type="button"
                    aria-label="Clear repository"
                    onClick={reset}
                  >
                    <X size={17} />
                  </button>
                )}
                <button className="primary find">
                  {loading ? <LoaderCircle className="spin" size={18} /> : <Search size={18} />}
                  Find bugs
                </button>
              </form>
              {error ? (
                <div role="alert" className="invalid">
                  {error}
                </div>
              ) : (
                <div className="examples">
                  <span>Try</span>
                  {examples.map((ex) => (
                    <button key={ex} onClick={() => find(ex)}>
                      {ex}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}
        {fatal && (
          <div className="notice">
            {fatal}
            <button onClick={() => refresh(boardRepo)}>Retry</button>
          </div>
        )}
        {tab === 1 ? (
          <section className="subPage">
            <h1>Leaderboard</h1>
            <p className="muted">
              {publicBoard ? "Featured challenges ranked by XP, then total time. Updates within a minute." : "Your scores are saved in this browser."}
            </p>
            {window.PATCHRACE_HOSTED && !user && <div className="boardTools">
              {["My scores", "Public rankings"].map((label, i) => <button key={label} className="secondary" aria-pressed={publicBoard === Boolean(i)} onClick={() => {
                setPublicBoard(Boolean(i)); setBoardRepo(""); refresh("", Boolean(i));
              }}>{label}</button>)}
            </div>}
            <div className="boardTools">
              <Select
                label="All repositories"
                value={boardRepo}
                onChange={(v) => {
                  setBoardRepo(v);
                  refresh(v);
                }}
                options={[
                  ...new Set([
                    ...state.repos,
                    ...cards.map((c) => c.repo),
                    ...(repo ? [repo] : []),
                  ]),
                ].sort()}
                icon={<BookMarked size={16} />}
              />
            </div>
            <div className="panel board">
              <div className="boardRow tableHead">
                <span>Rank</span>
                <span>Player</span>
                <span>Solved</span>
                <span>Total time</span>
                <span>Score</span>
              </div>
              {scoresLoading || fatal ? (
                <p className="blank" role="status">{scoresLoading ? "Loading scores…" : "Scores unavailable."}</p>
              ) : state.board.length === 0 ? (
                <div className="blank">
                  <Trophy />
                  <h3>{publicBoard ? "No ranked scores yet" : "No completed runs yet"}</h3>
                  <p>
                    {publicBoard ? "Sign in and finish a featured challenge to rank." : "Finish a challenge to see your score."}
                  </p>
                  <button className="primary" onClick={() => navigate(0)}>
                    Browse challenges
                  </button>
                </div>
              ) : (
                state.board.map((b, i) => (
                  <div key={i} className={"boardRow " + (b.me ? "me" : "")}>
                    <b>{i + 1}</b>
                    <span className="who">
                      <Avatar n={b.avatar} />
                      {b.name}
                      {!!b.me && <small>You</small>}
                    </span>
                    <span>{b.solved}</span>
                    <span>{duration(b.elapsed)}</span>
                    <XP n={b.xp} />
                  </div>
                ))
              )}
            </div>
          </section>
        ) : (
          <>
            {tab === 2 && (
              <section className="subPage">
                <h1>My runs</h1>
                <p className="muted">
                  {state.runs.filter((r) => r.finish).length} solved ·{" "}
                  {state.runs.filter((r) => !r.finish).length} in progress · {totalXP} XP earned
                </p>
              </section>
            )}
            <section className="sectionTitle">
              <div className="title">
                <h2>{tab === 2 ? "Run history" : repo ? repo : "Challenges"}</h2>
                <span className="count">{filtered.length}</span>
                {repo && tab === 0 && (
                  <button className="iconBtn" aria-label="Show all repositories" onClick={reset}>
                    <X size={17} />
                  </button>
                )}
              </div>
              <div className="filters">
                {repo && tab === 0 ? (
                  <Select
                    label="Fix in title"
                    options={["Bug in title", "Regression in title", "Label bug"]}
                    value={kind === "Fix in title" ? "" : kind}
                    onChange={(v) => find(repo, false, v || "Fix in title")}
                    icon={<ListFilter size={16} />}
                  />
                ) : (
                  <Select
                    label="All repositories"
                    options={repos}
                    value={filter}
                    onChange={setFilter}
                    icon={<BookMarked size={16} />}
                  />
                )}
                <Select
                  label="Difficulty"
                  options={["Easy", "Medium", "Hard"]}
                  value={diff}
                  onChange={setDiff}
                  icon={<Signal size={17} />}
                />
                <Select
                  label="Language"
                  options={[...new Set(unique.map((c) => c.lang))].sort()}
                  value={lang}
                  onChange={setLang}
                  icon={<CodeXml size={17} />}
                />
              </div>
            </section>
            {tab === 0 && warning && (
              <div className="notice">
                <CircleAlert size={18} />
                <span>{warning}</span>
                <button onClick={() => find(repo, false, kind)}>Retry</button>
              </div>
            )}
            {tab === 0 && loading && (
              <div className="loading">
                <LoaderCircle size={18} className="spin" />
                Looking for merged fixes in {repo}…
              </div>
            )}
            <div className="panel">
              <div className="row tableHead">
                <span>Challenge</span>
                <span>Difficulty</span>
                <span>Language</span>
                <span>{tab === 2 ? "Time" : "Reward"}</span>
                <span />
              </div>
              {filtered.map((c) => {
                const run = runs.get(key(c));
                return (
                  <div className="row challenge" key={key(c)}>
                    <div className="first">
                      <RepoIcon repo={c.repo} />
                      <div>
                        <button className="rowTitle" onClick={() => start(c)}>
                          {c.title}
                        </button>
                        <div className="meta">
                          {c.repo}
                          <span>#{c.num}</span>
                        </div>
                      </div>
                    </div>
                    <div>
                      <Level level={c.level} />
                    </div>
                    <span className="language">
                      <i style={{ background: langs[c.lang] || "#8f89bf" }} />
                      {c.lang}
                    </span>
                    {tab === 2 && run ? (
                      <span className="clock">
                        <Timer size={16} />
                        {run.finish ? duration(run.finish - run.start) : "Running"}
                      </span>
                    ) : (
                      <XP n={run?.finish ? run.points : run ? score(c, run) : base(c)} />
                    )}
                    <button
                      className={"start " + (run?.finish ? "solved" : "")}
                      onClick={() => start(c)}
                    >
                      {run?.finish ? (
                        <CircleCheck size={16} />
                      ) : run ? (
                        <RotateCcw size={15} />
                      ) : (
                        <Play size={14} strokeWidth={2.3} fill="currentColor" />
                      )}
                      {run?.finish ? "Solved" : run ? "Resume" : "Start"}
                    </button>
                  </div>
                );
              })}
              {!filtered.length && (
                <div className="blank">
                  {loading && tab === 0 ? (
                    <LoaderCircle className="spin" />
                  ) : (
                    <>
                      <Search />
                      <h3>
                        {tab === 2 && !pool.length
                          ? "No runs yet"
                          : warning && tab === 0 && !pool.length
                            ? "Search unavailable"
                            : "No matching challenges"}
                      </h3>
                      <p>
                        {tab === 2 && !pool.length
                          ? "Start a challenge to track your progress here."
                          : repo && !unique.length
                            ? "Try a different search or browse the featured bugs."
                            : "Try clearing your filters."}
                      </p>
                      <button
                        className="secondary"
                        onClick={() => {
                          if (tab === 2 && !pool.length) navigate(0);
                          else if (repo && !unique.length) reset();
                          else clear();
                        }}
                      >
                        {!unique.length ? "Browse challenges" : "Clear filters"}
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
            {tab === 0 && more && (
              <div className="more">
                <button
                  className="secondary"
                  disabled={loading}
                  onClick={() => find(repo, true, kind)}
                >
                  Load older fixes
                </button>
              </div>
            )}
          </>
        )}
      </main>
      {modal === "help" && <Help close={close} />}
      {modal === "profile" && !user && (
        <Player
          profile={state.profile}
          close={close}
          save={(profile) => {
            setState({ ...state, profile });
            refresh(boardRepo);
          }}
        />
      )}
      {modal === "profile" && user && <Modal close={close}>
        <h2>{user.login}</h2>
        <p className="muted">Featured scores appear on the public leaderboard. Imports are saved as practice in this browser.</p>
        <form action="/auth/logout" method="post"><button className="secondary full">Sign out and play as guest</button></form>
      </Modal>}
      {modal === "signinError" && <Modal close={close}><h2>GitHub sign-in</h2><p>{msg}</p><button className="secondary" onClick={close}>Continue</button></Modal>}
      {modal === "invite" && invited && (
        <Modal close={close}>
          <h2>Race this bug</h2>
          <div className="raceTop">
            <RepoIcon repo={invited.repo} />
            {invited.repo} #{invited.num}
          </div>
          <p className="muted">{invited.title}</p>
          <button className="primary full" onClick={() => start(invited)}>
            Start challenge
          </button>
        </Modal>
      )}
      {modal === "start" && (
        <Modal close={close}>
          <div className="blank">
            <LoaderCircle className="spin" />
            <h3>Loading the patch…</h3>
          </div>
        </Modal>
      )}
      {modal === "failed" && (
        <Modal close={close}>
          <h2>Couldn’t open this bug</h2>
          <p className="muted">{msg}</p>
          <button className="secondary full" onClick={close}>
            Back to challenges
          </button>
        </Modal>
      )}
      {modal === "race" && race && (
        <Modal big close={closeRace}>
          <div className="raceTop">
            <RepoIcon repo={race.p.repo} />
            <span>
              {race.p.repo} #{race.p.num}
            </span>
            <Level level={race.p.level} />
            <button
              className="iconBtn"
              aria-label="Copy challenge link"
              title="Copy challenge link"
              onClick={() => share(race.p)}
            >
              <Link2 size={18} />
              {copied === "Link copied" ? "Copied" : "Copy link"}
            </button>
          </div>
          {copied && copied !== "Link copied" && (
            <input
              aria-label="Challenge link"
              value={copied}
              readOnly
              onFocus={(e) => e.target.select()}
            />
          )}
          <h2>{race.p.title}</h2>
          <div className="hud">
            <Clock start={race.r.start} finish={race.r.finish} skew={skew} />
            <XP n={race.r.finish ? race.r.points : score(race.p, race.r)} />
            <span>
              {race.p.imported ? "Imported practice" : user ? "Ranked challenge" : "Guest practice"}
            </span>
          </div>
          {raceActive ? (
            <p className="task">{race.p.task}</p>
          ) : (
            <div className="win">
              <CircleCheck size={20} />
              Solved · {race.r.points} XP earned
            </div>
          )}
          <div className="code">
            <div>
              <CodeXml size={16} />
              {race.p.file}
            </div>
            <pre>
              {race.p.code.split("____").map((part, i) => (
                <span key={i}>
                  {i > 0 && <mark>{race.answer || answer || "____"}</mark>}
                  {part}
                </span>
              ))}
            </pre>
          </div>
          {raceActive ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                act("submit");
              }}
            >
              <div className="patchLabel">
                <label htmlFor="patch">Your patch</label>
                {!race.choices && (
                  <button
                    type="button"
                    className="hint"
                    disabled={busy}
                    onClick={() => act("hint")}
                  >
                    <Lightbulb size={16} />
                    Show choices (−25 XP)
                  </button>
                )}
              </div>
              {race.choices && (
                <div className="options">
                  {race.choices.map((a, i) => (
                    <button
                      key={i}
                      type="button"
                      className={answer === a ? "picked" : ""}
                      onClick={() => {
                        setAnswer(a);
                        setMsg("");
                      }}
                    >
                      <span>{String.fromCharCode(65 + i)}</span>
                      <code>{a}</code>
                    </button>
                  ))}
                </div>
              )}
              <textarea
                id="patch"
                spellCheck={false}
                placeholder="Type the missing code…"
                value={answer}
                rows={race.p.imported ? 3 : 2}
                onChange={(e) => {
                  setAnswer(e.target.value);
                  setMsg("");
                }}
              />
              {msg && (
                <p className="error" role="alert">
                  {msg}
                </p>
              )}
              <div className="submit">
                <span>Text match only · no code execution</span>
                <button className="primary" disabled={!answer.trim() || busy}>
                  {busy ? <LoaderCircle size={17} className="spin" /> : <Check size={17} />}Submit
                  patch
                </button>
              </div>
            </form>
          ) : (
            <>
              <p className="task">{race.why}</p>
              <div className="submit">
                <a
                  href={"https://github.com/" + race.p.repo + "/pull/" + race.p.num}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <ExternalLink size={16} />
                  View original fix
                </a>
                <button className="primary" onClick={closeRace}>
                  Done
                </button>
              </div>
            </>
          )}
        </Modal>
      )}
    </>
  );
}
