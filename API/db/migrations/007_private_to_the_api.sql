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
