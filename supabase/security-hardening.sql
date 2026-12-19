-- Security hardening for an existing deployment.
-- Run once in the Supabase SQL Editor after schema.sql, chat.sql, chat-admin-fixes.sql,
-- chat-servers.sql and playlist.sql. Safe to run repeatedly.
begin;

-- 1) Chat inserts: clients may only send the columns they need.
--    created_at, updated_at and is_read always come from the database, so the
--    rate limits (which count rows by created_at) cannot be bypassed by backdating.
--    Revoking the table-level privilege also drops any column-level INSERT grants,
--    so the column grants below are the complete set afterwards.
revoke insert on table public.chat_conversations, public.chat_messages, public.chat_server_messages from authenticated;
grant insert (visitor_id) on table public.chat_conversations to authenticated;
grant insert (conversation_id, sender_type, body) on table public.chat_messages to authenticated;
grant insert (server_id, visitor_id, sender_type, body) on table public.chat_server_messages to authenticated;

-- Second layer: even if a later migration grants table-wide INSERT again,
-- these triggers keep timestamps server-side.
create or replace function public.chat_conversations_insert_defaults()
returns trigger
language plpgsql
set search_path = pg_catalog, public
as $$
begin
  new.created_at := now();
  new.updated_at := now();
  return new;
end;
$$;

create or replace function public.chat_messages_insert_defaults()
returns trigger
language plpgsql
set search_path = pg_catalog, public
as $$
begin
  new.created_at := now();
  new.is_read := false;
  return new;
end;
$$;

create or replace function public.chat_server_messages_insert_defaults()
returns trigger
language plpgsql
set search_path = pg_catalog, public
as $$
begin
  new.created_at := now();
  return new;
end;
$$;

drop trigger if exists chat_conversations_insert_defaults on public.chat_conversations;
create trigger chat_conversations_insert_defaults
before insert on public.chat_conversations
for each row execute function public.chat_conversations_insert_defaults();

drop trigger if exists chat_messages_insert_defaults on public.chat_messages;
create trigger chat_messages_insert_defaults
before insert on public.chat_messages
for each row execute function public.chat_messages_insert_defaults();

drop trigger if exists chat_server_messages_insert_defaults on public.chat_server_messages;
create trigger chat_server_messages_insert_defaults
before insert on public.chat_server_messages
for each row execute function public.chat_server_messages_insert_defaults();

-- 2) Admin check: an anonymous (chat visitor) session is never an admin, even if
--    its id somehow ended up in admin_users.
create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
as $$
  select coalesce(((select auth.jwt()) ->> 'is_anonymous')::boolean, false) = false
    and exists (
      select 1
      from public.admin_users
      where user_id = (select auth.uid())
    );
    -- After enabling TOTP MFA for the admin account, also require it by adding:
    --   and ((select auth.jwt()) ->> 'aal') = 'aal2'
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

-- 3) Storage: the playlist-covers bucket is public, so covers load from their
--    public URLs without any SELECT policy. Keep SELECT admin-only so visitors
--    cannot list every object (including covers of draft tracks).
drop policy if exists "Public can read playlist covers" on storage.objects;
drop policy if exists "Admins can read playlist covers" on storage.objects;
create policy "Admins can read playlist covers"
  on storage.objects for select to authenticated
  using (bucket_id = 'playlist-covers' and public.is_admin());

commit;

-- Optional check: authenticated should have INSERT only on the columns listed in step 1.
-- select table_name, column_name
-- from information_schema.column_privileges
-- where grantee = 'authenticated' and privilege_type = 'INSERT'
--   and table_name in ('chat_conversations', 'chat_messages', 'chat_server_messages')
-- order by 1, 2;
