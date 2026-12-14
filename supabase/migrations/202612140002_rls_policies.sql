-- COWLY Row Level Security (Phase 1).
-- Conservative model: farm data is visible only to farm members (and to a
-- veterinarian / dairy company only through an APPROVED link), money and
-- role changes are admin-only, and nobody can self-activate a subscription.

create or replace function public.is_platform_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles
                 where id = auth.uid() and role = 'platform_admin' and is_active)
$$;
create or replace function public.is_farm_member(p_farm uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.farm_members
                 where farm_id = p_farm and user_id = auth.uid())
      or exists (select 1 from public.farms
                 where id = p_farm and owner_id = auth.uid())
$$;
create or replace function public.is_farm_admin(p_farm uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.farm_members
                 where farm_id = p_farm and user_id = auth.uid()
                   and role in ('owner','admin'))
      or exists (select 1 from public.farms
                 where id = p_farm and owner_id = auth.uid())
$$;
create or replace function public.has_approved_vet_link(p_farm uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.vet_farm_links
                 where farm_id = p_farm and veterinarian_id = auth.uid()
                   and status = 'approved')
$$;
create or replace function public.can_read_farm(p_farm uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_platform_admin() or public.is_farm_member(p_farm)
      or public.has_approved_vet_link(p_farm)
$$;

-- Enable RLS everywhere (default deny).
do $$
declare t text;
begin
  foreach t in array array[
    'profiles','organizations','organization_members','farms','farm_members',
    'cows','cow_attachments','milk_records','health_records','vaccinations',
    'treatments','vet_visits','vet_farm_links','dairy_company_links',
    'breeding_events','suppliers','feed_items','feed_consumption',
    'inventory_items','finance_transactions','invoices','milk_deliveries',
    'market_products','market_favorites','market_orders','market_order_items',
    'plans','feature_flags','subscriptions','sham_cash_settings',
    'payment_requests','notifications','notification_preferences','push_tokens',
    'cms_pages','media_assets','founder_profile','audit_logs','sync_metadata']
  loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- profiles: self or admin; role changes admin-only (enforced by trigger below).
create policy profiles_select on public.profiles for select
  using (id = auth.uid() or public.is_platform_admin());
create policy profiles_update on public.profiles for update
  using (id = auth.uid() or public.is_platform_admin())
  with check (id = auth.uid() or public.is_platform_admin());
create or replace function public.guard_profile_role() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.role is distinct from old.role and not public.is_platform_admin() then
    raise exception 'Only a platform admin can change roles';
  end if;
  return new;
end $$;
create trigger profiles_guard_role before update on public.profiles
  for each row execute function public.guard_profile_role();

-- organizations / farms / members
create policy orgs_select on public.organizations for select using (
  owner_id = auth.uid() or public.is_platform_admin() or exists (
    select 1 from public.organization_members m
    where m.organization_id = id and m.user_id = auth.uid()));
create policy orgs_write on public.organizations for all
  using (owner_id = auth.uid() or public.is_platform_admin())
  with check (owner_id = auth.uid() or public.is_platform_admin());
create policy org_members_select on public.organization_members for select using (
  user_id = auth.uid() or public.is_platform_admin() or exists (
    select 1 from public.organizations o where o.id = organization_id and o.owner_id = auth.uid()));
create policy org_members_write on public.organization_members for all using (
  public.is_platform_admin() or exists (
    select 1 from public.organizations o where o.id = organization_id and o.owner_id = auth.uid()))
  with check (
  public.is_platform_admin() or exists (
    select 1 from public.organizations o where o.id = organization_id and o.owner_id = auth.uid()));
create policy farms_select on public.farms for select
  using (public.can_read_farm(id));
create policy farms_insert on public.farms for insert
  with check (owner_id = auth.uid());
create policy farms_update on public.farms for update
  using (public.is_farm_admin(id) or public.is_platform_admin())
  with check (public.is_farm_admin(id) or public.is_platform_admin());
create policy farms_delete on public.farms for delete
  using (owner_id = auth.uid() or public.is_platform_admin());
create policy farm_members_select on public.farm_members for select
  using (user_id = auth.uid() or public.is_farm_member(farm_id) or public.is_platform_admin());
create policy farm_members_write on public.farm_members for all
  using (public.is_farm_admin(farm_id) or public.is_platform_admin())
  with check (public.is_farm_admin(farm_id) or public.is_platform_admin());

-- Farm-scoped operational tables: members read/write, admins delete.
do $$
declare t text;
begin
  foreach t in array array[
    'cows','cow_attachments','milk_records','health_records','vaccinations',
    'treatments','breeding_events','feed_items','feed_consumption',
    'inventory_items','finance_transactions','milk_deliveries']
  loop
    execute format('create policy %I_select on public.%I for select
      using (public.can_read_farm(farm_id))', t, t);
    execute format('create policy %I_insert on public.%I for insert
      with check (public.is_farm_member(farm_id) or public.is_platform_admin())', t, t);
    execute format('create policy %I_update on public.%I for update
      using (public.is_farm_member(farm_id) or public.is_platform_admin())
      with check (public.is_farm_member(farm_id) or public.is_platform_admin())', t, t);
    execute format('create policy %I_delete on public.%I for delete
      using (public.is_farm_admin(farm_id) or public.is_platform_admin())', t, t);
  end loop;
end $$;

-- suppliers (farm-scoped or global directory rows)
create policy suppliers_select on public.suppliers for select
  using (farm_id is null or public.can_read_farm(farm_id));
create policy suppliers_write on public.suppliers for all
  using ((farm_id is not null and public.is_farm_member(farm_id)) or public.is_platform_admin())
  with check ((farm_id is not null and public.is_farm_member(farm_id)) or public.is_platform_admin());

-- vet visits & links: vet sees own; farm sees its own; approval is farm-admin.
create policy vet_visits_select on public.vet_visits for select
  using (veterinarian_id = auth.uid() or public.can_read_farm(farm_id));
create policy vet_visits_write on public.vet_visits for all
  using (veterinarian_id = auth.uid() or public.is_farm_admin(farm_id) or public.is_platform_admin())
  with check (veterinarian_id = auth.uid() or public.is_farm_admin(farm_id) or public.is_platform_admin());
create policy vet_links_select on public.vet_farm_links for select
  using (veterinarian_id = auth.uid() or public.is_farm_member(farm_id) or public.is_platform_admin());
create policy vet_links_insert on public.vet_farm_links for insert
  with check (veterinarian_id = auth.uid() and status = 'pending');
create policy vet_links_update on public.vet_farm_links for update
  using (public.is_farm_admin(farm_id) or public.is_platform_admin())
  with check (public.is_farm_admin(farm_id) or public.is_platform_admin());
create policy dairy_links_select on public.dairy_company_links for select
  using (company_user_id = auth.uid() or public.is_farm_member(farm_id) or public.is_platform_admin());
create policy dairy_links_insert on public.dairy_company_links for insert
  with check (company_user_id = auth.uid() and status = 'pending');
create policy dairy_links_update on public.dairy_company_links for update
  using (public.is_farm_admin(farm_id) or public.is_platform_admin())
  with check (public.is_farm_admin(farm_id) or public.is_platform_admin());

-- invoices
create policy invoices_select on public.invoices for select
  using (issuer_id = auth.uid() or public.is_platform_admin()
         or (farm_id is not null and public.is_farm_member(farm_id)));
create policy invoices_write on public.invoices for all
  using (issuer_id = auth.uid() or public.is_platform_admin()
         or (farm_id is not null and public.is_farm_admin(farm_id)))
  with check (issuer_id = auth.uid() or public.is_platform_admin()
         or (farm_id is not null and public.is_farm_admin(farm_id)));

-- market
create policy products_select on public.market_products for select
  using (status = 'published' or seller_id = auth.uid() or public.is_platform_admin());
create policy products_insert on public.market_products for insert
  with check (seller_id = auth.uid() and status in ('draft','pending_review'));
create policy products_update on public.market_products for update
  using (seller_id = auth.uid() or public.is_platform_admin())
  with check (seller_id = auth.uid() or public.is_platform_admin());
create policy products_delete on public.market_products for delete
  using (seller_id = auth.uid() or public.is_platform_admin());
create policy favorites_all on public.market_favorites for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy orders_select on public.market_orders for select
  using (buyer_id = auth.uid() or seller_id = auth.uid() or public.is_platform_admin());
create policy orders_insert on public.market_orders for insert
  with check (buyer_id = auth.uid());
create policy orders_update on public.market_orders for update
  using (buyer_id = auth.uid() or seller_id = auth.uid() or public.is_platform_admin())
  with check (buyer_id = auth.uid() or seller_id = auth.uid() or public.is_platform_admin());
create policy order_items_select on public.market_order_items for select using (exists (
  select 1 from public.market_orders o where o.id = order_id
    and (o.buyer_id = auth.uid() or o.seller_id = auth.uid() or public.is_platform_admin())));
create policy order_items_insert on public.market_order_items for insert with check (exists (
  select 1 from public.market_orders o where o.id = order_id and o.buyer_id = auth.uid()));

-- plans / flags / sham settings: readable by signed-in users, admin-managed.
create policy plans_select on public.plans for select using (auth.uid() is not null);
create policy plans_write on public.plans for all
  using (public.is_platform_admin()) with check (public.is_platform_admin());
create policy flags_select on public.feature_flags for select using (auth.uid() is not null);
create policy flags_write on public.feature_flags for all
  using (public.is_platform_admin()) with check (public.is_platform_admin());
create policy sham_select on public.sham_cash_settings for select
  using (auth.uid() is not null);
create policy sham_write on public.sham_cash_settings for all
  using (public.is_platform_admin()) with check (public.is_platform_admin());

-- subscriptions: owner reads; ONLY admin writes (no client-side activation).
create policy subs_select on public.subscriptions for select
  using (user_id = auth.uid() or public.is_platform_admin()
         or (farm_id is not null and public.is_farm_member(farm_id)));
create policy subs_write on public.subscriptions for all
  using (public.is_platform_admin()) with check (public.is_platform_admin());

-- payment requests: user creates PENDING own request; only admin decides.
create policy payments_select on public.payment_requests for select
  using (user_id = auth.uid() or public.is_platform_admin());
create policy payments_insert on public.payment_requests for insert
  with check (user_id = auth.uid() and status = 'pending'
              and reviewed_by is null and subscription_id is null);
create policy payments_update on public.payment_requests for update
  using (public.is_platform_admin()) with check (public.is_platform_admin());

-- notifications / preferences / push tokens: strictly own rows.
create policy notifications_select on public.notifications for select
  using (user_id = auth.uid());
create policy notifications_update on public.notifications for update
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy notif_prefs_all on public.notification_preferences for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy push_tokens_all on public.push_tokens for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy sync_meta_all on public.sync_metadata for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- cms / media / founder: published content readable, admin-managed.
create policy cms_select on public.cms_pages for select
  using (is_published or public.is_platform_admin());
create policy cms_write on public.cms_pages for all
  using (public.is_platform_admin()) with check (public.is_platform_admin());
create policy media_select on public.media_assets for select
  using (is_published or public.is_platform_admin());
create policy media_write on public.media_assets for all
  using (public.is_platform_admin()) with check (public.is_platform_admin());
create policy founder_select on public.founder_profile for select
  using (is_published or public.is_platform_admin());
create policy founder_write on public.founder_profile for all
  using (public.is_platform_admin()) with check (public.is_platform_admin());

-- audit log: admin read only; writes happen via security-definer functions.
create policy audit_select on public.audit_logs for select
  using (public.is_platform_admin());

-- Admin payment decision: verify outside the app first, then approve here.
-- Activates the subscription atomically and writes an audit entry.
create or replace function public.review_payment_request(
  p_payment_id uuid, p_approve boolean, p_notes text default null
) returns public.payment_requests
language plpgsql security definer set search_path = public as $$
declare
  pay public.payment_requests;
  plan public.plans;
  sub_id uuid;
begin
  if not public.is_platform_admin() then
    raise exception 'Only a platform admin can review payments';
  end if;
  select * into pay from public.payment_requests
    where id = p_payment_id for update;
  if not found then raise exception 'Payment request not found'; end if;
  if pay.status <> 'pending' then
    raise exception 'Payment request already decided';
  end if;
  if p_approve then
    select * into plan from public.plans where id = pay.plan_id;
    insert into public.subscriptions (farm_id, user_id, plan_id, status, starts_at, ends_at)
    values (pay.farm_id, pay.user_id, pay.plan_id, 'active', now(),
            now() + make_interval(days => plan.billing_period_days))
    returning id into sub_id;
    update public.payment_requests
      set status = 'approved', reviewed_by = auth.uid(), reviewed_at = now(),
          admin_notes = p_notes, subscription_id = sub_id
      where id = p_payment_id returning * into pay;
    insert into public.notifications (user_id, kind, title_ar, body_ar)
    values (pay.user_id, 'payment_approved', 'تم قبول الدفع',
            'تم تفعيل اشتراكك في COWLY.');
  else
    update public.payment_requests
      set status = 'rejected', reviewed_by = auth.uid(), reviewed_at = now(),
          rejection_reason = p_notes
      where id = p_payment_id returning * into pay;
    insert into public.notifications (user_id, kind, title_ar, body_ar)
    values (pay.user_id, 'payment_rejected', 'تم رفض طلب الدفع', p_notes);
  end if;
  insert into public.audit_logs (actor_id, action, entity, entity_id, details)
  values (auth.uid(),
          case when p_approve then 'payment.approve' else 'payment.reject' end,
          'payment_requests', pay.id,
          jsonb_build_object('amount', pay.amount, 'currency', pay.currency));
  return pay;
end $$;
revoke all on function public.review_payment_request(uuid, boolean, text) from public;
grant execute on function public.review_payment_request(uuid, boolean, text) to authenticated;

-- Storage buckets + policies.
insert into storage.buckets (id, name, public) values
  ('cow-images', 'cow-images', false),
  ('payment-proofs', 'payment-proofs', false),
  ('product-images', 'product-images', true),
  ('media', 'media', true)
on conflict (id) do nothing;
create policy cow_images_own on storage.objects for all
  using (bucket_id = 'cow-images'
         and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'cow-images'
         and (storage.foldername(name))[1] = auth.uid()::text);
create policy payment_proofs_own_insert on storage.objects for insert
  with check (bucket_id = 'payment-proofs'
         and (storage.foldername(name))[1] = auth.uid()::text);
create policy payment_proofs_read on storage.objects for select
  using (bucket_id = 'payment-proofs'
         and ((storage.foldername(name))[1] = auth.uid()::text
              or public.is_platform_admin()));
create policy public_media_read on storage.objects for select
  using (bucket_id in ('product-images','media'));
create policy product_images_own on storage.objects for insert
  with check (bucket_id = 'product-images'
         and (storage.foldername(name))[1] = auth.uid()::text);
create policy media_admin_write on storage.objects for all
  using (bucket_id = 'media' and public.is_platform_admin())
  with check (bucket_id = 'media' and public.is_platform_admin());
