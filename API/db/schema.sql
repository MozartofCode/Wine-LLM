-- Wine-LLM database schema (Supabase Postgres + pgvector).
-- Apply once to a fresh project, run `python scripts/ingest.py`, then run
-- the "after ingest" section at the bottom to build the vector index.
--
-- Embeddings are OpenAI text-embedding-3-small truncated to 256 dims
-- (see rag/embeddings.py). 256 keeps the whole database well inside the
-- Supabase free-plan 500 MB limit; 768 dims pushed it past 2 GB.

create extension if not exists vector with schema extensions;

create table if not exists public.wines (
  id          bigint generated always as identity primary key,
  title       text not null,
  variety     text,
  country     text,
  province    text,
  region_1    text,
  region_2    text,
  winery      text,
  designation text,
  points      integer,
  price       double precision,
  description text not null,
  taster_name text,
  embedding   extensions.vector(256)
);

-- Plain b-tree indexes for the Explorer's filters and sorts.
create index if not exists wines_variety_idx on public.wines (variety);
create index if not exists wines_country_idx on public.wines (country);
create index if not exists wines_points_idx  on public.wines (points desc);
create index if not exists wines_price_id_idx on public.wines (price, id);
-- Holds everything a country + price + grape filter needs to sort and count.
create index if not exists wines_country_points_id_price_variety_idx on public.wines (country, points desc, id, price, variety);

-- Index-only counts/offsets for the games (Blind Guess, Grape Match, Higher or
-- Lower). Without these the counts read the whole table and exceed the public
-- role's ~3s statement timeout. Run `vacuum (analyze) public.wines;` after ingest
-- so the planner can use index-only scans.
create index if not exists wines_variety_points_price_id_idx on public.wines (variety, points, price, id);
create index if not exists wines_priced_scored_id_idx on public.wines (id) where price is not null and points is not null;

-- Then run db/migrations/001_text_search.sql for name and tasting-note search.

-- Public site reads only. Writes happen with the service-role key (ingest),
-- which bypasses RLS, so there are deliberately no insert/update policies.
alter table public.wines enable row level security;

drop policy if exists "Wines are publicly readable" on public.wines;
create policy "Wines are publicly readable"
  on public.wines for select
  to anon, authenticated
  using (true);

-- Used by scripts/ingest.py to start from an empty table.
create or replace function public.truncate_wines()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  truncate table public.wines restart identity;
end;
$$;

revoke execute on function public.truncate_wines() from public, anon, authenticated;
grant execute on function public.truncate_wines() to service_role;

-- Hybrid search: vector similarity + optional structured filters in one query.
--
-- Written in plpgsql with EXECUTE format(...) on purpose: a plain SQL function
-- with a parameterised LIMIT is not reliably inlined, so the planner never uses
-- the ANN index inside it and falls back to a full scan (33 s vs ~100 ms).
--
-- The vector index finds the nearest wines from everywhere and only then drops
-- those that don't fit. For "Austria" or "Gamay" it often threw away nearly
-- everything: few or no wines, or a timeout. So when at most 7,000 wines fit
-- the filters, compare the question with every one of them instead. That is
-- exact, and the work has a known ceiling. Bigger groups (the US) and searches
-- without filters keep using the index.
create or replace function public.match_wines(
  query_embedding extensions.vector(256),
  match_count     integer default 6,
  filter_variety  text default null,
  filter_country  text default null,
  filter_price_lt double precision default null
)
returns table (
  id bigint,
  title text,
  variety text,
  country text,
  province text,
  region_1 text,
  region_2 text,
  winery text,
  designation text,
  points integer,
  price double precision,
  description text,
  taster_name text,
  distance double precision
)
language plpgsql
stable
set search_path = public, extensions
as $$
declare
  exact_up_to constant integer := 7000;
  wanted constant integer := greatest(1, least(coalesce(match_count, 6), 50));
  filters constant text := concat(
    case when filter_variety  is not null then ' and w.variety = $2' end,
    case when filter_country  is not null then ' and w.country = $3' end,
    case when filter_price_lt is not null then ' and w.price < $4' end
  );
  fitting integer;
