import { BookMarked } from "lucide-react";
export function GitHub() {
  return (
    <svg viewBox="0 0 24 24" width="23" height="23" fill="currentColor" aria-hidden>
      <path d="M12 .7a11.5 11.5 0 0 0-3.63 22.41c.58.1.79-.25.79-.55v-2.14c-3.2.69-3.87-1.36-3.87-1.36-.53-1.33-1.28-1.68-1.28-1.68-1.04-.72.08-.7.08-.7 1.16.08 1.77 1.18 1.77 1.18 1.02 1.76 2.69 1.26 3.35.96.1-.74.4-1.25.73-1.54-2.55-.29-5.24-1.27-5.24-5.69 0-1.26.45-2.29 1.19-3.1-.12-.3-.52-1.47.11-3.05 0 0 .97-.31 3.16 1.18a10.9 10.9 0 0 1 5.76 0c2.2-1.49 3.16-1.18 3.16-1.18.63 1.58.24 2.75.12 3.05.74.81 1.18 1.84 1.18 3.1 0 4.43-2.69 5.39-5.26 5.68.41.36.78 1.06.78 2.14v3.15c0 .31.21.66.8.55A11.5 11.5 0 0 0 12 .7Z" />
    </svg>
  );
}
export function RepoIcon({ repo }: { repo: string }) {
  let draw = null;
  switch (repo.toLowerCase()) {
    case "facebook/react":
    case "react/react":
      draw = (
        <svg viewBox="-13 -12 26 24">
          <g fill="none" stroke="#00b5df" strokeWidth="1.1">
            {[0, 60, 120].map((d) => (
              <ellipse key={d} rx="11.4" ry="4.45" transform={"rotate(" + d + ")"} />
            ))}
          </g>
          <circle r="2.15" fill="#00b5df" />
        </svg>
      );
      break;
    case "vuejs/core":
      draw = (
        <svg viewBox="0 0 32 32">
          <path d="M0 3h6l10 17L26 3h6L16 30Z" fill="#41b883" />
          <path d="M6 3h6l4 7 4-7h6L16 20Z" fill="#34495e" />
        </svg>
      );
      break;
    case "axios/axios":
      draw = (
        <svg viewBox="0 0 32 32" fill="#6029df">
          <path d="M15 0 4 12h7v17l4-5zM17 32l11-12h-7V3l-4 5z" />
        </svg>
      );
      break;
    case "vercel/next.js":
      draw = (
        <svg viewBox="0 0 32 32">
          <circle cx="16" cy="16" r="15.6" fill="#101014" />
          <path d="M9 23V9h2l16 20M21 9v10" stroke="white" strokeWidth="2.2" fill="none" />
        </svg>
      );
      break;
    case "vitejs/vite":
      draw = (
        <svg viewBox="0 0 32 32">
          <defs>
            <linearGradient id="vite" x1="0" x2=".6" y2="1">
              <stop stopColor="#43dfff" />
              <stop offset="1" stopColor="#9d2aff" />
            </linearGradient>
          </defs>
          <path d="m0 4 16 3L32 4 16 32Z" fill="url(#vite)" />
          <path d="m13 2 11-2-4 10 5-1-12 19 3-12-6 1Z" fill="#ffca21" />
        </svg>
      );
      break;
    case "expressjs/express":
      draw = <b style={{ fontWeight: 400, letterSpacing: -2, fontSize: 25 }}>ex</b>;
      break;
    case "react-hook-form/react-hook-form":
      draw = <BookMarked color="#eb427d" />;
      break;
    default:
      draw = <GitHub />;
  }
  return (
    <span className="repoIcon" aria-hidden>
      {draw}
    </span>
  );
}
export const avatarColors = ["#dcd4ff", "#aff0d2", "#ffceaa", "#b1ddff", "#ffbfcc", "#ffe5a1"];
export function Avatar({ n = 0 }: { n?: number }) {
  return (
    <span className="avatar" style={{ background: avatarColors[n] }}>
      <svg viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden>
        <path fill="#252036" d="M3 2h3v2h4V2h3v3h1v7h-2v2H4v-2H2V5h1z" />
        <path
          fill={["#9870ed", "#22b585", "#fc7528", "#2d93ee", "#f65579", "#f2a817"][n]}
          d="M4 4h1v1h6V4h1v2h1v5h-2v2H5v-2H3V6h1z"
        />
        <path fill="#282139" d="M4 7h8v4H4z" />
        <path fill="#fff" d="M5 8h2v2H5zm4 0h2v2H9z" />
      </svg>
    </span>
  );
}
