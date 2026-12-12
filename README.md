# Outpost

A real-time strategy game for two or more captains. Connect islands, make deals in private, and hold your supply routes when the bell rings. Play in a browser with friends or practice against three bots.

## Start a game

Use Node.js 22.14 or later. Install the build and test tools with npm.

```sh
npm ci
npm start
```

Open [localhost:3000](http://127.0.0.1:3000). Choose **Host game**, enter a duration, and share the room link or six-character code. Everyone joins before the host starts. To test with a second player on one computer, use a separate browser profile or a private window.

For a Raspberry Pi or another machine on a trusted LAN, run this from the project directory.

```sh
HOST=0.0.0.0 PORT=3000 npm start
```

Open `http://<host-LAN-IP>:3000` on the host and your friends' devices. The invite link uses the address you opened, so a link copied from localhost only works on the host itself. Keep the process running. For longer matches use a process supervisor and a persistent `DATA_DIR`.

This is a single-process prototype for trusted groups. Before exposing it publicly, add HTTPS, abuse controls, backups and load tests. Anyone with a room code can join before the match starts. Treat the data directory as private. It stores seat tokens and the latest 150 messages, including direct messages, in plain text. Direct messages are filtered by the server. They are visible to the server operator.

## How to play

- Start with 30 crew in a permanent port. Pick a linked destination on a gold route. Leave at least one crew behind.
- Try sending 11 crew to a light and 8 to a mill. A light starts with 9 defenders and a mill with 6. Capture the mill to open a route to Skyspire.
- A port recruits one crew every 4 pulses, a mill every 6 and a light or Skyspire every 12. Crew counts are visible on your islands and their neighbours. Flights are visible to the sender, recipient and observers who can see both ends.
- Reinforce your own islands or give crew to another captain. Gifts join their team at takeoff. To send from an adjacent friendly island, select it twice or use **Send from here**.
- Arrivals on the same pulse combine by team with any defenders. The largest team retains its lead over the runner-up. A tie leaves the island neutral. Flights cannot be recalled.
- Each bell awards one star per light connected to your port through your islands. Skyspire is worth two. Cut a leader's routes before the next bell. The highest score after 12 bells wins, with shared victories on ties.

## Map controls

Click a linked island, drag from one of your own islands, or use the destination list. Select a distant island to see the shortest route from your holdings and preview the first leg. Each leg needs a separate order. Check the estimate before confirming. It includes visible arrivals and recruitment, so hidden flights or new orders can still surprise you.

| Action          | Control                                      |
| --------------- | -------------------------------------------- |
| Pan             | Drag the water or use the arrow keys         |
| Zoom            | Scroll at the pointer, pinch, or press + / − |
| Fit all islands | F                                            |
| Focus your port | H                                            |
| Cancel an order | Escape                                       |

## Match clock and scale

Choose any whole number of minutes, hours or days. One hour is the multiplayer default. All durations run the same 720 pulses. Each pulse recruits crew, resolves arrivals, scores if due, then lets bots act. Commands take effect at the current pulse, so the last flight must launch by pulse 710.

| Match      | Nominal flight (10 pulses) | Bell interval (60 pulses) |
| ---------- | -------------------------- | ------------------------- |
| 12 minutes | 10 seconds                 | 1 minute                  |
| 1 hour     | 50 seconds                 | 5 minutes                 |
| 24 hours   | 20 minutes                 | 2 hours                   |

The map has one port, one mill and one shared border light per captain, plus Skyspire. There is no fixed seat limit. On large maps use **Find island** or click a captain on the scoreboard to locate their port. The practical limit depends on the host, browser and network. Each player receives a filtered snapshot roughly once a second, so total network traffic grows roughly quadratically with player count. Very short matches leave little time to react.

## Development

```sh
npm run check
npm run serve
```

Run `npm run check` before opening a pull request. It typechecks the client, server and tests, runs lint and formatting checks, executes the Node tests and builds the game. The production TypeScript build only emits server and shared code. Vite bundles the client into `dist/web`.

After a build, install Chromium once with `npx playwright install chromium` and run `npm run test:e2e`. To use local Chrome, run `PW_CHANNEL=chrome npm run test:e2e`. Browser tests use an isolated in-memory server on port 4175. CI runs both suites on pushes and pull requests.

For UI work, keep the game server running on port 3000 and start `npm run dev` in another terminal. Vite proxies the local API and reloads the React client when you edit it. Restart with `npm start` after editing server or shared rules.

### Where code belongs

| Directory                      | Responsibility                                                                                         |
| ------------------------------ | ------------------------------------------------------------------------------------------------------ |
| `server/`                      | Process startup in `index.ts`, HTTP in `http.ts`, rooms and clock in `lobby.ts`, saves in `storage.ts` |
| `server/game.ts`               | Authoritative orders, simulation, bots, scoring and per-player visibility                              |
| `shared/`                      | Protocol types, map generation, timing constants, arrival calculations and route planning              |
| `client/`                      | App entry point, session polling and response validation                                               |
| `client/home/`                 | Home screen, practice setup, invitations and lobby                                                     |
| `client/map/`                  | Map rendering, terrain, camera and input gestures                                                      |
| `client/match/`                | Match screen, orders, route previews, scores, log and chat                                             |
| `client/ui/`, `client/styles/` | Reusable UI and CSS, loaded in cascade order by `client/style.css`                                     |
| `test/`, `test/browser/`       | Node tests with simulated time and Playwright browser tests                                            |

### Contribution rules

- Keep the simulation deterministic. Convert wall time into pulses in the lobby. Put calculations used by both previews and the simulation in `shared/` and test that they agree.
- The client and server can each import shared modules. ESLint blocks direct imports between them, imports from either app into shared code and production imports from tests.
- Keep each TypeScript, JavaScript, CSS and HTML file at **250 lines or fewer**, including comments and blank lines. This includes tests and tooling. Split by responsibility as files grow. The limit lives in `scripts/check-lines.mjs`.
- Run `npm run typecheck` and `npm run lint` for quick feedback. Check indexed reads, narrow unknown input and handle promises explicitly. Lint warnings fail the build checks.
- Run `npm run format` to apply Prettier. Add rule and protocol tests as `test/*.test.ts` and interaction tests as `test/browser/*.spec.ts`.

### Saved games

The default save directory is `./data`. On restart, the first request advances the saved game to the current time, including downtime. Waiting rooms expire an hour after creation. Finished games expire one hour after the last bell. Cleanup runs on API requests. The current tab keeps its seat on refresh, and the browser remembers the most recent room for **Resume**. Starting another game replaces that shortcut. There is no cross-device account recovery or save migration yet.

When changing balance, run the tests and play a short match with friends. Check whether the first contested light, a broken route, and a last-minute comeback all give players meaningful choices.
