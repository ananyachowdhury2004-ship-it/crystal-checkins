# Crystal Group Check-ins

Monthly performance check-ins for a 20-person team. Next.js 14 (App Router), Supabase, and the free Groq API (Llama 3.3 70B).

## Setup (about 5 minutes)

1. **Supabase**: create a free project, open SQL Editor, and run `supabase/schema.sql` (creates the `reviews` table and optional demo data).
2. **Groq**: create a free API key at https://console.groq.com/keys.
3. Copy `.env.example` to `.env.local` and fill in the Supabase URL, anon key and Groq key.
4. `npm install` then `npm run dev`, and open http://localhost:3000.

## Logins (hardcoded in `lib/users.js`)

| Role | Username | Password |
|---|---|---|
| Manager | `manager` | `crystal123` |
| Employee | first name in lowercase (`aarav`, `diya`, `kabir`, ...20 total) | `crystal123` |

## Data model

One row per employee per month in `reviews`: `employee_id, employee_name, month (YYYY-MM), output_quality, attendance, teamwork, comment, reviewer, created_at`. A unique constraint on `(employee_id, month)` means resubmitting edits the existing review.

## How AI is used (all calls go through `app/api/ai/route.js`, so the key stays on the server)

1. **Feedback check (manager, before submitting).** Compares the 3 scores against the written comment, flags contradictions (for example a Teamwork 5 with a comment about conflicts), rates how specific the comment is, asks the questions that would make it concrete, and offers a rewrite that uses only facts the manager wrote (gaps become `[placeholders]`). This changes what gets saved.
2. **Trend summary (manager and employee).** Reads the last 3 reviews and writes a plain-English summary plus 2 to 3 next-month actions, addressed to the employee ("you") or to the manager.
3. **HR assistant (manager).** Answers questions like "Who hasn't been reviewed this month?". The pending/reviewed lists are computed in code and handed to the model, so counting is never left to the LLM.

## Prototype shortcuts

- Login is hardcoded and stored in `localStorage`; the Supabase table uses an open RLS policy for the anon key. Before real use, switch to Supabase Auth and per-user RLS (employees read own rows; manager reads and writes all).
- The AI route trusts review data sent from the browser. With real auth it should read from Supabase using the verified user's session.
