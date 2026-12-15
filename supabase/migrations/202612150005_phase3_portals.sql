-- COWLY Phase 3: vet/dairy portals, order hardening, atomic feed
-- consumption, farm-member cow-photo access, grant hygiene.
-- Default-deny throughout: a veterinarian or dairy company reaches farm
-- data ONLY through a link the farm owner/admin approved. Nobody can
-- approve their own link (update policies are farm-admin-only and a guard
-- trigger pins the link parties).

-- ---------- profile directory fields (vet credentials / company info) ----------
alter table public.profiles
  add column if not exists bio text,
  add column if not exists credentials text,
  add column if not exists license_number text,
  add column if not exists specialization text,
  add column if not exists organization_name text,
  add column if not exists city text,
  add column if not exists country text,
  add column if not exists is_directory_visible boolean not null default false;

-- Directory profiles are readable by signed-in users only when the owner
-- opted in. Self/admin read already exists (profiles_select).
create policy profiles_directory_select on public.profiles for select
  using (auth.uid() is not null and is_directory_visible and is_active
         and role in ('veterinarian','dairy_company','supplier'));

-- ---------- farm discoverability for cooperation requests ----------
alter table public.farms
  add column if not exists is_discoverable boolean not null default false;

create or replace function public.current_user_role() returns public.user_role
language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid() and is_active
$$;

-- Vets/dairy companies may see basic rows of farms that opted in to being
-- discovered, solely so they can send a cooperation request. Operational
-- tables stay behind can_read_farm / approved-link policies.
create policy farms_discoverable_select on public.farms for select
  using (is_discoverable
         and public.current_user_role() in ('veterinarian','dairy_company'));

-- ---------- approved dairy link helper + scoped access ----------
create or replace function public.has_approved_dairy_link(p_farm uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.dairy_company_links
                 where farm_id = p_farm and company_user_id = auth.uid()
                   and status = 'approved')
$$;

-- Company sees the farm row and its milk deliveries only (not cows/health/
-- finance): milk_deliveries already has farm-member policies; add the
-- approved-company ones alongside (policies are OR-ed).
create policy farms_dairy_link_select on public.farms for select
  using (public.has_approved_dairy_link(id));
create policy milk_deliveries_dairy_select on public.milk_deliveries for select
  using (public.has_approved_dairy_link(farm_id));
create policy milk_deliveries_dairy_insert on public.milk_deliveries for insert
  with check (public.has_approved_dairy_link(farm_id));
create policy milk_deliveries_dairy_update on public.milk_deliveries for update
  using (public.has_approved_dairy_link(farm_id))
  with check (public.has_approved_dairy_link(farm_id));
-- Invoices tied to an approved dairy link are visible to the company, and
-- the company may issue invoices for that farm (issuer = itself).
create policy invoices_dairy_select on public.invoices for select
  using (farm_id is not null and public.has_approved_dairy_link(farm_id));
create policy invoices_dairy_insert on public.invoices for insert
  with check (issuer_id = auth.uid() and farm_id is not null
              and public.has_approved_dairy_link(farm_id));

-- ---------- link guards: parties pinned, decision by farm admin only ------
create or replace function public.guard_vet_link() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.farm_id is distinct from old.farm_id
     or new.veterinarian_id is distinct from old.veterinarian_id then
    raise exception 'Link parties cannot be changed';
  end if;
  if new.status is distinct from old.status
     and not (public.is_farm_admin(old.farm_id) or public.is_platform_admin()) then
    raise exception 'Only a farm admin can decide a cooperation request';
  end if;
  if new.status = 'approved' and old.status is distinct from 'approved' then
    new.approved_by := auth.uid();
  end if;
  return new;
end $$;
create trigger vet_links_guard before update on public.vet_farm_links
  for each row execute function public.guard_vet_link();

create or replace function public.guard_dairy_link() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.farm_id is distinct from old.farm_id
     or new.company_user_id is distinct from old.company_user_id then
    raise exception 'Link parties cannot be changed';
  end if;
  if new.status is distinct from old.status
     and not (public.is_farm_admin(old.farm_id) or public.is_platform_admin()) then
    raise exception 'Only a farm admin can decide a cooperation request';
  end if;
  return new;
end $$;
create trigger dairy_links_guard before update on public.dairy_company_links
  for each row execute function public.guard_dairy_link();