begin
  if filters <> '' then
    execute format(
      'select count(*) from (select 1 from public.wines w where true %s limit %s) x', filters, exact_up_to + 1
    )
    into fitting
    using query_embedding, filter_variety, filter_country, filter_price_lt;
  end if;

  if fitting <= exact_up_to then
    -- "materialized" keeps the planner from going back to the vector index.
    return query execute format(
      $q$
        with fits as materialized (
          select w.id, (w.embedding <-> $1)::double precision as distance
          from public.wines w
          where w.embedding is not null %s
        ),
        nearest as (select f.id, f.distance from fits f order by f.distance limit %s)
        select w.id, w.title, w.variety, w.country, w.province, w.region_1, w.region_2,
               w.winery, w.designation, w.points, w.price, w.description, w.taster_name, n.distance
        from nearest n join public.wines w on w.id = n.id
        order by n.distance
      $q$,
      filters, wanted
    )
    using query_embedding, filter_variety, filter_country, filter_price_lt;
    return;
  end if;

  -- More IVFFlat lists searched = better recall, especially with filters.
  perform set_config('ivfflat.probes', '10', true);

  return query execute format(
    $q$
      select w.id, w.title, w.variety, w.country, w.province, w.region_1, w.region_2,
             w.winery, w.designation, w.points, w.price, w.description, w.taster_name,
             (w.embedding <-> $1)::double precision as distance
      from public.wines w
      where w.embedding is not null %s
      order by w.embedding <-> $1
      limit %s
    $q$,
    filters, wanted
  )
  using query_embedding, filter_variety, filter_country, filter_price_lt;
end;
$$;

grant execute on function public.match_wines(extensions.vector, integer, text, text, double precision)
  to anon, authenticated, service_role;

-- Wine communities (clubs, classes, tastings, festivals). Anonymous
-- submissions arrive as 'pending'; approve them in the Supabase dashboard by
-- setting status = 'approved'.
create table if not exists public.communities (
  id              bigint generated always as identity primary key,
  name            text not null,
  kind            text not null check (kind in ('club','class','tasting','festival','winery_event','supper_club')),
  city            text not null,
  lat             double precision not null,
  lng             double precision not null,
  url             text not null,
  schedule        text,
  recurring       boolean not null default false,
  next_date       date,
  price_tier      text check (price_tier in ('free','$','$$','$$$')),
  vibes           text[] not null default '{}',
  description     text,
  submitter_email text,
  status          text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at      timestamptz not null default now()
);

create index if not exists communities_status_geo_idx on public.communities (status, lat, lng);

alter table public.communities enable row level security;

drop policy if exists "Approved communities are public" on public.communities;
create policy "Approved communities are public"
  on public.communities for select
  to anon, authenticated
  using (status = 'approved');

-- Hide submitter emails from the public API even on approved rows.
revoke select on public.communities from anon, authenticated;
grant select (id, name, kind, city, lat, lng, url, schedule, recurring, next_date, price_tier, vibes, description, status, created_at)
  on public.communities to anon, authenticated;

-- 24h cache of OpenStreetMap (Overpass) results per ~1 km tile.
create table if not exists public.places_cache (
  tile       text primary key,
  payload    jsonb not null,
  fetched_at timestamptz not null default now()
);

alter table public.places_cache enable row level security;
-- No policies and no grants: only the service-role key (the Flask API) can read or write it.
revoke all on public.places_cache from anon, authenticated;

-- Reading is all the public roles may do (why: migrations/005_public_read_only.sql).
revoke insert, update, delete, truncate, references, trigger on public.wines, public.communities from anon, authenticated;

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

-- Another app shares this Supabase project, and with it the public key. That key could
-- still read every full review and create saved profiles without the API's limits.
-- Now only the API gets in, with the secret key.
revoke all on public.wines, public.communities from public, anon, authenticated;
revoke execute on function public.progress_create(text, text, jsonb), public.progress_load(text),
  public.progress_save(text, integer, text, jsonb), public.progress_delete(text),
  public.match_wines(vector, integer, text, text, double precision), public.wines_named(text),
  public.wines_described(text), public.plain_text(text) from public, anon, authenticated;
grant execute on function public.match_wines(vector, integer, text, text, double precision), public.wines_named(text),
  public.wines_described(text), public.plain_text(text) to service_role;
notify pgrst, 'reload schema';

-- Plan every API query for its own values (why: migrations/004_plan_each_api_query.sql).
alter role anon set plan_cache_mode = 'force_custom_plan';
alter role service_role set plan_cache_mode = 'force_custom_plan';
notify pgrst, 'reload config';

-- ---------------------------------------------------------------------------
-- After ingest: build the ANN index (IVFFlat builds in well under a minute on
-- the free tier; HNSW tends to hit the statement timeout at this size).
--
--   set maintenance_work_mem = '128MB';
--   create index if not exists wines_embedding_ivfflat
--     on public.wines using ivfflat (embedding extensions.vector_l2_ops) with (lists = 100);
--   vacuum (analyze) public.wines;
-- ---------------------------------------------------------------------------
