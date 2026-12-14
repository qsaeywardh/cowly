-- Seed: plan structure + feature flags only.
-- Prices are intentionally 0 with price_configured=false until the owner
-- sets real prices in the admin panel. No price is invented here.
insert into public.plans (code, name_ar, name_en, description_ar, limits, sort_order)
values
  ('free', 'المجانية', 'FREE', 'الميزات الأساسية وحدود استخدام محددة',
   '{"maxCows":10,"maxFarms":1,"maxMembers":1}'::jsonb, 1),
  ('starter', 'الأساسية', 'STARTER', 'إدارة الأبقار والإنتاج والسجلات',
   '{"maxCows":100,"maxFarms":1,"maxMembers":3}'::jsonb, 2),
  ('pro', 'الاحترافية', 'PRO', 'إدارة متقدمة وتقارير وموظفون',
   '{"maxCows":1000,"maxFarms":3,"maxMembers":15}'::jsonb, 3),
  ('enterprise', 'المؤسسات', 'ENTERPRISE', 'عدة مزارع وحسابات متعددة وتقارير مؤسساتية',
   '{"maxCows":null,"maxFarms":null,"maxMembers":null}'::jsonb, 4)
on conflict (code) do nothing;

insert into public.feature_flags (key, description_ar, enabled_for_plans) values
  ('cow_management', 'إدارة الأبقار', '{free,starter,pro,enterprise}'),
  ('milk_production', 'إنتاج الحليب', '{free,starter,pro,enterprise}'),
  ('vet_care', 'الرعاية البيطرية', '{starter,pro,enterprise}'),
  ('breeding', 'التلقيح والولادة', '{starter,pro,enterprise}'),
  ('feed_inventory', 'الأعلاف والمخزون', '{starter,pro,enterprise}'),
  ('finance', 'الإدارة المالية', '{pro,enterprise}'),
  ('market', 'السوق التجاري', '{free,starter,pro,enterprise}'),
  ('cow_ai', 'مساعد Cow AI', '{pro,enterprise}'),
  ('offline_mode', 'العمل دون إنترنت', '{starter,pro,enterprise}'),
  ('advanced_reports', 'تقارير متقدمة', '{pro,enterprise}'),
  ('multi_farm', 'إدارة عدة مزارع', '{pro,enterprise}'),
  ('team_members', 'أعضاء الفريق', '{pro,enterprise}'),
  ('dairy_company', 'واجهة شركات الألبان', '{enterprise}'),
  ('vet_portal', 'واجهة الطبيب البيطري', '{pro,enterprise}')
on conflict (key) do nothing;

-- Founder placeholder row: name/title only, unpublished, no invented bio.
insert into public.founder_profile (full_name, title_en, is_published)
select 'أحمد الحرك', 'Founder of COWLY', false
where not exists (select 1 from public.founder_profile);
