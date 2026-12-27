# AI Invoice & Purchase Order Agent: frontend

User interface for invoices, purchase orders, matching, approvals, analytics and the AI assistant.

**Stack:** React 19, TypeScript, Vite 8, Tailwind CSS 4, Redux Toolkit Query, React Router 7, Recharts

The API is in a separate backend repository and has to run too.

## Setup

You need Node.js 24.

```bash
npm install
cp .env.example .env     # address of the backend, default http://localhost:4100
npm run dev              # http://localhost:5180
```

## Commands

| Command | Purpose |
|---|---|
| `npm run dev` | Development server |
| `npm run build` | Checks the types and builds to `dist/` |
| `npm run preview` | Shows the build |
| `npm run typecheck`, `npm run lint` | Checks |

## Production

- Build: `npm ci && npm run build`, then serve `dist/` as static files.
- Unknown paths must return `index.html`.
- On Vercel, `vercel.json` does this and the next point. Change the backend address there if it moves. No environment variables are needed.
- Forward `/api` to the backend, so both are on the same domain. The app calls `/api/v1`, and the login cookie only works on the same site.

Never put a secret in the frontend. Everything in it is visible in the browser.
