# Flowblock
A calm, minimal time-block tracker. React + TypeScript + Supabase.

## Features
- Email/password account sign-up and sign-in with Supabase Auth.
- Tasks grouped into Morning, Afternoon, Evening, and Anytime blocks.
- To do / Doing / Done status and low / medium / high priority colors.
- Add, edit, delete, reschedule to another date, and change time/block.
- Drag task cards between time blocks.
- Day navigation, task search, and completion progress.
- Row-level security: users can only read/write their own tasks.

## Run locally
1. Install Node.js 20 or later.
2. Create a Supabase project at https://supabase.com.
3. In Supabase SQL Editor, run the complete contents of `supabase.sql`.
4. Copy `.env.example` to `.env.local` and fill in the Project URL and anon/public key from Supabase → Project Settings → API.
5. In the project folder:

```bash
npm install
npm run dev
```

Open the local URL shown by Vite. Create an account using your email and password. If email confirmation is enabled in Supabase, confirm the email before signing in.

## Deploy to Vercel
1. Push this folder to a GitHub repository.
2. Import the repository in Vercel.
3. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` as Vercel environment variables.
4. Deploy. Build command: `npm run build`; output directory: `dist`.
5. In Supabase → Authentication → URL Configuration, add your deployed Vercel URL to Site URL / Redirect URLs.

## Notes
- Without Supabase environment variables, the app opens in preview mode with sample tasks. Preview mode is not persistent and does not create accounts.
- Auth uses email/password. The email's local part is displayed as the workspace username; a separate username/password login is not implemented.
- Drag and drop moves a task between time blocks. Use Edit to change its date or exact time.
- Supabase's anon key is intended for browser use. Never put a service-role key in the frontend.
