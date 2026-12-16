-- ============================================================================
-- Dragon Arena 2D (v17.2) — Supabase Schema & Row-Level Security (RLS)
-- Cole este arquivo no SQL Editor do seu projeto Supabase e execute.
-- ============================================================================

-- 1. Perfis de Carreira Multi-Dispositivo (PC <-> Celular)
create table if not exists public.player_profiles (
    user_id uuid primary key references auth.users(id) on delete cascade,
    display_name text,
    profile_json jsonb not null default '{}'::jsonb,
    updated_at timestamptz not null default now()
);

create or replace function public.da_set_updated_at()
returns trigger
language plpgsql
as $$
begin
    new.updated_at = now();
    return new;
end;
$$;

drop trigger if exists trg_da_player_profiles_updated_at on public.player_profiles;
create trigger trg_da_player_profiles_updated_at
before update on public.player_profiles
for each row
execute function public.da_set_updated_at();

alter table public.player_profiles enable row level security;

drop policy if exists "da_profiles_select_own" on public.player_profiles;
create policy "da_profiles_select_own"
on public.player_profiles
for select
to authenticated
using (auth.uid() = user_id);

drop policy if exists "da_profiles_insert_own" on public.player_profiles;
create policy "da_profiles_insert_own"
on public.player_profiles
for insert
to authenticated
with check (auth.uid() = user_id);

drop policy if exists "da_profiles_update_own" on public.player_profiles;
create policy "da_profiles_update_own"
on public.player_profiles
for update
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "da_profiles_delete_own" on public.player_profiles;
create policy "da_profiles_delete_own"
on public.player_profiles
for delete
to authenticated
using (auth.uid() = user_id);

-- 2. Telemetria Anonimizada de Partidas (Somente Insert Público Controlado)
create table if not exists public.match_analytics (
    id bigint generated always as identity primary key,
    created_at timestamptz not null default now(),
    versao text,
    modo text,
    dificuldade text,
    arena_id text,
    hp_bars int,
    lutador_p1 text,
    lutador_p2 text,
    vencedor text,
    duracao_s numeric,
    dano_p1 numeric,
    dano_p2 numeric,
    defesas_perfeitas int,
    escapes_combo int,
    plataforma text
);

create index if not exists idx_da_match_analytics_created_at
    on public.match_analytics (created_at desc);

create index if not exists idx_da_match_analytics_versao_modo
    on public.match_analytics (versao, modo);

alter table public.match_analytics enable row level security;

-- Permite apenas INSERT controlado para anon e authenticated (sem expor dados pessoais).
-- Nenhuma policy de SELECT/UPDATE/DELETE para roles públicos: leitura apenas para admins no Painel Supabase / service_role.
drop policy if exists "da_analytics_insert_controlled" on public.match_analytics;
create policy "da_analytics_insert_controlled"
on public.match_analytics
for insert
to anon, authenticated
with check (
    versao is not null
    and length(versao) <= 24
    and modo is not null
    and length(modo) <= 40
    and lutador_p1 is not null
    and length(trim(lutador_p1)) > 0
    and length(lutador_p1) <= 64
    and lutador_p2 is not null
    and length(trim(lutador_p2)) > 0
    and length(lutador_p2) <= 64
    and vencedor is not null
    and length(trim(vencedor)) > 0
    and length(vencedor) <= 24
    and (duracao_s is null or (duracao_s >= 0 and duracao_s <= 86400))
    and (hp_bars is null or (hp_bars >= 1 and hp_bars <= 5))
    and (dano_p1 is null or dano_p1 >= 0)
    and (dano_p2 is null or dano_p2 >= 0)
    and (defesas_perfeitas is null or defesas_perfeitas >= 0)
    and (escapes_combo is null or escapes_combo >= 0)
);
