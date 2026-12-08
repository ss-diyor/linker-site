-- Countdown ribbon: one admin-managed ribbon shown on the homepage.
create table if not exists public.countdown_ribbon (
  id text primary key default 'default',
  badge text not null default 'Countdown',
  message text not null default 'Fall semester ends in',
  ends_at timestamptz not null default (now() + interval '30 days'),
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

insert into public.countdown_ribbon (id)
values ('default')
on conflict (id) do nothing;

alter table public.countdown_ribbon enable row level security;
revoke all on table public.countdown_ribbon from anon, authenticated;
grant select on table public.countdown_ribbon to anon, authenticated;
grant select, insert, update, delete on table public.countdown_ribbon to authenticated;

drop policy if exists "Public can read countdown ribbon" on public.countdown_ribbon;
create policy "Public can read countdown ribbon"
on public.countdown_ribbon for select
to anon, authenticated
using (is_published = true and ends_at > now());

drop policy if exists "Admin can manage countdown ribbon" on public.countdown_ribbon;
create policy "Admin can manage countdown ribbon"
on public.countdown_ribbon for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

drop trigger if exists countdown_ribbon_touch on public.countdown_ribbon;
create trigger countdown_ribbon_touch
before update on public.countdown_ribbon
for each row execute function public.touch_now_updated_at();
