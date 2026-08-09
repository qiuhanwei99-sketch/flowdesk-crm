begin;

create extension if not exists pgcrypto;

create type public.company_status as enum ('lead', 'prospect', 'customer', 'inactive');
create type public.deal_stage as enum ('new', 'qualified', 'proposal', 'negotiation', 'won', 'lost');
create type public.activity_type as enum ('call', 'email', 'meeting', 'note');
create type public.task_status as enum ('open', 'completed');
create type public.task_priority as enum ('low', 'normal', 'high');

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'FlowDesk 用户',
  avatar_url text,
  demo_seeded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'display_name', ''), 'FlowDesk 用户')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

create table public.companies (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) >= 2),
  industry text,
  website text,
  phone text,
  email text,
  status public.company_status not null default 'lead',
  source text,
  address text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, name),
  unique (id, owner_id)
);

create table public.contacts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  company_id uuid,
  full_name text not null check (char_length(trim(full_name)) >= 2),
  job_title text,
  email text,
  phone text,
  is_primary boolean not null default false,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, owner_id),
  unique (owner_id, email),
  foreign key (company_id, owner_id)
    references public.companies (id, owner_id) on delete cascade
);

create table public.deals (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  company_id uuid not null,
  contact_id uuid,
  title text not null check (char_length(trim(title)) >= 2),
  value numeric(12, 2) not null default 0 check (value >= 0),
  currency text not null default 'CNY' check (currency = 'CNY'),
  stage public.deal_stage not null default 'new',
  probability smallint not null default 10 check (probability between 0 and 100),
  expected_close_date date,
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, title),
  unique (id, owner_id),
  foreign key (company_id, owner_id)
    references public.companies (id, owner_id) on delete cascade,
  foreign key (contact_id, owner_id)
    references public.contacts (id, owner_id) on delete cascade
);

create table public.deal_stage_history (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  deal_id uuid not null,
  from_stage public.deal_stage,
  to_stage public.deal_stage not null,
  changed_at timestamptz not null default now(),
  foreign key (deal_id, owner_id)
    references public.deals (id, owner_id) on delete cascade
);

create table public.activities (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  company_id uuid,
  contact_id uuid,
  deal_id uuid,
  type public.activity_type not null,
  subject text not null check (char_length(trim(subject)) >= 2),
  body text,
  occurred_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  foreign key (company_id, owner_id)
    references public.companies (id, owner_id) on delete cascade,
  foreign key (contact_id, owner_id)
    references public.contacts (id, owner_id) on delete cascade,
  foreign key (deal_id, owner_id)
    references public.deals (id, owner_id) on delete cascade
);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  company_id uuid,
  contact_id uuid,
  deal_id uuid,
  title text not null check (char_length(trim(title)) >= 2),
  description text,
  due_at timestamptz,
  priority public.task_priority not null default 'normal',
  status public.task_status not null default 'open',
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (company_id, owner_id)
    references public.companies (id, owner_id) on delete cascade,
  foreign key (contact_id, owner_id)
    references public.contacts (id, owner_id) on delete cascade,
  foreign key (deal_id, owner_id)
    references public.deals (id, owner_id) on delete cascade
);

create index companies_owner_id_idx on public.companies (owner_id);
create index contacts_owner_id_idx on public.contacts (owner_id);
create index deals_owner_stage_idx on public.deals (owner_id, stage);
create index deals_owner_close_date_idx on public.deals (owner_id, expected_close_date);
create index activities_owner_occurred_at_idx on public.activities (owner_id, occurred_at desc);
create index tasks_owner_status_due_at_idx on public.tasks (owner_id, status, due_at);

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute procedure public.set_updated_at();
create trigger companies_set_updated_at
  before update on public.companies
  for each row execute procedure public.set_updated_at();
create trigger contacts_set_updated_at
  before update on public.contacts
  for each row execute procedure public.set_updated_at();
create trigger deals_set_updated_at
  before update on public.deals
  for each row execute procedure public.set_updated_at();
create trigger tasks_set_updated_at
  before update on public.tasks
  for each row execute procedure public.set_updated_at();

create or replace function public.apply_deal_probability()
returns trigger
language plpgsql
as $$
begin
  new.probability = case new.stage
    when 'new' then 10
    when 'qualified' then 30
    when 'proposal' then 60
    when 'negotiation' then 80
    when 'won' then 100
    when 'lost' then 0
  end;
  return new;
