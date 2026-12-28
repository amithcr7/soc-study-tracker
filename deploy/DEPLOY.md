# Deploy CyberShield Academy — Render Free + Neon Free Postgres

This folder is a self-contained full-stack version of the CyberShield Academy:
one Render web service (Docker, Bun) serves the React client **and** the API,
and all user data (accounts, progress, XP, badges, Knowledge Check history)
lives in a Neon Postgres database. Total cost: **₹0** on free tiers.

```
Browser ──► Render web service (Docker: oven/bun)
              ├─ GET  /            → built React client (client/dist)
              ├─ POST /api/actions → API (register/login/progress/…)
              └─ GET  /healthz     → health check
                    │
                    ▼  DATABASE_URL (TLS)
              Neon Postgres (free) — all tables auto-created on boot
```

## Step 1 — Create the free Neon database (2 minutes)

1. Go to **https://neon.tech** → **Sign up** (GitHub login is easiest).
2. Click **Create project**. Name: `soc-study-tracker`. Region: pick the one
   closest to you (e.g. AWS ap-southeast-1 Singapore). Postgres version: default.
3. On the project dashboard, find **Connection string**. Choose the
   **Pooled connection** option and copy the full string. It looks like:
   `postgresql://user:password@ep-xxxx-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require`
4. Keep this string private — it is your database password. You will paste it
   into Render in Step 3. Never commit it to GitHub.

You do **not** need to create any tables. The app creates all 22 tables
automatically on first boot (`CREATE TABLE IF NOT EXISTS` / `ADD COLUMN IF NOT EXISTS`, safe every boot).
Certificates, leaderboard, avatars, the daily challenge, the SOC Mission game, the weekly Hackathon Challenge the Pro Hackathon (3-phase SOC loop, `pro_hackathon_results`) and the AI Tutor chatbot need no extra setup (the tutor works offline until you add a free Gemini key, below).

## Step 2 — Put this code on GitHub

Push this folder to a GitHub repository (a new repo, e.g.
`soc-study-tracker-web`, or a folder/branch of your existing repo — Render
needs the `Dockerfile` and `render.yaml` at the repo root it deploys from,
so a dedicated repo with this folder's contents at the root is simplest).

The repo can be **private** — Render connects to private repos fine.

## Step 3 — Create the Render web service (3 minutes)

1. Go to **https://render.com** → **Get Started** → sign up **with GitHub**
   and authorize Render to access the repository from Step 2.
2. In the Render dashboard: **New +** → **Blueprint**.
3. Select your repository. Render reads `render.yaml` and shows one free
   web service named `soc-study-tracker`. Click **Apply**.
   (No Blueprint? Use **New + → Web Service**, pick the repo, choose
   **Docker** runtime and the **Free** instance type instead.)
4. Render asks for the `DATABASE_URL` environment variable (it is marked
   `sync: false` in `render.yaml`, so it is never stored in Git). Paste the
   Neon connection string from Step 1 and save.
5. Click **Create / Deploy**. First build takes a few minutes (Docker image
   + client build). Watch the **Logs** tab — success looks like:
   ```
   Database ready (schema checked).
   CyberShield Academy listening on http://0.0.0.0:10000
   ```
6. Your site is live at **`https://soc-study-tracker.onrender.com`**
   (if that name is taken, Render adds a suffix, e.g.
   `soc-study-tracker-xxxx.onrender.com` — the exact URL is at the top of
   the service page). Open it, register your account, save your recovery
   code, and start Week 1. 🎉

## Free-tier limits (what to expect)

- **Render Free web service:** 512 MB RAM, shared CPU. It **sleeps after
  15 minutes** with no visitors; the next visit takes **~1 minute** to wake
  up (you will see a loading page, then the site). 750 free hours/month —
  enough for one always-used service. No custom domain SSL issues; HTTPS is
  automatic on the `onrender.com` URL.
- **Neon Free:** 0.5 GB storage, compute **scales to zero** when idle and
  wakes in well under a second on the next query. Far more than this app
  needs (each user is a few KB).
- Password hashing (PBKDF2, 600k iterations) takes ~0.3–1 s per login on
  the free CPU. That is normal and intentional (it slows password guessing).

## Updating the site later

`render.yaml` sets `autoDeploy: true`, so **every push to the GitHub repo's
main branch redeploys automatically**. Database tables are only ever added
(`IF NOT EXISTS`), so updates never wipe user data. To change the database,
update `DATABASE_URL` in Render → service → **Environment**.

## Running locally

```bash
bun install
cp .env.example .env   # paste a Neon (or any Postgres) DATABASE_URL
bun run build          # build the React client into client/dist
bun run start          # http://localhost:3000
bun run test           # end-to-end smoke test (embedded Postgres, no setup)
bun run typecheck
```

## Security notes

- Passwords and recovery codes are stored only as salted PBKDF2 hashes
  (600,000 iterations); session tokens are stored hashed with 30-day expiry.
- Repeated wrong logins / reset tries lock for 15 minutes.
- `DATABASE_URL` lives only in Render's environment settings — never in Git.
- Forgot password works two ways: a 6-digit code sent by email (Brevo,
  below; 15-minute expiry, one use, max 5 wrong tries, max 3 codes per
  email per hour, only a salted hash stored) **or** the one-time recovery
  code shown at registration. The email reply is identical whether or not
  the email has an account, so it cannot be used to probe registered emails.
- `BREVO_API_KEY` lives only in Render's environment settings — never in Git.
- `GEMINI_API_KEY` (AI Tutor) lives only in Render's environment settings — never in Git or chat. Tutor questions/answers are not stored; only a per-user daily count (`ai_tutor_usage`, max 30/day) is kept.
- `ADMIN_EMAILS` (optional) is a comma-separated list of owner email(s) shown with the "👑 Master ID" badge in the profile, menu/header and leaderboards. If it is not set, the site owner's account is the Master ID by default. It is a display label only — this site has no admin endpoints, and leaderboards still show names only, never emails.


## Email password reset with Brevo (free, ~5 minutes)

Without this, users who forget their password must use their recovery code.
With it, "Forgot password?" emails them a 6-digit code, like normal websites.
Brevo's free plan sends 300 emails/day — far more than password resets need.

1. Go to **https://www.brevo.com** → **Sign up free** (Google login is
   easiest). No card needed. Brevo may take a short time to approve the
   account for sending.
