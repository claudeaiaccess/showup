-- Switch sign-in from Supabase Auth to Clerk (Supabase third-party auth).
-- User ids become Clerk ids (text, e.g. "user_2abc..."), read from the JWT's "sub" claim.
-- The Clerk session token must carry an "email" claim for invites to match.

-- 1. who is calling
create or replace function private.uid() returns text language sql stable as $$
  select nullif(auth.jwt() ->> 'sub', '')
$$;
create or replace function private.email() returns text language sql stable as $$
  select lower(nullif(auth.jwt() ->> 'email', ''))
$$;
grant execute on function private.uid(), private.email() to authenticated;

-- 2. drop everything that pins the uuid type
drop trigger if exists on_auth_user_created on auth.users;
drop function if exists public.handle_new_user();
do $$ declare r record; begin
  for r in select policyname, tablename from pg_policies where schemaname = 'public' loop
    execute format('drop policy %I on public.%I', r.policyname, r.tablename);
  end loop;
end $$;
drop function if exists private.is_partner_of(uuid);
drop function if exists private.is_linked_with(uuid);
alter table public.habits drop constraint habits_user_id_fkey;
alter table public.checkins drop constraint checkins_user_id_fkey;
alter table public.partnerships drop constraint partnerships_owner_id_fkey, drop constraint partnerships_partner_id_fkey;
alter table public.nudges drop constraint nudges_from_id_fkey, drop constraint nudges_to_id_fkey;
alter table public.reminders_sent drop constraint reminders_sent_user_id_fkey;
alter table public.profiles drop constraint profiles_id_fkey;

-- 3. uuid -> text
alter table public.profiles alter column id type text using id::text;
alter table public.habits alter column user_id drop default, alter column user_id type text using user_id::text, alter column user_id set default private.uid();
alter table public.checkins alter column user_id drop default, alter column user_id type text using user_id::text, alter column user_id set default private.uid();
alter table public.partnerships alter column owner_id drop default, alter column owner_id type text using owner_id::text, alter column owner_id set default private.uid(),
  alter column partner_id type text using partner_id::text;
alter table public.nudges alter column from_id drop default, alter column from_id type text using from_id::text, alter column from_id set default private.uid(),
  alter column to_id type text using to_id::text;
alter table public.reminders_sent alter column user_id type text using user_id::text;

-- 4. foreign keys again, cascading id changes (used when an old account is claimed)
alter table public.habits add constraint habits_user_id_fkey foreign key (user_id) references public.profiles(id) on delete cascade on update cascade;
alter table public.checkins add constraint checkins_user_id_fkey foreign key (user_id) references public.profiles(id) on delete cascade on update cascade;
alter table public.partnerships add constraint partnerships_owner_id_fkey foreign key (owner_id) references public.profiles(id) on delete cascade on update cascade,
  add constraint partnerships_partner_id_fkey foreign key (partner_id) references public.profiles(id) on delete set null on update cascade;
alter table public.nudges add constraint nudges_from_id_fkey foreign key (from_id) references public.profiles(id) on delete cascade on update cascade,
  add constraint nudges_to_id_fkey foreign key (to_id) references public.profiles(id) on delete cascade on update cascade;
alter table public.reminders_sent add constraint reminders_sent_user_id_fkey foreign key (user_id) references public.profiles(id) on delete cascade on update cascade;

-- 5. helpers
create or replace function private.is_partner_of(owner text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.partnerships p where p.owner_id = owner and p.partner_id = private.uid());
$$;
create or replace function private.is_linked_with(other text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.partnerships p
    where (p.owner_id = other and p.partner_id = private.uid()) or (p.partner_id = other and p.owner_id = private.uid()));
$$;
revoke execute on function private.is_partner_of(text), private.is_linked_with(text) from public, anon;
grant execute on function private.is_partner_of(text), private.is_linked_with(text) to authenticated;

-- Called by the app after every sign-in: creates the profile, claims an old
-- Supabase-auth account with the same verified email, and links pending invites.
create or replace function public.ensure_profile(p_name text, p_tz text)
returns public.profiles language plpgsql security definer set search_path = '' as $$
declare me text := private.uid(); em text := private.email(); row public.profiles;
begin
  if me is null or em is null then raise exception 'missing identity'; end if;
  select * into row from public.profiles where id = me;
  if not found then
    update public.profiles set id = me                       -- claim the pre-Clerk account
     where email = em and id !~ '^user_' returning * into row;
    if not found then
      insert into public.profiles (id, email, display_name, timezone)
      values (me, em, coalesce(nullif(trim(p_name), ''), split_part(em, '@', 1)), coalesce(nullif(p_tz, ''), 'UTC'))
      returning * into row;
    end if;
  end if;
  update public.partnerships set partner_id = me where partner_email = em and partner_id is null;
  return row;
end; $$;
revoke execute on function public.ensure_profile(text, text) from public, anon;
grant execute on function public.ensure_profile(text, text) to authenticated;

-- 6. policies
create policy "see self and linked people" on public.profiles for select to authenticated
  using (id = private.uid() or private.is_linked_with(id));
create policy "update self" on public.profiles for update to authenticated
  using (id = private.uid()) with check (id = private.uid());
create policy "own habits" on public.habits for all to authenticated
  using (user_id = private.uid()) with check (user_id = private.uid());
create policy "partner sees shared habits" on public.habits for select to authenticated
  using (shared and not archived and private.is_partner_of(user_id));
create policy "own checkins" on public.checkins for all to authenticated
  using (user_id = private.uid())
  with check (user_id = private.uid() and exists (select 1 from public.habits h where h.id = habit_id and h.user_id = private.uid()));
create policy "partner sees shared checkins" on public.checkins for select to authenticated
  using (private.is_partner_of(user_id) and exists (select 1 from public.habits h where h.id = habit_id and h.shared and not h.archived));
create policy "owner manages partners" on public.partnerships for all to authenticated
  using (owner_id = private.uid()) with check (owner_id = private.uid());
create policy "partner sees own link" on public.partnerships for select to authenticated using (partner_id = private.uid());
create policy "partner can leave" on public.partnerships for delete to authenticated using (partner_id = private.uid());
create policy "send nudge to linked" on public.nudges for insert to authenticated
  with check (from_id = private.uid() and private.is_linked_with(to_id));
create policy "see own nudges" on public.nudges for select to authenticated using (to_id = private.uid() or from_id = private.uid());
create policy "mark nudges seen" on public.nudges for update to authenticated using (to_id = private.uid()) with check (to_id = private.uid());

-- 7. lets edge functions ask "who is this token?" through PostgREST (works for Clerk and Supabase tokens)
create or replace function public.whoami() returns text language sql stable as $$ select private.uid() $$;
revoke execute on function public.whoami() from public, anon;
grant execute on function public.whoami() to authenticated;
