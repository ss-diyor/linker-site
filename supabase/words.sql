create table if not exists public.words (
  id uuid primary key default gen_random_uuid(),
  word text not null,
  pronunciation text not null default '',
  part_of_speech text not null default '',
  level text not null default '',
  definition text not null default '',
  examples jsonb not null default '[]'::jsonb,
  synonyms jsonb not null default '[]'::jsonb,
  antonyms jsonb not null default '[]'::jsonb,
  position integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists words_word_lower_unique on public.words (lower(word));
alter table public.words enable row level security;
revoke all on table public.words from anon, authenticated;
grant select on table public.words to anon, authenticated;
grant select, insert, update, delete on table public.words to authenticated;

drop policy if exists "Public can read published words" on public.words;
create policy "Public can read published words" on public.words for select to anon, authenticated using (is_published = true);
drop policy if exists "Admin can manage words" on public.words;
create policy "Admin can manage words" on public.words for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop trigger if exists words_touch on public.words;
create trigger words_touch before update on public.words for each row execute function public.touch_now_updated_at();
