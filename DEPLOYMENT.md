# Deploying TeeBox (`teebox.one`) — Phase 1 Launch Playbook

Follow these steps to launch **TeeBox — Your Virtual Clubhouse** on Supabase (Sydney) + Netlify (`teebox.one`).

---

## Step 1: Create Your Dedicated Supabase Project (Sydney)
1. Go to **https://supabase.com/dashboard** → click **New project**.
2. Set:
   - **Name:** `teebox-one`
   - **Region:** **Oceania (Sydney — `ap-southeast-2`)** *(Australian data residency)*
   - **Database Password:** Save securely in your password manager.
3. Once provisioned, open **SQL Editor** → click **New query**:
   - Paste and run **`supabase/migrations/001_teebox_schema_rls.sql`** (creates all tables, indexes, strict RLS policies, granular GolfLink ID privacy rules, Storage buckets, and atomic RPCs).
   - Then open a second query, paste and run **`supabase/migrations/002_seed_victorian_clubs.sql`** (seeds all 100 Victorian clubs, 118 courses, and official reciprocal club pairs).
4. Configure **6-Digit Email OTP Auth**:
   - Go to **Authentication → Providers → Email** → ensure **Email** is enabled and **Confirm email** is enabled.
   - Go to **Authentication → Email Templates → Magic Link**: include `{{ .Token }}` prominently so golfers receive their **6-digit login code** (e.g., `Your TeeBox login code is: {{ .Token }}`).
   - Go to **Authentication → URL Configuration**:
     - **Site URL:** `https://teebox.one`
     - **Redirect URLs:** `https://teebox.one/**`, `http://localhost:5185/**`
5. Grab your **API Credentials**:
   - Go to **Project Settings → API** (or **API Keys**).
   - Copy your **Project URL** (`https://xxxx.supabase.co`) and **Publishable key** (or `anon` public key).
   - *(Never expose your `service_role` or secret key in frontend env vars!)*

---

## Step 2: Test Live Mode Locally (Optional, 1 Minute)
1. Copy `.env.example` to `.env.local` in `C:\Users\jonpo\OneDrive\Documents\TeeBox`.
2. Paste your `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`.
3. Restart `npm run dev` and visit `http://localhost:5185/` to test real **6-Digit Email OTP Sign-In**, **Onboarding**, **Profile Photo Upload (Supabase Storage)**, and **Demo Sandbox** (`http://localhost:5185/?demo=1`).

---

## Step 3: Push to GitHub & Deploy on Netlify (`teebox.one`)
1. Create a new **private** GitHub repository (e.g. `teebox-one`) and push this folder:
   ```bash
   git remote add origin https://github.com/YOUR_USERNAME/teebox-one.git
   git branch -M main
   git push -u origin main
   ```
2. In **Netlify** (`https://app.netlify.com`):
   - Click **Add new site → Import an existing project → GitHub** → select `teebox-one`.
   - Build command (`npm run build`) and publish directory (`dist`) are auto-detected from `netlify.toml`.
   - Go to **Site configuration → Environment variables** and add:
     - `VITE_SUPABASE_URL` = your Supabase Project URL
     - `VITE_SUPABASE_PUBLISHABLE_KEY` = your Supabase Publishable/Anon key
   - Trigger a deploy.
3. Connect **`teebox.one`**:
   - In Netlify → **Domain management → Add a domain** → enter `teebox.one`.
   - Point your domain registrar's DNS records to Netlify DNS (or Netlify's A/CNAME records) — Netlify provisions automatic HTTPS within minutes.

---

## Step 4: Promote Yourself / Pilot Club Managers in Supabase
When you onboard a Club Secretary (or want to test Club Admin yourself in Live Mode), run this in Supabase SQL Editor:
```sql
insert into public.club_admins (club_id, user_id, role_title)
select 'sandhurst-club', id, 'Member Engagement Manager'
from public.profiles
where handle = 'yourhandle'
on conflict do nothing;
```
And whenever you want to pitch a club using the pre-seeded demo data, simply open **`https://teebox.one/?demo=1`** (or click **Explore Interactive Demo Sandbox** on the sign-in screen).
