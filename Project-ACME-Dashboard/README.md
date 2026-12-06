# ACME financial dashboard

This educational demonstration follows the Next.js Learn ACME starter and uses synthetic data. Claude and ChatGPT were used for brainstorming and debugging.

- Public homepage and demo sign-in
- Server-checked session on the dashboard, database reads and every mutation
- Persistent MongoDB invoice documents, with validated create, edit and delete
- Dashboard totals generated from the saved invoices

## Start locally

1. Install the pinned dependencies with `pnpm install --frozen-lockfile`.
2. Create a dedicated empty MongoDB database, not a shared workshop database. Set the server-only `MONGODB_URI`, `MONGODB_DB=laurea_acme_demo` and a random `ACME_DEMO_PASSWORD` of at least 12 characters in private `.env.local`. The database name must start with `laurea_acme_`. An example lists the names without secrets. MongoDB creates the invoice, session and login-attempt collections as needed; session and rate-limit records have expiry indexes.
3. Run `pnpm dev --hostname 127.0.0.1`. Use only synthetic customers.
4. For Vercel, add the three variables as server-side project environment variables for the selected targets and redeploy. The MongoDB user needs read/write privileges on this database only, including index creation, and the MongoDB network policy must permit the Vercel deployment to connect. Use Atlas or another approved TLS-enabled MongoDB host. Do not commit credentials or put them in browser-visible variables. Vercel uses HTTPS and the app enables secure session cookies automatically.
5. After `pnpm build`, the local HTTP smoke test can be run with `python3 scripts/smoke.py` against a dedicated empty local MongoDB fixture (`MONGODB_DB=laurea_acme_test`). It restarts only its own app process and requires a loopback MongoDB connection.

The default demo credential is intentionally not embedded in the repository. The owner can share it separately with a reviewer. This is a single shared classroom demonstration, not a multi-tenant invoice system.

Starter source: [Next.js Learn](https://nextjs.org/learn/dashboard-app), [official starter](https://github.com/vercel/next-learn/tree/bb2558441a6673ab76c89914c25018bffa27a2ba/dashboard/starter-example).
