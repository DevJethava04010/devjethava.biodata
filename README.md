# Welcome to the Biodata Project

## Project info

**URL**: https://devjethava-biodata.vercel.app/

## How can I edit this code?

There are several ways of editing your application.

**Use Lovable**

Simply visit the [Lovable Project](https://lovable.dev/projects/REPLACE_WITH_PROJECT_ID) and start prompting.

Changes made via Lovable will be committed automatically to this repo.

**Use your preferred IDE**

If you want to work locally using your own IDE, you can clone this repo and push changes. Pushed changes will also be reflected in Lovable.

The only requirement is having Node.js & npm installed - [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating)

Follow these steps:

```sh
# Step 1: Clone the repository using the project's Git URL.
git clone https://github.com/DevJethava04010/devjethava.biodata.git

# Step 2: Navigate to the project directory.
cd devjethava.biodata

# Step 3: Install the necessary dependencies.
npm i

# Step 4: Start the development server with auto-reloading and an instant preview.
npm run dev
```

**Edit a file directly in GitHub**

- Navigate to the desired file(s).
- Click the "Edit" button (pencil icon) at the top right of the file view.
- Make your changes and commit the changes.

**Use GitHub Codespaces**

- Navigate to the main page of your repository.
- Click on the "Code" button (green button) near the top right.
- Select the "Codespaces" tab.
- Click on "New codespace" to launch a new Codespace environment.
- Edit files directly within the Codespace and commit and push your changes once you're done.

## What technologies are used for this project?

This project is built with:

- Vite
- TypeScript
- React
- shadcn-ui
- Tailwind CSS

## Visitor analytics

Every page load is recorded by `api/track.ts` into a Postgres table (`visits`), and the
dashboard lives at `/analytics`.

What gets stored: browser, browser version, OS, device type and model, screen and viewport
size, language, timezone, CPU cores, memory, network type, referrer, UTM tags, time on page,
and the visitor's approximate location (country / region / city / lat-long) resolved
server-side from the request IP — no browser location permission is involved, so the visitor
sees no prompt.

### Setup on Vercel

1. **Database** — project → Storage → Create Database → Postgres (Neon). Vercel injects
   `DATABASE_URL` automatically. The `visits` table is created on the first request.
2. **Dashboard token** — project → Settings → Environment Variables → add `ANALYTICS_TOKEN`
   with a long random string. Without it `/api/stats` returns 503 and the dashboard stays shut.
3. Redeploy, open `https://<your-domain>/analytics` and enter the token.

Optional variables are listed in `.env.example` — including `ANALYTICS_STORE_IP=false` to
store a truncated IP instead of the full address.

### A note on privacy

IP-derived location and device details are personal data under GDPR/DPDP. The site has no
consent banner, so if visitors from the EU/UK matter to you, either add one or set
`ANALYTICS_STORE_IP=false` and drop the lat/long columns.

## How can I deploy this project?

Simply open [Vercel](https://vercel.com/) and click on connect git repo.

## Can I connect a custom domain to my Lovable project?

Yes, you can!

To connect a domain, navigate to Deployments > Projects Name > Assign Domain.
