# WeatherGuard Admin

A secure, invite-only weather alert service. Users sign in with Google or GitHub, request access, and an admin manually approves them before they start receiving automated weather alerts on Telegram.

**Stack:** NestJS (API) · React + Tailwind (Admin Panel) · MongoDB · `@nestjs/schedule` cron jobs · Telegraf (Telegram Bot)

---

## 1. System Design

### Architecture overview

```
┌─────────────┐      OAuth (Google/GitHub)      ┌──────────────────┐
│   Browser   │ ───────────────────────────────▶ │   NestJS API     │
│ (React App) │ ◀─────────────────────────────── │  /api/auth/*     │
└─────────────┘         JWT in redirect          └────────┬─────────┘
                                                            │
                                          ┌─────────────────┼─────────────────┐
                                          │                 │                 │
                                   ┌──────▼─────┐    ┌──────▼──────┐   ┌──────▼──────┐
                                   │  MongoDB   │    │  Telegraf   │    │  @nestjs/   │
                                   │  (users,   │    │  Bot (long  │    │  schedule   │
                                   │ alert logs)│    │  polling)   │    │  cron jobs  │
                                   └────────────┘    └──────┬──────┘    └─────────────┘
                                                             │
                                                      ┌──────▼──────┐
                                                      │  Telegram   │
                                                      │   Client    │
                                                      └─────────────┘
```

### Module structure (NestJS)

```
api/src/
├── auth/           # OAuth strategies (Google, GitHub), JWT issuing, AuthController
├── users/          # User schema, UsersService (single source of truth for user state)
├── admin/          # AdminController — approve/reject, dashboard stats (AdminGuard-protected)
├── alerts/         # AlertLog schema, AlertsService — cron job + manual trigger
├── telegram/       # TelegramService — bot commands, message sending, approval notifications
├── weather/        # WeatherService — OpenWeatherMap integration with mock fallback
└── common/guards/  # JwtAuthGuard, AdminGuard, OAuth guards
```

Each domain is a self-contained Nest module (`*.module.ts`) that exports only what other modules need (e.g. `UsersModule` exports `UsersService`, not the Mongoose model directly). Controllers stay thin — they only handle HTTP and delegate to services. DTOs/interfaces enforce shape at the API boundary.

### Database schema (MongoDB / Mongoose)

**`users` collection**

| Field | Type | Notes |
|---|---|---|
| `_id` | ObjectId | |
| `name` | string | from OAuth profile |
| `email` | string | from OAuth profile |
| `provider` | enum `'google' \| 'github'` | |
| `providerId` | string | OAuth provider's user ID |
| `avatarUrl` | string? | |
| `status` | enum `'pending' \| 'approved' \| 'rejected'` | **default: `pending`** |
| `isAdmin` | boolean | default `false` |
| `telegramChatId` | string? | set when user links their Telegram |
| `telegramUsername` | string? | |
| `location` | string? | city used for weather lookups |
| `approvedAt` / `approvedBy` | Date? / string? | audit trail |
| `rejectedAt` | Date? | |
| `requestMessage` | string? | optional note from user's access request |
| `alertsEnabled` | boolean | default `true`, lets a user pause alerts |

Indexes: compound unique index on `(provider, providerId)` to prevent duplicate social-login accounts; index on `email`.

**`alertlogs` collection**

| Field | Type | Notes |
|---|---|---|
| `_id` | ObjectId | |
| `userId` | ObjectId (ref `User`) | |
| `type` | enum `'weather' \| 'severe' \| 'approval' \| 'system'` | |
| `message` | string | rendered Telegram message |
| `status` | enum `'sent' \| 'failed' \| 'pending'` | |
| `errorMessage` | string? | |
| `sentAt` | Date? | |
| `weatherData` | object? | raw weather payload for the alert |
| `createdAt` / `updatedAt` | Date | (timestamps) |

Indexes: `(userId, createdAt desc)` for per-user history; `status` for dashboard stat queries.

This is intentionally a two-collection schema. Alerts reference users by ID rather than embedding, since alert history grows unbounded while user records stay small — a classic one-to-many that's cheaper to query and paginate as a separate collection.

---

## 2. Data Flow — How "Approved-Only" Delivery Is Enforced

This is the core invariant of the system: **a user receives zero alerts until an admin explicitly approves them**, and that gate is enforced at the data layer, not just the UI.

1. **Sign-in** — User authenticates via Google/GitHub OAuth (`GET /auth/google` or `/auth/github`). On first login, `UsersService.findOrCreate()` creates a `User` document with `status: 'pending'` by schema default. There is no code path that creates a user with any other status.

2. **Request access** — The user optionally submits a location/message via `POST /auth/request-access`. This does **not** change their status — it only attaches metadata for the admin to review. Status remains `pending`.

3. **Admin review** — `GET /admin/users/pending` (guarded by `JwtAuthGuard` + `AdminGuard`) returns only `status: 'pending'` users. The `AdminGuard` checks `req.user.isAdmin === true`, which is read from the JWT-validated user record fetched from MongoDB on every request (not just trusted from the token), so a stale/forged claim can't grant admin rights.

4. **Approval** — `POST /admin/users/:id/approve` calls `UsersService.approveUser()`, which flips `status` to `'approved'` and stamps `approvedAt`/`approvedBy`. **This single field flip is the entire trust boundary.**

