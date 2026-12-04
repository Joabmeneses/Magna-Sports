-- Magna Arena · Predicción de la llave (Champions y torneos con eliminatoria)
-- Pégalo completo en Supabase → SQL Editor → New query y pulsa Run. Solo crea cosas nuevas: no borra ni cambia datos actuales.
-- Ya aplicado en la base de datos (migración predicciones_y_clasificacion). Incluye la predicción de la fase de liga: kind 'zone', ref = equipo, pick 1 = directo, 2 = play-off.
-- Cada usuario elige su campeón (antes de que empiece la eliminatoria) y el ganador de cada cruce (antes de que empiece ese partido).
-- Los puntos se calculan en la página con los resultados; los premios en Bits los entrega el administrador desde el panel.

create table if not exists public.pred_picks (
  account_id uuid not null references public.accounts(id) on delete cascade,
  tour_id integer not null,
  kind text not null check (kind in ('match','champion','zone')),
  ref integer not null default 0,
  pick integer not null,
  at timestamptz not null default now(),
  primary key (account_id, tour_id, kind, ref)
);
alter table public.pred_picks enable row level security;
revoke all on public.pred_picks from anon, authenticated;

-- ¿ya empezó el partido? (estado distinto de programado, o la hora ya pasó)
create or replace function public._pred_locked(m jsonb) returns boolean
language sql immutable set search_path to '' as $$
  select coalesce(m->>'status', '') <> 'scheduled'
      or (nullif(m->>'at', '') is not null and (replace(m->>'at', ' ', 'T') || 'Z')::timestamptz <= now());
$$;

-- ¿sigue abierta la elección de campeón? (hasta que empiece la eliminatoria)
create or replace function public._pred_champ_open(c jsonb) returns boolean
language sql immutable set search_path to '' as $$
  select coalesce(c->>'status', '') not in ('done', 'finished')
     and coalesce(c->'state'->>'phase', '') in ('', 'groups', 'league', 'playoff');
$$;

create or replace function public.pred_save(p_tour integer, p_kind text, p_ref integer, p_pick integer) returns void
language plpgsql security definer set search_path to '' as $$
declare st jsonb; c jsonb; m jsonb; uid uuid := auth.uid();
begin
  if uid is null or not exists (select 1 from public.accounts a where a.id = uid) then raise exception 'Entra con tu cuenta para jugar'; end if;
  select data into st from public.site_state where id = 1;
  select x into c from jsonb_array_elements(st->'tournaments') x where (x->>'id')::int = p_tour;
  if c is null then raise exception 'Ese torneo no existe'; end if;
  if p_kind = 'champion' then
    if not public._pred_champ_open(c) then raise exception 'La elección de campeón ya cerró: empezó la eliminatoria'; end if;
    if not exists (select 1 from jsonb_array_elements(c->'teamIds') t where t::text::int = p_pick) then raise exception 'Ese equipo no juega este torneo'; end if;
    p_ref := 0;
  elsif p_kind = 'match' then
    select x into m from jsonb_array_elements(st->'matches') x where (x->>'id')::int = p_ref and x->>'type' = 'tournament' and (x->>'cid')::int = p_tour;
    if m is null then raise exception 'Ese partido no es de este torneo'; end if;
    if m ? 'group' and nullif(m->>'group', '') is not null then raise exception 'Solo se predicen los cruces de eliminatoria'; end if;
    if public._pred_locked(m) then raise exception 'Ese partido ya empezó: la predicción está cerrada'; end if;
    if p_pick not in ((m->>'home')::int, (m->>'away')::int) then raise exception 'Elige uno de los dos equipos del cruce'; end if;
  else raise exception 'Tipo de predicción no válido'; end if;
  insert into public.pred_picks(account_id, tour_id, kind, ref, pick) values (uid, p_tour, p_kind, p_ref, p_pick)
  on conflict (account_id, tour_id, kind, ref) do update set pick = excluded.pick, at = now();
end $$;

create or replace function public.pred_mine(p_tour integer) returns table(kind text, ref integer, pick integer)
language sql stable security definer set search_path to '' as $$
  select p.kind, p.ref, p.pick from public.pred_picks p where p.account_id = auth.uid() and p.tour_id = p_tour;
$$;

-- tabla pública: solo muestra las elecciones que ya están cerradas (para que nadie copie)
create or replace function public.pred_board(p_tour integer) returns table(display_name text, player_id integer, picks jsonb, total integer)
language plpgsql stable security definer set search_path to '' as $$
declare st jsonb; c jsonb;
begin
  select data into st from public.site_state where id = 1;
  select x into c from jsonb_array_elements(st->'tournaments') x where (x->>'id')::int = p_tour;
  return query
    select a.display_name, a.player_id,
      coalesce(jsonb_agg(jsonb_build_object('k', p.kind, 'r', p.ref, 'p', p.pick)) filter (where
        (p.kind = 'champion' and not public._pred_champ_open(c)) or
        (p.kind = 'match' and exists (select 1 from jsonb_array_elements(st->'matches') m where (m->>'id')::int = p.ref and public._pred_locked(m)))), '[]'::jsonb),
      count(*)::int
    from public.pred_picks p join public.accounts a on a.id = p.account_id
    where p.tour_id = p_tour group by a.id, a.display_name, a.player_id;
end $$;

-- para el panel: lo mismo pero con el id de la cuenta (para entregar los premios)
create or replace function public.admin_pred_board(p_tour integer) returns table(account_id uuid, display_name text, player_id integer, picks jsonb)
language plpgsql stable security definer set search_path to '' as $$
begin
  if not public.is_admin() then raise exception 'Solo administradores'; end if;
  return query select a.id, a.display_name, a.player_id, jsonb_agg(jsonb_build_object('k', p.kind, 'r', p.ref, 'p', p.pick))
    from public.pred_picks p join public.accounts a on a.id = p.account_id where p.tour_id = p_tour group by a.id, a.display_name, a.player_id;
end $$;

revoke all on function public._pred_locked(jsonb), public._pred_champ_open(jsonb) from public, anon, authenticated;
revoke all on function public.pred_save(integer, text, integer, integer), public.pred_mine(integer), public.pred_board(integer), public.admin_pred_board(integer) from public, anon;
grant execute on function public.pred_save(integer, text, integer, integer), public.pred_mine(integer), public.admin_pred_board(integer) to authenticated;
grant execute on function public.pred_board(integer) to anon, authenticated;

-- Llave completa (migración pred_llave_completa, ya aplicada): kind 'tie' para eliminatorias a ida y vuelta (p. ej. OmegaCup).
-- ref = tamaño de la ronda*100 + número de llave (8xx cuartos, 4xx semis, 200 final); pick = equipo que pasa (0 = borrar).
-- Cada llave se cierra cuando empieza su partido de ida; las elecciones se ven en la tabla pública al cerrarse.
