# Impulse Control

A gamified web app that helps you save money by logging purchases you _didn't_ make.
Try it out on Vercel at https://impulse-control-one.vercel.app OR run locally!

## Stack

- Next.js App Router + TypeScript
- Tailwind CSS + shadcn-style UI
- Supabase Auth + Postgres (RLS)
- Framer Motion, Recharts, canvas-confetti

## Setup

1. **Install dependencies**

```bash
npm install
```

2. **Create a Supabase project**

- Create a project at [supabase.com](https://supabase.com)
- Open the SQL editor and run [`supabase/schema.sql`](supabase/schema.sql)
- In Authentication settings, disable email confirmation for local MVP testing (or confirm emails as needed)

3. **Environment variables**

Copy `.env.example` to `.env.local` and fill in your project values:

```bash
cp .env.example .env.local
```

```
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
```

4. **Run locally**

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Notes

- Amounts are stored as integer cents
- Streaks use the profile timezone (default `America/New_York`)
- Goal allocation does not reduce Total Saved (soft earmarking)
- Account delete clears app data and signs out; deleting the Auth user itself may need the Supabase service role
