-- Text search over the whole catalogue: by name/place (Explorer, Compare) and
-- by tasting-note words (the sommelier's fallback when embeddings are down).
-- Additive only: two functions, two search functions, two indexes.

-- Lower-case without accents, so "chateau" finds "Château". translate() is used
-- instead of the unaccent extension because an index needs an immutable function.
create or replace function public.plain_text(t text)
returns text
language sql
immutable
parallel safe
as $$
  select translate(
    lower(coalesce(t, '')),
    'àáâãäåçèéêëìíîïñòóôõöøùúûüýÿšžčćğőűřěůłşţ’',
    'aaaaaaceeeeiiiinoooooouuuuyyszccgoureulst'''
  )
$$;

create index if not exists wines_names_fts_idx on public.wines using gin (
  to_tsvector('pg_catalog.simple', public.plain_text(
    title || ' ' || coalesce(winery, '') || ' ' || coalesce(variety, '') || ' ' || coalesce(province, '') || ' ' || coalesce(country, '')
  ))
);

create index if not exists wines_notes_fts_idx on public.wines using gin (
  to_tsvector('pg_catalog.english', public.plain_text(description))
);

-- Both return plain rows of public.wines, so the API can add filters, sorting,
-- paging and counts on top. They have no "set search_path" on purpose: that
-- would stop Postgres inlining them and using the indexes.
create or replace function public.wines_named(q text)
returns setof public.wines
language sql
stable
as $$
  select * from public.wines w
  where to_tsvector('pg_catalog.simple', public.plain_text(
    w.title || ' ' || coalesce(w.winery, '') || ' ' || coalesce(w.variety, '') || ' ' || coalesce(w.province, '') || ' ' || coalesce(w.country, '')
  )) @@ to_tsquery('pg_catalog.simple', q)
$$;

create or replace function public.wines_described(q text)
returns setof public.wines
language sql
stable
as $$
  select * from public.wines w
  where to_tsvector('pg_catalog.english', public.plain_text(w.description)) @@ to_tsquery('pg_catalog.english', q)
$$;

grant execute on function public.wines_named(text), public.wines_described(text), public.plain_text(text)
  to anon, authenticated, service_role;
