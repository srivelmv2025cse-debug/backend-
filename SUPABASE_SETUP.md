# Supabase setup

1. Create a Supabase project and run [`supabase/schema.sql`](supabase/schema.sql) in its SQL Editor.
2. In Supabase Authentication, create the first account. Use the SQL comment at the top of the schema to add that account's profile with the `admin` role.
3. Copy `.env.example` to `.env`, then set `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` from the project's API settings. Keep the service role key private; only the backend and Docker Compose should use it.
4. Start locally with `npm start`, or build and start the API with `docker compose up --build -d`.

The backend uses Supabase Auth for passwords and access tokens. User profiles and tasks live in the `public.users` and `public.tasks` tables. The service role key stays on the server; user management routes require an authenticated admin.
