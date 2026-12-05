# Rupiah Finance Tracker
Copy app/, lib/, supabase/ and .env.example into the existing create-next-app project root (not inside another finance-tracker folder). Replace app/page.tsx, app/layout.tsx and app/globals.css. If using src/app, copy app and lib inside src instead. Keep the original package.json and Next.js configuration.

Run: npm install lucide-react recharts @supabase/supabase-js
Then: npm run dev

Without environment variables, demo mode uses browser localStorage and example transactions. Demo records are not migrated automatically to Supabase.

Later: run supabase/schema.sql in the Supabase SQL Editor, copy .env.example to .env.local, fill project URL and public anon/publishable key (never service role), restart Next.js. Register/login using email/password. Configure email confirmation and redirect URLs in Supabase Auth. RLS limits access to the signed-in user's records. Never commit .env.local. Test with two accounts before production.