end;
$$;

create trigger deals_apply_probability
  before insert or update of stage on public.deals
  for each row execute procedure public.apply_deal_probability();

create or replace function public.record_deal_stage_change()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.deal_stage_history (owner_id, deal_id, from_stage, to_stage)
    values (new.owner_id, new.id, null, new.stage);
  elsif old.stage is distinct from new.stage then
    insert into public.deal_stage_history (owner_id, deal_id, from_stage, to_stage)
    values (new.owner_id, new.id, old.stage, new.stage);
  end if;
  return new;
end;
$$;

create trigger deals_record_stage_change
  after insert or update of stage on public.deals
  for each row execute procedure public.record_deal_stage_change();

insert into public.profiles (id, display_name)
select
  id,
  coalesce(nullif(raw_user_meta_data ->> 'display_name', ''), 'FlowDesk 用户')
from auth.users
on conflict (id) do nothing;

alter table public.profiles enable row level security;
alter table public.companies enable row level security;
alter table public.contacts enable row level security;
alter table public.deals enable row level security;
alter table public.deal_stage_history enable row level security;
alter table public.activities enable row level security;
alter table public.tasks enable row level security;

create policy profiles_select_own on public.profiles
  for select using (id = auth.uid());
create policy profiles_update_own on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid());

create policy companies_owner_access on public.companies
  for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy contacts_owner_access on public.contacts
  for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy deals_owner_access on public.deals
  for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy deal_stage_history_owner_read on public.deal_stage_history
  for select using (owner_id = auth.uid());
create policy activities_owner_access on public.activities
  for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy tasks_owner_access on public.tasks
  for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());

grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.companies to authenticated;
grant select, insert, update, delete on public.contacts to authenticated;
grant select, insert, update, delete on public.deals to authenticated;
grant select on public.deal_stage_history to authenticated;
grant select, insert, update, delete on public.activities to authenticated;
grant select, insert, update, delete on public.tasks to authenticated;

create or replace function public.seed_demo_data()
returns jsonb
language plpgsql
security definer set search_path = public
as $$
declare
  current_user_id uuid := auth.uid();
  company_a uuid;
  company_b uuid;
  company_c uuid;
  company_d uuid;
  contact_a uuid;
  contact_b uuid;
  contact_c uuid;