5. **Alert eligibility query** — The scheduled cron job and the manual "Send Alerts Now" admin action both call `UsersService.getApprovedUsersWithTelegram()`:
   ```ts
   this.userModel.find({
     status: UserStatus.APPROVED,   // ← hard filter, not optional
     telegramChatId: { $exists: true, $ne: null },
     alertsEnabled: true,
     isAdmin: false,
   });
   ```
   Every dispatch path (scheduled cron, manual admin trigger, per-user "send now" button) routes through this single query method. There is no alternate code path that sends a Telegram message to a user without first passing this filter — so even if a user manages to link their Telegram chat ID, they receive nothing until `status === 'approved'`.

6. **Telegram delivery** — `TelegramService.sendWeatherAlert()` / `sendApprovalNotification()` push to the user's `telegramChatId`. Every send attempt (success or failure) is written to `alertlogs` for auditability.

**Why this is safe in practice:** because approval eligibility is checked via a single shared service method (`getApprovedUsersWithTelegram`) rather than being duplicated across the cron job, the manual trigger endpoint, and the per-user button, there's exactly one place to audit and one place that could leak the invariant — and it's covered by the `status: APPROVED` filter on every call site.

---

## 3. Setup Instructions

### Prerequisites
- Node.js 18+
- MongoDB (local or [Atlas](https://www.mongodb.com/atlas))
- A [Telegram Bot](https://core.telegram.org/bots#botfather) token from @BotFather
- Google OAuth credentials ([console.cloud.google.com](https://console.cloud.google.com))
- GitHub OAuth App ([github.com/settings/developers](https://github.com/settings/developers))
- (Optional) [OpenWeatherMap](https://openweathermap.org/api) API key — falls back to realistic mock data if omitted

### 1. Clone & install

```bash
git clone https://github.com/<you>/weatherguard-admin.git
cd weatherguard-admin

cd api && npm install
cd ../admin && npm install
```

### 2. Configure environment variables

**`api/.env`** (copy from `api/.env.example`):
```bash
PORT=3001
MONGODB_URI=mongodb://localhost:27017/weatherguard
JWT_SECRET=<generate-a-long-random-string>

GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
# Authorized redirect URI: http://localhost:3001/auth/google/callback

GITHUB_CLIENT_ID=...
GITHUB_CLIENT_SECRET=...
# Authorization callback URL: http://localhost:3001/auth/github/callback

API_URL=http://localhost:3001
FRONTEND_URL=http://localhost:3000

TELEGRAM_BOT_TOKEN=...        # from @BotFather
OPENWEATHER_API_KEY=...       # optional, mock data used if absent

ADMIN_EMAIL=you@example.com   # see "Bootstrapping the first admin" below
```

**`admin/.env`** (copy from `admin/.env.example`):
```bash
VITE_API_URL=http://localhost:3001/api
```

### 3. Bootstrap the first admin

There's no public "become admin" endpoint (by design). After your first login, manually flip your user to admin directly in MongoDB:

```js
// mongosh
use weatherguard
db.users.updateOne({ email: "you@example.com" }, { $set: { isAdmin: true, status: "approved" } })
```

### 4. Run locally

```bash
# Terminal 1 — API
cd api
npm run start:dev

# Terminal 2 — Admin panel
cd admin
npm run dev
```

Visit `http://localhost:3000` → sign in → you'll land on the dashboard (admin) or a "pending approval" screen (regular user).

### 5. Connect Telegram

1. Open Telegram, search for your bot by its `@username`.
2. Send `/start` — the bot replies with your numeric Chat ID.
3. In the web app, go to **My Profile → Link Telegram**, paste the Chat ID.
4. Once an admin approves you, you'll get an instant Telegram notification, and you'll start receiving scheduled weather alerts (cron runs at 8am / 2pm / 8pm daily — see `AlertsService.dispatchScheduledAlerts`).

### 6. Deployment

- **API** → Render / Railway (Node web service). Set the same env vars; update `API_URL` to the deployed URL and the OAuth callback URLs in Google/GitHub console accordingly.
- **Admin** → Vercel (static Vite build). Set `VITE_API_URL` to the deployed API's `/api` path.
- **MongoDB** → MongoDB Atlas free tier.

---

## 4. Project Structure

```
weatherguard-admin/
├── api/                    # NestJS backend
│   └── src/
│       ├── auth/
│       ├── users/
│       ├── admin/
│       ├── alerts/
│       ├── telegram/
│       ├── weather/
│       ├── common/guards/
│       ├── app.module.ts
│       └── main.ts
├── admin/                  # React frontend
│   └── src/
│       ├── pages/
│       ├── components/
│       ├── layouts/
│       ├── hooks/useAuth.tsx
│       └── lib/api.ts
└── README.md
```

## 5. Key Design Decisions

- **Manual admin-flip bootstrap, not a public registration endpoint** — keeps the privilege escalation path entirely out of the API surface.
- **Telegram bot uses long polling, not webhooks** — simpler local dev and no public HTTPS endpoint requirement during the assessment; trivially swapped for `bot.telegram.setWebhook()` in production.
- **Weather mock fallback** — the app runs end-to-end without an OpenWeatherMap key, so reviewers can demo it with zero external dependencies beyond Mongo + Telegram.
- **Single eligibility query (`getApprovedUsersWithTelegram`)** — every alert-sending code path (cron, manual "send all", manual "send to user") shares this one method, so the approval invariant only has to be correct in one place.