-- A vet may only work with farms that approved them: tighten visit writes
-- (previously any vet could write a visit for any farm).
drop policy vet_visits_write on public.vet_visits;
create policy vet_visits_write on public.vet_visits for all
  using ((veterinarian_id = auth.uid() and public.has_approved_vet_link(farm_id))
         or public.is_farm_admin(farm_id) or public.is_platform_admin())
  with check ((veterinarian_id = auth.uid() and public.has_approved_vet_link(farm_id))
         or public.is_farm_admin(farm_id) or public.is_platform_admin());

-- ---------- market order transition guard ----------
create or replace function public.guard_order_transition() returns trigger
language plpgsql security definer set search_path = public as $$
declare actor text;
begin
  if new.buyer_id is distinct from old.buyer_id
     or new.seller_id is distinct from old.seller_id
     or new.total is distinct from old.total
     or new.currency is distinct from old.currency then
    raise exception 'Order parties and total cannot be changed';
  end if;
  if new.status is not distinct from old.status then return new; end if;
  if public.is_platform_admin() then return new; end if;
  actor := case when auth.uid() = old.seller_id then 'seller'
                when auth.uid() = old.buyer_id then 'buyer' end;
  if actor is null then raise exception 'Not a party to this order'; end if;
  if not (
    (actor = 'seller' and (
      (old.status = 'pending'   and new.status in ('confirmed','cancelled')) or
      (old.status = 'confirmed' and new.status in ('shipped','cancelled')) or
      (old.status = 'shipped'   and new.status = 'delivered')))
    or
    (actor = 'buyer' and old.status in ('pending','confirmed')
     and new.status = 'cancelled')
  ) then
    raise exception 'Invalid order status transition % -> % for %',
      old.status, new.status, actor;
  end if;
  return new;
end $$;
create trigger market_orders_guard before update on public.market_orders
  for each row execute function public.guard_order_transition();

