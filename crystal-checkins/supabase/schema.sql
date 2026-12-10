-- Run this in Supabase: SQL Editor > New query

create table if not exists reviews (
  id             uuid primary key default gen_random_uuid(),
  employee_id    text not null,
  employee_name  text not null,
  month          text not null check (month ~ '^\d{4}-\d{2}$'),   -- e.g. 2026-12
  output_quality smallint not null check (output_quality between 1 and 5),
  attendance     smallint not null check (attendance between 1 and 5),
  teamwork       smallint not null check (teamwork between 1 and 5),
  comment        text not null,
  reviewer       text not null default 'manager',
  created_at     timestamptz not null default now(),
  unique (employee_id, month)          -- one row per employee per month
);

create index if not exists reviews_employee_idx on reviews (employee_id, month desc);

-- PROTOTYPE ONLY: open access with the anon key because login is hardcoded.
-- With real auth, replace with per-user policies (employees read own rows, managers read/write all).
alter table reviews enable row level security;
drop policy if exists "prototype open access" on reviews;
create policy "prototype open access" on reviews for all to anon using (true) with check (true);

-- Optional demo data: three months of history for Aarav, Diya and Kabir (months are relative to today)
insert into reviews (employee_id, employee_name, month, output_quality, attendance, teamwork, comment)
select v.id, v.name, to_char(date_trunc('month', now()) - make_interval(months => v.ago), 'YYYY-MM'),
       v.oq, v.att, v.tw, v.comment
from (values
  ('e1','Aarav Mehta', 2, 4,5,4,'Shipped the billing export ahead of schedule and documented it well.'),
  ('e1','Aarav Mehta', 1, 3,5,4,'Two bugs slipped into the release; otherwise reliable and helpful in standups.'),
  ('e1','Aarav Mehta', 0, 3,4,5,'Output dipped while he covered support, but he unblocked three teammates.'),
  ('e2','Diya Sharma', 2, 2,3,2,'Missed two deadlines this month and was hard to reach during the client escalation.'),
  ('e2','Diya Sharma', 1, 3,4,3,'Better communication. Still late on the reporting task.'),
  ('e2','Diya Sharma', 0, 4,4,4,'Delivered the dashboard on time and paired well with Kabir.'),
  ('e3','Kabir Singh', 2, 5,5,5,'Great month overall.'),
  ('e3','Kabir Singh', 1, 5,4,5,'Consistently excellent. Led the onboarding revamp.')
) as v(id, name, ago, oq, att, tw, comment)
on conflict (employee_id, month) do nothing;
