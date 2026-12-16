-- Progress that a visitor chose to save, opened with a code that only they have.
--
-- The table is closed to everyone. The API goes through four functions that each need
-- the code's hash, so even somebody holding the public key can't list or read profiles.
create table if not exists public.saved_progress (
  code_hash  text primary key check (code_hash ~ '^[0-9a-f]{64}$'),
  nickname   text not null check (char_length(nickname) between 1 and 30),
  progress   jsonb not null,
  version    integer not null default 1,
  created_at timestamptz not null default now(),
  seen_at    timestamptz not null default now()
);
alter table public.saved_progress enable row level security;
revoke all on public.saved_progress from public, anon, authenticated;

-- False when the table has grown past what the database has room for.
create or replace function public.progress_create(p_hash text, p_nickname text, p_progress jsonb)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if octet_length(p_progress::text) > 700000 then raise exception 'progress is too large'; end if;
  -- Profiles nobody opened for two years are removed.
  delete from public.saved_progress where seen_at < now() - interval '2 years';
  if pg_total_relation_size('public.saved_progress') > 60 * 1024 * 1024 then return false; end if;
  insert into public.saved_progress (code_hash, nickname, progress) values (p_hash, p_nickname, p_progress);
  return true;
end $$;

create or replace function public.progress_load(p_hash text)
returns jsonb language sql security definer set search_path = '' as $$
  update public.saved_progress set seen_at = now() where code_hash = p_hash
  returning jsonb_build_object('nickname', nickname, 'progress', progress, 'version', version);
$$;

-- Saves only over the version the device last saw. Otherwise another device was
-- first: nothing is changed, and its copy comes back to be merged.
create or replace function public.progress_save(p_hash text, p_version integer, p_nickname text, p_progress jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare found_row public.saved_progress;
begin
  if octet_length(p_progress::text) > 700000 then raise exception 'progress is too large'; end if;
  select * into found_row from public.saved_progress where code_hash = p_hash for update;
  if not found then return null; end if;
  if found_row.version <> p_version then
    return jsonb_build_object('conflict', true, 'nickname', found_row.nickname,
                              'progress', found_row.progress, 'version', found_row.version);
  end if;
  if pg_total_relation_size('public.saved_progress') > 100 * 1024 * 1024 then raise exception 'storage is full'; end if;
  update public.saved_progress
     set nickname = p_nickname, progress = p_progress, version = version + 1, seen_at = now()
   where code_hash = p_hash;
  return jsonb_build_object('version', p_version + 1);
end $$;

create or replace function public.progress_delete(p_hash text)
returns void language sql security definer set search_path = '' as $$
  delete from public.saved_progress where code_hash = p_hash;
$$;

revoke execute on function public.progress_create(text, text, jsonb), public.progress_load(text),
  public.progress_save(text, integer, text, jsonb), public.progress_delete(text) from public, authenticated;
grant execute on function public.progress_create(text, text, jsonb), public.progress_load(text),
  public.progress_save(text, integer, text, jsonb), public.progress_delete(text) to anon, service_role;
