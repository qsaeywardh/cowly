-- COWLY API grants.
-- Tables were created through the SQL editor, so PostgREST roles need explicit
-- table privileges. Row Level Security remains the authorization boundary:
-- these grants only let signed-in users reach the tables, while the policies
-- in 202612140002 decide which rows each user may read or write.

grant usage on schema public to anon, authenticated;

grant select, insert, update, delete
  on all tables in schema public
  to authenticated;

-- Public, published content only (RLS policies still filter to published rows).
grant select on public.cms_pages, public.media_assets, public.founder_profile
  to anon;

grant usage, select on all sequences in schema public to authenticated;

-- Keep future tables reachable by the API roles; RLS must still be enabled
-- and policies added for every new table before it holds real data.
alter default privileges in schema public
  grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public
  grant usage, select on sequences to authenticated;