begin
  if current_user_id is null then
    raise exception 'Authentication is required';
  end if;

  insert into public.profiles (id, display_name)
  values (current_user_id, 'FlowDesk 用户')
  on conflict (id) do nothing;

  if exists (
    select 1 from public.profiles
    where id = current_user_id and demo_seeded_at is not null
  ) then
    return jsonb_build_object('seeded', false, 'reason', 'already_seeded');
  end if;

  insert into public.companies (owner_id, name, industry, status, source, notes)
  values (current_user_id, '远山科技', '企业软件', 'customer', '官网咨询', '正在评估年度 CRM 订阅方案')
  on conflict (owner_id, name) do update set updated_at = now()
  returning id into company_a;

  insert into public.companies (owner_id, name, industry, status, source, notes)
  values (current_user_id, '木棉零售', '零售连锁', 'prospect', '活动报名', '关注客户服务流程和复购率')
  on conflict (owner_id, name) do update set updated_at = now()
  returning id into company_b;

  insert into public.companies (owner_id, name, industry, status, source, notes)
  values (current_user_id, '星河教育', '教育服务', 'prospect', '内容下载', '需要销售团队数据看板')
  on conflict (owner_id, name) do update set updated_at = now()
  returning id into company_c;

  insert into public.companies (owner_id, name, industry, status, source, notes)
  values (current_user_id, '青禾物流', '物流运输', 'lead', '转介绍', '首次沟通前准备行业案例')
  on conflict (owner_id, name) do update set updated_at = now()
  returning id into company_d;

  insert into public.contacts (owner_id, company_id, full_name, job_title, email, phone, is_primary)
  values (current_user_id, company_a, '沈知远', '运营总监', 'shenzhiyuan@example.com', '13800001001', true)
  on conflict (owner_id, email) do update set company_id = excluded.company_id
  returning id into contact_a;

  insert into public.contacts (owner_id, company_id, full_name, job_title, email, phone, is_primary)
  values (current_user_id, company_b, '陈思远', '客户体验负责人', 'chensiyuan@example.com', '13800001002', true)
  on conflict (owner_id, email) do update set company_id = excluded.company_id
  returning id into contact_b;

  insert into public.contacts (owner_id, company_id, full_name, job_title, email, phone, is_primary)
  values (current_user_id, company_c, '林晓月', '销售负责人', 'linxiaoyue@example.com', '13800001003', true)
  on conflict (owner_id, email) do update set company_id = excluded.company_id
  returning id into contact_c;

  insert into public.deals (owner_id, company_id, contact_id, title, value, stage, expected_close_date, description)
  values (current_user_id, company_a, contact_a, '年度 CRM 订阅项目', 128000, 'negotiation', current_date + 10, '等待采购和法务确认')
  on conflict (owner_id, title) do update set company_id = excluded.company_id, contact_id = excluded.contact_id, value = excluded.value, stage = excluded.stage, expected_close_date = excluded.expected_close_date;

  insert into public.deals (owner_id, company_id, contact_id, title, value, stage, expected_close_date, description)
  values (current_user_id, company_b, contact_b, '客户服务流程升级', 86000, 'proposal', current_date + 4, '已发送第一版报价方案')
  on conflict (owner_id, title) do update set company_id = excluded.company_id, contact_id = excluded.contact_id, value = excluded.value, stage = excluded.stage, expected_close_date = excluded.expected_close_date;

  insert into public.deals (owner_id, company_id, contact_id, title, value, stage, expected_close_date, description)
  values (current_user_id, company_c, contact_c, '销售团队数据看板', 52000, 'qualified', current_date + 8, '已确认关键指标范围')
  on conflict (owner_id, title) do update set company_id = excluded.company_id, contact_id = excluded.contact_id, value = excluded.value, stage = excluded.stage, expected_close_date = excluded.expected_close_date;

  insert into public.deals (owner_id, company_id, title, value, stage, expected_close_date, description)
  values (current_user_id, company_d, '跨区域客户管理试点', 36000, 'new', current_date + 14, '准备首次需求沟通')
  on conflict (owner_id, title) do update set company_id = excluded.company_id, value = excluded.value, stage = excluded.stage, expected_close_date = excluded.expected_close_date;

  insert into public.activities (owner_id, company_id, contact_id, type, subject, body, occurred_at)
  values
    (current_user_id, company_a, contact_a, 'meeting', '完成年度方案沟通', '客户认可销售管道和任务协作流程。', now() - interval '1 hour'),
    (current_user_id, company_b, contact_b, 'email', '发送报价方案', '等待客户反馈预算范围。', now() - interval '3 hours'),
    (current_user_id, company_c, contact_c, 'call', '确认看板指标', '确认销售漏斗和赢单率是首批指标。', now() - interval '1 day');

  insert into public.tasks (owner_id, company_id, title, due_at, priority, status)
  values
    (current_user_id, company_b, '跟进木棉零售报价反馈', now() + interval '4 hours', 'high', 'open'),
    (current_user_id, company_a, '整理远山科技会议纪要', now() + interval '8 hours', 'normal', 'open'),
    (current_user_id, company_c, '回访星河教育项目负责人', now() + interval '1 day', 'normal', 'completed'),
    (current_user_id, company_d, '准备青禾物流首次沟通材料', now() + interval '3 days', 'low', 'open');

  update public.profiles
  set demo_seeded_at = now()
  where id = current_user_id;

  return jsonb_build_object('seeded', true, 'companies', 4, 'deals', 4, 'tasks', 4);
end;
$$;

create or replace function public.reset_demo_data()
returns jsonb
language plpgsql
security definer set search_path = public
as $$
declare
  current_user_id uuid := auth.uid();
begin
  if current_user_id is null then
    raise exception 'Authentication is required';
  end if;

  delete from public.tasks where owner_id = current_user_id;
  delete from public.activities where owner_id = current_user_id;
  delete from public.deals where owner_id = current_user_id;
  delete from public.contacts where owner_id = current_user_id;
  delete from public.companies where owner_id = current_user_id;
  update public.profiles set demo_seeded_at = null where id = current_user_id;

  return jsonb_build_object('reset', true);
end;
$$;

revoke all on function public.seed_demo_data() from public;
revoke all on function public.reset_demo_data() from public;
grant execute on function public.seed_demo_data() to authenticated;
grant execute on function public.reset_demo_data() to authenticated;

commit;