-- ---------- counterparty notifications (no direct insert policy) ----------
-- Notifications have no INSERT policy for clients; these security-definer
-- RPCs let a party notify ONLY the verified counterparty of an order/link
-- they belong to, with server-composed text and duplicate suppression.
create or replace function public.notify_order_counterparty(p_order_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare o public.market_orders; target uuid; status_ar text;
begin
  select * into o from public.market_orders where id = p_order_id;
  if not found then raise exception 'Order not found'; end if;
  if auth.uid() = o.seller_id then target := o.buyer_id;
  elsif auth.uid() = o.buyer_id then target := o.seller_id;
  else raise exception 'Not a party to this order'; end if;
  status_ar := case o.status
    when 'pending' then 'بانتظار تأكيد البائع' when 'confirmed' then 'مؤكد'
    when 'shipped' then 'قيد الشحن' when 'delivered' then 'تم التسليم'
    when 'cancelled' then 'ملغى' end;
  if exists (select 1 from public.notifications
             where user_id = target and kind = 'order_status'
               and data->>'order_id' = o.id::text
               and data->>'status' = o.status::text) then
    return;
  end if;
  insert into public.notifications (user_id, kind, title_ar, body_ar, data)
  values (target, 'order_status', 'تحديث حالة الطلب',
          'أصبحت حالة طلبك: ' || status_ar,
          jsonb_build_object('order_id', o.id, 'status', o.status));
end $$;
revoke all on function public.notify_order_counterparty(uuid) from public;
grant execute on function public.notify_order_counterparty(uuid) to authenticated;

create or replace function public.notify_link_counterparty(
  p_kind text, p_link_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare target uuid; link_status text; farm_name text; owner uuid;
begin
  if p_kind = 'vet' then
    select l.veterinarian_id, l.status, f.name, f.owner_id
      into target, link_status, farm_name, owner
      from public.vet_farm_links l join public.farms f on f.id = l.farm_id
      where l.id = p_link_id;
  elsif p_kind = 'dairy' then
    select l.company_user_id, l.status, f.name, f.owner_id
      into target, link_status, farm_name, owner
      from public.dairy_company_links l join public.farms f on f.id = l.farm_id
      where l.id = p_link_id;
  else raise exception 'Unknown link kind'; end if;
  if target is null then raise exception 'Link not found'; end if;
  -- Requester notifies farm owner; farm side notifies requester.
  if auth.uid() = target then
    insert into public.notifications (user_id, kind, title_ar, body_ar, data)
    select owner, 'link_request', 'طلب تعاون جديد',
           'وصلك طلب تعاون لمزرعة ' || farm_name,
           jsonb_build_object('link_id', p_link_id, 'link_kind', p_kind)
    where not exists (select 1 from public.notifications
      where user_id = owner and kind = 'link_request'
        and data->>'link_id' = p_link_id::text);
  elsif public.is_farm_admin(
      (select farm_id from public.vet_farm_links where id = p_link_id)
      ) or public.is_farm_admin(
      (select farm_id from public.dairy_company_links where id = p_link_id))
      or public.is_platform_admin() then
    insert into public.notifications (user_id, kind, title_ar, body_ar, data)
    select target, 'link_decision', 'قرار طلب التعاون',
           case link_status when 'approved' then 'تمت الموافقة على تعاونك مع مزرعة '
             when 'rejected' then 'تم رفض طلب تعاونك مع مزرعة '
             when 'revoked' then 'تم إنهاء تعاونك مع مزرعة '
             else 'تحدّث طلب تعاونك مع مزرعة ' end || farm_name,
           jsonb_build_object('link_id', p_link_id, 'link_kind', p_kind,
                              'status', link_status)
    where not exists (select 1 from public.notifications
      where user_id = target and kind = 'link_decision'
        and data->>'link_id' = p_link_id::text
        and data->>'status' = link_status);
  else
    raise exception 'Not a party to this link';
  end if;
end $$;
revoke all on function public.notify_link_counterparty(text, uuid) from public;
grant execute on function public.notify_link_counterparty(text, uuid) to authenticated;

-- ---------- atomic feed consumption ----------
create or replace function public.consume_feed(
  p_feed_item_id uuid, p_quantity numeric,
  p_consumed_on date default current_date, p_cow_id uuid default null
) returns public.feed_consumption
language plpgsql security definer set search_path = public as $$
declare item public.feed_items; row public.feed_consumption;
begin
  if p_quantity is null or p_quantity <= 0 then
    raise exception 'Consumption quantity must be positive';
  end if;
  select * into item from public.feed_items where id = p_feed_item_id for update;
  if not found then raise exception 'Feed item not found'; end if;
  if not (public.is_farm_member(item.farm_id) or public.is_platform_admin()) then
    raise exception 'Not a member of this farm';
  end if;
  if p_cow_id is not null and not exists (
    select 1 from public.cows where id = p_cow_id and farm_id = item.farm_id) then
    raise exception 'Cow does not belong to this farm';
  end if;
  if p_quantity > item.quantity then
    raise exception 'Consumption exceeds available stock';
  end if;
  update public.feed_items
    set quantity = quantity - p_quantity where id = item.id;
  insert into public.feed_consumption
    (farm_id, feed_item_id, cow_id, quantity, consumed_on)
  values (item.farm_id, item.id, p_cow_id, p_quantity, p_consumed_on)
  returning * into row;
  return row;
end $$;
revoke all on function public.consume_feed(uuid, numeric, date, uuid) from public;
grant execute on function public.consume_feed(uuid, numeric, date, uuid) to authenticated;

-- ---------- cow-images: farm members can read farm cow photos ----------
-- New uploads use path farm_id/cow_id-timestamp.ext. Legacy uploads used
-- uploader_id/... and are matched through cows.photo_url, so existing
-- photos become readable by the farm's members (and approved vets via
-- can_read_farm) without moving files. Writes require farm membership for
-- farm-prefixed paths; legacy own-folder writes keep working.
drop policy cow_images_own on storage.objects;
create policy cow_images_select on storage.objects for select
  using (bucket_id = 'cow-images' and (
    (storage.foldername(name))[1] = auth.uid()::text
    or exists (select 1 from public.cows c
               where c.photo_url = name and public.can_read_farm(c.farm_id))
    or public.is_platform_admin()));
create policy cow_images_insert on storage.objects for insert
  with check (bucket_id = 'cow-images' and (
    (storage.foldername(name))[1] = auth.uid()::text
    or public.is_farm_member(((storage.foldername(name))[1])::uuid)));
create policy cow_images_update on storage.objects for update
  using (bucket_id = 'cow-images' and (
    (storage.foldername(name))[1] = auth.uid()::text
    or public.is_farm_admin(((storage.foldername(name))[1])::uuid)
    or public.is_platform_admin()));
create policy cow_images_delete on storage.objects for delete
  using (bucket_id = 'cow-images' and (
    (storage.foldername(name))[1] = auth.uid()::text
    or public.is_farm_admin(((storage.foldername(name))[1])::uuid)
    or public.is_platform_admin()));

-- ---------- grant hygiene ----------
-- API roles never need these; TRUNCATE would bypass RLS on direct access.
revoke truncate, references, trigger on all tables in schema public
  from anon, authenticated;
alter default privileges in schema public
  revoke truncate, references, trigger on tables from anon, authenticated;
