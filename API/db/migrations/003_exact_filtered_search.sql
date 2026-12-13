-- Meaning-based search with filters.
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
