# Web application guide

Follow the [shared project instructions](../../AGENTS.md). This directory owns the browser UI and Vite entry point.

| Local detail | Where or how |
| --- | --- |
| Entry points | `index.html` and `src/main.tsx`. |
| Local checks | Run `corepack pnpm dev`, `corepack pnpm typecheck`, and `corepack pnpm build` from the root. |
| Generated artifacts | Vite writes to the ignored `dist/` directory. |
| Constraints | Follow [DESIGN.md](../../DESIGN.md) for UI work. Keep inspection logic in `packages/core` and the default browser workflow offline. Use the [reuse map](../../docs/reference/reuse-map.md) when porting behavior. |
