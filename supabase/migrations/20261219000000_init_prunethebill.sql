-- PruneTheBill initial schema: reports (no PII), leads (isolated PII),
-- persistent rate_limits, and atomic daily_llm_spend (<$5/day cap).

create extension if not exists pgcrypto;

-- 1. Public-safe anonymized reports (zero email, company name, or role)
create table if not exists public.reports (
  id text primary key check (id ~ '^[a-zA-Z0-9_-]{8,32}$'),
  workload_lines jsonb not null,
  audit_summary jsonb not null,
  current_monthly_spend numeric(14, 4) not null check (current_monthly_spend >= 0),
  self_serve_optimized_spend numeric(14, 4) not null check (self_serve_optimized_spend >= 0),
  final_monthly_spend_meterline numeric(14, 4) not null check (final_monthly_spend_meterline >= 0),
  self_serve_monthly_savings numeric(14, 4) not null check (self_serve_monthly_savings >= 0),
  total_monthly_savings numeric(14, 4) not null check (total_monthly_savings >= 0),
  total_annual_savings numeric(14, 4) not null check (total_annual_savings >= 0),
  savings_bucket text not null check (savings_bucket in ('high_meterline', 'standard', 'already_efficient')),
  created_at timestamptz not null default now()
);

create index if not exists idx_reports_created_at on public.reports (created_at desc);

-- 2. Isolated leads table (PII strictly separated from public reports)
create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  report_id text not null references public.reports(id) on delete cascade,
  email text not null,
  company_name text,
  role text,
  monthly_spend_band text,
  alert_opt_in boolean not null default false,
  meterline_call_requested boolean not null default false,
  email_status text not null default 'pending' check (email_status in ('pending', 'sent', 'skipped_unconfigured', 'failed')),
  created_at timestamptz not null default now()
);

create index if not exists idx_leads_report_id on public.leads (report_id);
create index if not exists idx_leads_created_at on public.leads (created_at desc);

-- 3. Per-IP sliding bucket rate limits shared across serverless instances
create table if not exists public.rate_limits (
  bucket_key text not null,
  window_start timestamptz not null,
  hit_count integer not null default 1 check (hit_count >= 0),
  primary key (bucket_key, window_start)
);

-- 4. Persistent global daily LLM spend tracker (<$5/day ceiling)
create table if not exists public.daily_llm_spend (
  utc_date date primary key,
  requests_count integer not null default 0 check (requests_count >= 0),
  spent_usd numeric(12, 6) not null default 0 check (spent_usd >= 0),
  updated_at timestamptz not null default now()
);

-- Enable RLS on every table with zero anon/authenticated policies (service_role server-only)
alter table public.reports enable row level security;
alter table public.leads enable row level security;
alter table public.rate_limits enable row level security;
alter table public.daily_llm_spend enable row level security;

-- Atomic rate limit RPC
create or replace function public.consume_rate_limit(
  p_bucket_key text,
  p_max_requests integer,
  p_window_seconds integer
)
returns jsonb
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_window_start timestamptz;
  v_count integer;
  v_retry_seconds integer;
begin
  if p_window_seconds <= 0 or p_max_requests <= 0 then
    raise exception 'Invalid rate limit parameters';
  end if;

  v_window_start := to_timestamp(
    floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds
  );

  insert into public.rate_limits (bucket_key, window_start, hit_count)
  values (p_bucket_key, v_window_start, 1)
  on conflict (bucket_key, window_start)
  do update set hit_count = public.rate_limits.hit_count + 1
  returning hit_count into v_count;

  -- Opportunistic cleanup of expired buckets (>24h old)
  delete from public.rate_limits
  where window_start < now() - interval '24 hours';

  v_retry_seconds := greatest(
    1,
    ceil(extract(epoch from (v_window_start + make_interval(secs => p_window_seconds) - now())))::integer
  );

  return jsonb_build_object(
    'allowed', v_count <= p_max_requests,
    'remaining', greatest(0, p_max_requests - v_count),
    'retry_after_seconds', case when v_count <= p_max_requests then 0 else v_retry_seconds end
  );
end;
$$;

-- Atomic daily LLM budget reservation RPC (prevents concurrent bursts bypassing $5/day cap)
create or replace function public.reserve_daily_llm_budget(
  p_budget_usd numeric,
  p_max_requests integer,
  p_reserve_usd numeric
)
returns jsonb
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_today date := (now() at time zone 'utc')::date;
  v_budget numeric := least(4.90::numeric, greatest(0.01::numeric, p_budget_usd));
  v_row public.daily_llm_spend%rowtype;
begin
  insert into public.daily_llm_spend (utc_date, requests_count, spent_usd)
  values (v_today, 0, 0)
  on conflict (utc_date) do nothing;

  select * into v_row
  from public.daily_llm_spend
  where utc_date = v_today
  for update;

  if v_row.requests_count >= p_max_requests then
    return jsonb_build_object(
      'allowed', false,
      'estimated_spend_usd', v_row.spent_usd,
      'daily_budget_usd', v_budget,
      'requests_today', v_row.requests_count,
      'max_requests_per_day', p_max_requests,
      'reason', 'Daily AI intake request limit reached.'
    );
  end if;

  if v_row.spent_usd + p_reserve_usd > v_budget then
    return jsonb_build_object(
      'allowed', false,
      'estimated_spend_usd', v_row.spent_usd,
      'daily_budget_usd', v_budget,
      'requests_today', v_row.requests_count,
      'max_requests_per_day', p_max_requests,
      'reason', 'Daily LLM spend safety cap reached.'
    );
  end if;

  update public.daily_llm_spend
  set
    requests_count = requests_count + 1,
    spent_usd = spent_usd + p_reserve_usd,
    updated_at = now()
  where utc_date = v_today
  returning * into v_row;

  return jsonb_build_object(
    'allowed', true,
    'estimated_spend_usd', v_row.spent_usd,
    'daily_budget_usd', v_budget,
    'requests_today', v_row.requests_count,
    'max_requests_per_day', p_max_requests
  );
end;
$$;

-- Reconcile reserved spend against measured token usage
create or replace function public.reconcile_daily_llm_spend(
  p_reserve_usd numeric,
  p_actual_usd numeric
)
returns void
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_today date := (now() at time zone 'utc')::date;
begin
  update public.daily_llm_spend
  set
    spent_usd = greatest(0::numeric, spent_usd - p_reserve_usd + greatest(0::numeric, p_actual_usd)),
    updated_at = now()
  where utc_date = v_today;
end;
$$;

revoke execute on function public.consume_rate_limit(text, integer, integer) from public, anon, authenticated;
revoke execute on function public.reserve_daily_llm_budget(numeric, integer, numeric) from public, anon, authenticated;
revoke execute on function public.reconcile_daily_llm_spend(numeric, numeric) from public, anon, authenticated;

grant execute on function public.consume_rate_limit(text, integer, integer) to service_role;
grant execute on function public.reserve_daily_llm_budget(numeric, integer, numeric) to service_role;
grant execute on function public.reconcile_daily_llm_spend(numeric, numeric) to service_role;
