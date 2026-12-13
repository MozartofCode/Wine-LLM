-- Explorer filters on country and price. The old indexes held only one of the
-- two, so counting "US, $10 to $30" opened most of the wine table and could hit
-- the public role's 3 s limit. Both new indexes hold everything the count needs.

-- Filter by country, sort by score, and count, with or without a price range.
create index if not exists wines_country_points_id_price_idx
  on public.wines (country, points desc, id, price);

-- Same as the old price index plus the id, which the Explorer uses to break ties.
create index if not exists wines_price_id_idx on public.wines (price, id);
drop index if exists public.wines_price_idx;

analyze public.wines;
