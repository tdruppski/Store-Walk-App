# Store Walk App — Setup Guide

This guide walks you through setting up every service needed to run the app.
Estimated time: 30-45 minutes.

---

## Prerequisites

- A Google Workspace account (or any Google account)
- Node.js 18+ installed on your computer
- A GitHub account (for deployment)

---

## Step 1: Create a Supabase Project

Supabase provides your database and image storage.

1. Go to [supabase.com](https://supabase.com) and sign up (free)
2. Click **"New Project"**
3. Fill in:
   - **Name:** `store-walk`
   - **Database Password:** generate a strong one and save it somewhere safe
   - **Region:** pick the one closest to your team
4. Wait for the project to finish provisioning (~2 minutes)

### Get your Supabase keys

1. In your Supabase project, go to **Settings > API**
2. Copy these values (you'll need them for `.env.local`):
   - **Project URL** → this is `NEXT_PUBLIC_SUPABASE_URL`
   - **anon / public key** → this is `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - **service_role key** → this is `SUPABASE_SERVICE_ROLE_KEY`

> The service_role key has full access — never expose it in the browser.

### Run the database schema

1. In Supabase, go to **SQL Editor**
2. Click **"New query"**
3. Open the file `supabase/schema.sql` from this project
4. Copy the entire contents and paste it into the SQL editor
5. Click **"Run"** — you should see "Success. No rows returned."

### Create the storage bucket

1. In Supabase, go to **Storage**
2. Click **"New bucket"**
3. Set:
   - **Name:** `walk-images`
   - **Public bucket:** toggle ON (this lets images display in the app)
4. Click **"Create bucket"**

---

## Step 2: Set Up Google Cloud Project

Google Cloud provides OAuth login, Sheets export, and Gemini AI.

### Create a project

1. Go to [console.cloud.google.com](https://console.cloud.google.com)
2. Click the project dropdown at the top → **"New Project"**
3. Name it `store-walk` and click **"Create"**
4. Make sure the new project is selected in the dropdown

### Enable required APIs

In the Google Cloud Console, go to **APIs & Services > Library** and enable each of these:

1. Search for **"Generative Language API"** → click it → click **"Enable"**
2. Search for **"Google Sheets API"** → click it → click **"Enable"**
3. Search for **"Google Drive API"** → click it → click **"Enable"**

### Get the Gemini API key

The easiest way to get a Gemini API key:

1. Go to [aistudio.google.com](https://aistudio.google.com)
2. Click **"Get API Key"** in the left sidebar
3. Click **"Create API key"** and select your `store-walk` project
4. Copy the key — this is `GEMINI_API_KEY`

Alternatively, in Google Cloud Console:
1. Go to **APIs & Services > Credentials**
2. Click **"+ Create Credentials" > "API key"**
3. Copy the key
4. (Recommended) Click **"Edit API key"** and restrict it to the Generative Language API

---

## Step 3: Set Up Google OAuth (Sign In)

This lets your team sign in with their Google accounts.

### Configure the OAuth consent screen

1. In Google Cloud Console, go to **APIs & Services > OAuth consent screen**
2. Click **"Get Started"**
3. Fill in:
   - **App name:** `Store Walk`
   - **User support email:** your email
   - **Audience:** Internal (if using Google Workspace) or External
4. Click through the remaining steps (you can skip optional fields)
5. Under **Scopes**, add: `email`, `profile`, `openid`
6. Save and continue

### Create OAuth credentials

1. Go to **APIs & Services > Credentials**
2. Click **"+ Create Credentials" > "OAuth client ID"**
3. Fill in:
   - **Application type:** Web application
   - **Name:** `Store Walk`
   - **Authorized JavaScript origins:**
     - `http://localhost:3000` (for development)
   - **Authorized redirect URIs:**
     - `http://localhost:3000/api/auth/callback/google` (for development)
4. Click **"Create"**
5. Copy:
   - **Client ID** → this is `GOOGLE_CLIENT_ID`
   - **Client Secret** → this is `GOOGLE_CLIENT_SECRET`

> When you deploy to Vercel, you'll add your production URL to these lists too.

---

## Step 4: Set Up Google Sheets Export (Service Account)

This lets the app create Google Sheets on behalf of your team.

### Create a service account

1. In Google Cloud Console, go to **IAM & Admin > Service Accounts**
2. Click **"+ Create Service Account"**
3. Fill in:
   - **Name:** `store-walk-sheets`
   - **Description:** `Creates Google Sheets for walk exports`
4. Click **"Create and Continue"**
5. For the role, select **"Editor"** (or skip — it doesn't need org-level roles)
6. Click **"Done"**

### Download the key

1. Click on the service account you just created
2. Go to the **"Keys"** tab
3. Click **"Add Key" > "Create new key"**
4. Select **JSON** and click **"Create"**
5. A JSON file will download — this is your service account key

### Format the key for .env.local

The JSON file needs to be on a single line in your `.env.local`:

1. Open the downloaded JSON file
2. Copy the entire contents
3. In your `.env.local`, paste it as the value for `GOOGLE_SERVICE_ACCOUNT_KEY`
4. Make sure it's all on one line (no line breaks)

Alternatively, on Mac/Linux you can run:
```
cat your-key-file.json | tr -d '\n'
```

On Windows PowerShell:
```
(Get-Content your-key-file.json -Raw) -replace "`r`n|`n|`r",""
```

---

## Step 5: Configure Environment Variables

1. In your project root, copy the example file:
   ```
   cp .env.local.example .env.local
   ```

2. Open `.env.local` and fill in every value:

   ```
   # Supabase (from Step 1)
   NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOi...
   SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOi...

   # Google OAuth (from Step 3)
   GOOGLE_CLIENT_ID=xxxxx.apps.googleusercontent.com
   GOOGLE_CLIENT_SECRET=GOCSPX-xxxxx

   # NextAuth
   NEXTAUTH_URL=http://localhost:3000
   NEXTAUTH_SECRET=<generate a random string — see below>

   # Google Gemini (from Step 2)
   GEMINI_API_KEY=AIzaSy...

   # Google Sheets (from Step 4)
   GOOGLE_SERVICE_ACCOUNT_KEY={"type":"service_account",...}
   ```

### Generate NEXTAUTH_SECRET

Run this command to generate a secure random string:

```bash
# Mac/Linux
openssl rand -base64 32

# Windows PowerShell
[Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Max 256 }) -as [byte[]])
```

Copy the output and paste it as your `NEXTAUTH_SECRET`.

---

## Step 6: Run the App Locally

```bash
# Install dependencies (if not already done)
npm install

# Start the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

You should see the login page. Click "Sign in with Google" to test.

### Test the full flow

1. Sign in with your Google account
2. Tap "+ New Store Walk"
3. Enter a store name and tap "Start Capturing"
4. Take a photo (or upload one from your library)
5. Tap "Finish Walk"
6. On the walk detail page, tap "Analyze All" to run AI analysis
7. Review the extracted products — tap "Edit" on any product to correct details
8. Tap "Google Sheets" to export product data to a new Sheet, or "Download CSV"

---

## Step 7: Deploy to Vercel

### Push to GitHub

```bash
git add .
git commit -m "Store Walk app — initial build"
git push origin main
```

### Deploy

1. Go to [vercel.com](https://vercel.com) and sign in with GitHub
2. Click **"Add New Project"**
3. Import your Store Walk repository
4. In the **Environment Variables** section, add ALL variables from your `.env.local`
   - Important: change `NEXTAUTH_URL` to your Vercel production URL (e.g., `https://store-walk.vercel.app`)
5. Click **"Deploy"**

### Update Google OAuth for production

After deployment, go back to Google Cloud Console:

1. Go to **APIs & Services > Credentials**
2. Edit your OAuth client
3. Add your Vercel URL to:
   - **Authorized JavaScript origins:** `https://your-app.vercel.app`
   - **Authorized redirect URIs:** `https://your-app.vercel.app/api/auth/callback/google`

---

## Step 8: Install on Phones (PWA)

Since this is a Progressive Web App, your team can install it on their phones:

### iPhone (Safari)
1. Open your Vercel app URL in Safari
2. Tap the **Share** button (square with arrow)
3. Scroll down and tap **"Add to Home Screen"**
4. Tap **"Add"**

### Android (Chrome)
1. Open your Vercel app URL in Chrome
2. Tap the **three-dot menu**
3. Tap **"Add to Home screen"** (or you may see an install banner)
4. Tap **"Add"**

The app will now appear on the home screen like a native app.

---

## Troubleshooting

### "Sign in with Google" doesn't work
- Check that your OAuth redirect URI matches exactly: `https://your-domain/api/auth/callback/google`
- Make sure the OAuth consent screen is configured
- If using Google Workspace with "Internal" audience, only users in your org can sign in

### Images don't display after upload
- Verify the `walk-images` bucket is set to **public** in Supabase Storage
- Check that the Supabase URL in your env matches your project

### AI Analysis fails
- Verify your Gemini API key is correct
- Make sure the Generative Language API is enabled in Google Cloud Console
- Check the API key restrictions — it should allow the Generative Language API
- If you see "quota exceeded" errors, check your Gemini API quota in the Cloud Console

### Google Sheets export fails
- Verify the Sheets API and Drive API are enabled
- Check that `GOOGLE_SERVICE_ACCOUNT_KEY` is valid JSON on one line
- The service account needs no special permissions — it creates sheets it owns and shares them

### CSV download works but Google Sheets doesn't
- This usually means the service account key is misconfigured
- CSV export is always available as a fallback with zero configuration
