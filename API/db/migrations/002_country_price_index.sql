-- Explorer filters on country, price and grape. The old indexes held one or two
-- of these, so counting "US, $10 to $30" opened most of the wine table and could
-- hit the public role's 3 s limit. These hold everything the count needs.

-- Filter by country, sort by score, and count, with or without a price or grape.
create index if not exists wines_country_points_id_price_variety_idx
  on public.wines (country, points desc, id, price, variety);

-- Same as the old price index plus the id, which the Explorer uses to break ties.
create index if not exists wines_price_id_idx on public.wines (price, id);
drop index if exists public.wines_price_idx;

analyze public.wines;
