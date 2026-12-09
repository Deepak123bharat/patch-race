# PatchRace

Race to reconstruct a bug fix from a public GitHub pull request. Play as a guest or sign in with GitHub to compete on the featured challenges.

Try it at [https://deepak123bharat.github.io/patch-race/](https://deepak123bharat.github.io/patch-race/) and play as a guest.

| Mode | Progress | Leaderboard |
| --- | --- | --- |
| Guest | Profile, runs and imported challenges stay in this browser's local storage. | Personal scores persist across visits on the same origin and project path. |
| GitHub account | Featured runs follow the account across devices. Imported challenges are practice saved in the current browser. | The public board ranks verified featured scores by total XP, then elapsed time. |

Guest scores stay separate when you sign in. Clearing site data clears local progress. Searching and importing public pull requests contacts GitHub. The grader compares text and never executes submissions. Featured examples and answers are included in the open-source game.

## Run locally

Use Node.js 24 LTS or a newer supported version and install the locked dependencies.

```sh
npm ci
npm test
npm run typecheck
npm run dev
```

Vite serves guest mode. To run the Worker, static site and local D1 together, use these commands from the project root.

```sh
npm run build
npm run db:local
npm run api:dev
```

Open the Wrangler URL. For local sign-in, register a separate GitHub OAuth App with a callback on the local site's origin ending in `/auth/callback`. Set `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` and `SESSION_SECRET` in an ignored `.dev.vars` file. Use a randomly generated session signing key with at least 32 bytes of entropy. The sign-in button appears when all three values are configured. The test suite exercises the OAuth exchange with a simulated provider and the real ranking SQL against SQLite.

## Deploy on Cloudflare

The Worker serves the built frontend and the API on one origin. Only `dist/` is served as static content. The repository contains the application sources, Worker, schema and migrations.

1. Run `npm run build` and sign into your Cloudflare account with `npx wrangler login`.
2. Copy `wrangler.jsonc` to `wrangler.local.jsonc`. If you already have a local copy, keep its database ID and ensure it includes the current template's assets, rate limiter and capacity settings.
3. Create a database with `npx wrangler d1 create patchrace-db`, or use your existing PatchRace database. Set its ID in the local configuration's single `DB` binding. Apply the migrations and publish the Worker using the local configuration.

```sh
npm run db:remote -- --config wrangler.local.jsonc
npm run api:deploy -- --config wrangler.local.jsonc
```

4. Register a GitHub OAuth App in **Settings → Developer settings → OAuth Apps**. Set its homepage to the published HTTPS origin and its authorization callback to that origin plus `/auth/callback`. The sign-in flow uses the public GitHub ID and login. It requests no repository or email scopes.
5. Set the production values through Wrangler's interactive prompts. Generate a new random session signing key specifically for production.

```sh
npx wrangler secret put GITHUB_CLIENT_ID --config wrangler.local.jsonc
npx wrangler secret put GITHUB_CLIENT_SECRET --config wrangler.local.jsonc
npx wrangler secret put SESSION_SECRET --config wrangler.local.jsonc
```

Visit `/health` to check the ranking schema. Open the site, play as a guest, then sign in and complete a featured challenge. The public board caches results for up to a minute. Sign out through the profile menu to resume your original guest history.

The GitHub access token is used during the callback and discarded. The Worker verifies OAuth state and PKCE, signs a seven-day HTTP-only session cookie and checks the origin of state-changing requests. Production credentials belong in Worker secrets. D1 is accessed through its Worker binding.

## Storage and traffic limits

- The default capacity is **1,000 ranked players**. A slot is allocated when an account starts its first ranked challenge. At capacity, existing ranked players can continue, and guests can still play locally.
- Each account can store one run per featured challenge, currently **12**. D1 stores the GitHub ID and login, challenge key, start/finish times, penalty counters and points. Repeated submissions cannot award points twice. Imported puzzles, answer submissions and guest records are never written by the ranked API.
- The Worker limits ranked requests to **60 per minute per signed-in account per Cloudflare location**. This is a traffic control. The SQL constraints and admission check bound stored rows independently.
- The public board returns the top 100 and caches each supported repository filter. Free-tier row and request allowances still apply. Monitor D1 and Worker usage before increasing `MAX_RANKED_PLAYERS`. Original guest tables from older installations are preserved by the additive migration and excluded from rankings.

[Workers limits](https://developers.cloudflare.com/workers/platform/limits/) · [D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/) · [Rate limiting](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/)

## Static-only hosting

Publish the prebuilt `docs/` directory on any static host for guest play. On GitHub Pages, select **Deploy from a branch → main → /docs**. On Netlify, use `docs` as the publish directory. Static-only deployments keep scores in each browser. A full Cloudflare deployment adds GitHub sign-in and shared rankings.

## License

Original PatchRace code is licensed under the [MIT license](LICENSE). Imported pull-request snippets retain their upstream licensing terms. [Geist font license](public/Geist-LICENSE.txt) · [Frontend dependency notices](public/THIRD-PARTY-NOTICES.txt)
