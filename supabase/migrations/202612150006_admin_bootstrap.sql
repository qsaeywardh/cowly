-- COWLY: allow direct database/service-role sessions (auth.uid() is null,
-- e.g. Supabase SQL Editor running as postgres) to change roles, so the
-- first platform_admin can be bootstrapped. Authenticated app users still
-- cannot change any role unless they already are a platform admin.
create or replace function public.guard_profile_role() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.role is distinct from old.role
     and auth.uid() is not null
     and not public.is_platform_admin() then
    raise exception 'Only a platform admin can change roles';
  end if;
  return new;
end $$;
