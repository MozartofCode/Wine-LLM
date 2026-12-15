-- The public roles may only read. Row level security already blocked their writes;
-- this removes the permission itself, including truncate, which row rules don't cover.
revoke insert, update, delete, truncate, references, trigger on public.wines from anon, authenticated;
revoke insert, update, delete, truncate, references, trigger on public.communities from anon, authenticated;