2. **Verify a sender email:** Brevo dashboard → **Settings → Senders,
   Domains, IPs → Senders → Add a sender**. Enter your name and the email
   address reset emails should come from (your own Gmail works to start).
   Brevo emails you a confirmation link — click it. This exact address
   becomes `BREVO_SENDER_EMAIL`.
3. **Create an API key:** Brevo dashboard → your profile menu → **SMTP &
   API → API Keys → Generate a new API key**. Name it `socshield-academy`
   and copy the key (shown once). This becomes `BREVO_API_KEY`.
4. **Paste both into Render:** Render dashboard → your `socshield-academy`
   service → **Environment** → **Edit** → add:
   - `BREVO_API_KEY` = the key from step 3
   - `BREVO_SENDER_EMAIL` = the verified sender email from step 2

   Click **Save, rebuild, and deploy**. Never paste the API key into Git,
   chat, or code — only into Render's Environment tab.
5. **Test it:** open the site → Login → **Forgot password?** → type your
   account email → **Send code to my email**. The code should arrive within
   a minute (check spam too). Reset with it, then login with the new
   password.

Notes:

- If the two variables are missing, the site says email reset is not set
  up yet and offers the recovery-code method instead — nothing breaks.
- With a free-mail sender (Gmail etc.), Brevo may rewrite the From address
  to an `@brevosend.com` address; that is normal. A custom domain with
  SPF/DKIM authentication (Brevo → Domains) improves inbox delivery later.

## AI Tutor with Google Gemini (free, ~3 minutes)

The floating 🤖 AI Tutor works with **no setup**: without a key it answers
from a built-in offline knowledge base (common SOC topics, simple English)
and shows an "Offline tutor" badge. Add a free Gemini key and it answers
any SOC doubt with real AI ("AI live" badge). If the API ever fails, it
falls back to the offline tutor automatically — nothing breaks.

1. Go to **https://aistudio.google.com** → sign in with a Google account.
2. Click **Get API key** → **Create API key** → copy the key.
3. **Paste it into Render only:** Render dashboard → your
   `socshield-academy` service → **Environment** → **Edit** → add:
   - `GEMINI_API_KEY` = the key from step 2
   - `GEMINI_MODEL` = `gemini-3.8-flash` (optional; change later if Google
     releases a newer flash model)

   Click **Save, rebuild, and deploy**. Never paste the API key into Git,
   chat, or code — only into Render's Environment tab.
4. **Test it:** open the site → login → tap **🤖 AI Tutor** → ask
   "What is SIEM?" The badge should say **✨ AI live**.

Notes:

- Login is required to chat (logged-out visitors see a login prompt), and
  each user gets **30 tutor questions per day** to protect the free quota.
- The tutor is instructed to use very simple English, stay on SOC/cyber/IT
  career topics, and refuse help cheating in live exams/assessments.
- Questions and answers are **not stored** in the database.
