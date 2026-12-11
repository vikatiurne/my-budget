# Deploy the API to Vercel

The frontend remains in the existing Vercel project (root directory `web`).
Deploy the Express API as a separate Vercel project using the same Git
repository and root directory `api`. MongoDB remains external.

Vercel documents automatic deployment of Express applications as a single
[Vercel Function](https://vercel.com/docs/frameworks/backend/express). Hobby is
free and has usage limits; functions can still have short cold starts. See the
[Hobby plan limits](https://vercel.com/docs/plans/hobby).

## 1. Check repository secrets before pushing

`api/.env` was tracked by Git. Check that it is no longer tracked:

```sh
git ls-files api/.env
```

If that prints `api/.env`, remove it from the Git index while keeping your
local copy:

```sh
git rm --cached api/.env
```

If the file ever contained real credentials, rotate them. Removing it from the
latest commit does not erase it from Git history.

Commit and push the API changes, including `api/src/index.ts` exporting the
Express app. Do not commit `api/.env` or database credentials.

## 2. Check MongoDB Atlas network access

Vercel Hobby does not provide static egress IPs. If Atlas only allows the
Render service's IP, a Hobby Function cannot use that same IP allowlist. Check
Atlas Network Access before switching. Vercel's [static IP feature](https://vercel.com/docs/networking/static-ips)
is not available on Hobby.

Do not broaden Atlas access without understanding the security tradeoff. If
the current Atlas rule already permits Vercel's outbound connections, keep
MongoDB authentication enabled and use a strong database password. Otherwise,
pause here rather than making the database publicly reachable just to complete
the migration.

## 3. Create the API Vercel project

In Vercel, create a new project from the repository:

1. Select the same Git repository as the frontend.
2. Set **Root Directory** to `api`.
3. Let Vercel detect the Express app from `src/index.ts`; the API exports the
   Express application and does not start its own HTTP listener in this mode.
4. Deploy and note the project's production URL.

## 4. Set API environment variables

In the API project's **Settings → Environment Variables**, set the following
for Production:

- `MONGODB_URL_PUBLIC` — MongoDB connection string; mark it sensitive.
- `CLIENT_URL_PUBLIC`, `CLIENT_URL_PUBLIC_EN`, and `CLIENT_URL_PUBLIC_UK` —
  `https://my-budget-kappa.vercel.app`.
- `CLIENT_URL_LOCAL`, `CLIENT_URL_LOCAL_EN`, and `CLIENT_URL_LOCAL_UK` —
  `http://localhost:3000` only if local browser development is needed.

Use origins only: no `/uk`, `/en`, or trailing slash. Do not set `PORT` for the
Vercel Function.

Redeploy the API after adding or changing environment variables. Check its
health endpoint:

```sh
curl -i https://YOUR-API-PROJECT.vercel.app/health
```

HTTP 200 means the API connected to MongoDB. If it fails, check the API
project's Runtime Logs, the environment variable names, and the Atlas network
access rule.

The expense-list endpoint accepts optional `page` and `limit` query parameters.
It returns the current page as a JSON array and indicates whether another page
exists with the `X-Has-More` response header.

## 5. Point the frontend to the new API

In the existing frontend Vercel project, set
`NEXT_PUBLIC_API_URL` to the API origin, for example
`https://YOUR-API-PROJECT.vercel.app`. Do not add `/api`; Next.js proxies
same-origin `/api/*` requests to this API. This also lets the browser use the
API's HttpOnly session cookie without exposing the API host to client code.
For local frontend development, copy `web/.env.example` to `web/.env.local`.

Redeploy both projects after applying the session and proxy changes. Users
will need to sign in again because the old localStorage-only login is no
longer used. Then test sign-in, sign-out, budget loading, and creating and
deleting an expense. Keep Render available until these production checks pass;
then update or remove the old service.
