-- =====================================================================
-- Magna Arena · Mercado de fichajes v2
-- Precios escalables, cláusula de rescisión, subastas de agentes libres, comisión en ventas,
-- consentimiento del jugador, préstamos, límite de fichajes por ventana, mínimo de plantilla,
-- contraofertas, lista de transferibles, ofertas que vencen y apertura programada.
--
-- Todo vive en site_state.data:
--   mrules   reglas que ajusta el admin (ver _mk_rules)
--   market   { open, opens, closes, since }
--   offers   ofertas de compra o préstamo (pending, countered, accepted, rejected, cancelled, expired)
--   auctions subastas de agentes libres (open, done, void)
--   deals    traspasos cerrados que esperan el sí del jugador (awaiting, done, rejected, cancelled)
--   moves    registro de traspasos hechos (para contar los fichajes de cada ventana)
-- Las ofertas y las pujas que van ganando apartan Bucks (no se descuentan).
-- Un traspaso cerrado sí descuenta los Bucks al comprador y los guarda hasta que el jugador responde.
-- Se puede correr varias veces sin problema.
-- =====================================================================

create or replace function public._mk_now() returns text language sql stable set search_path to '' as $$
  select to_char(now() at time zone 'utc', 'YYYY-MM-DD HH24:MI:SS');
$$;
create or replace function public._mk_at(h numeric) returns text language sql stable set search_path to '' as $$
  select to_char(now() at time zone 'utc' + make_interval(secs => h * 3600), 'YYYY-MM-DD HH24:MI:SS');
$$;

-- Apertura programada: con "opens" el mercado queda abierto pero no deja fichar hasta esa hora.
create or replace function public._ss_market_open(st jsonb) returns boolean language sql stable set search_path to '' as $$
  select coalesce((st->'market'->>'open')::boolean, false)
    and (st->'market'->>'opens' is null or ((st->'market'->>'opens')::timestamp at time zone 'UTC') <= now())
    and (st->'market'->>'closes' is null or ((st->'market'->>'closes')::timestamp at time zone 'UTC') > now());
$$;

create or replace function public._mk_rules(st jsonb) returns jsonb language sql immutable set search_path to '' as $$
  select '{"priceX":"auto","clauseX":2,"fee":10,"maxSigns":2,"minSquad":3,"consent":true,"auctionH":24,"buyNowX":1.5,"offerH":48,"consentH":48}'::jsonb || coalesce(st->'mrules', '{}'::jsonb);
$$;
create or replace function public._mk_r(st jsonb, k text) returns numeric language sql immutable set search_path to '' as $$
  select (public._mk_rules(st)->>k)::numeric;
$$;

-- Niveles: Bronce 0-39, Plata 40-59, Oro 60-79, Élite 80-100, Leyenda 101-113.
create or replace function public._tier_rank(media numeric) returns integer language sql immutable set search_path to '' as $$
  select case when media >= 101 then 4 when media >= 80 then 3 when media >= 60 then 2 when media >= 40 then 1 else 0 end;
$$;
create or replace function public._level_rank(lv text) returns integer language sql immutable set search_path to '' as $$
  select case coalesce(lv, 'plata') when 'bronce' then 0 when 'plata' then 1 when 'oro' then 2 when 'elite' then 3 when 'leyenda' then 4 else 1 end;
$$;
create or replace function public._mk_legend(pl jsonb) returns boolean language sql immutable set search_path to '' as $$
  select coalesce((pl->>'media')::numeric, 10) >= 101;
$$;

-- ---------- valor de mercado ----------
-- Redondeo de mercado: menos de 1.000 a la decena; hasta 1 M a dos cifras (340.000); desde 1 M a tres (1.210.000).
create or replace function public._mk_nice(x numeric) returns bigint language sql immutable set search_path to '' as $$
  select case when x is null or x <= 0 then 0
    when x < 1000 then greatest(10, round(x / 10) * 10)::bigint
    else (round(x / power(10, floor(log(x)) - case when x < 1000000 then 1 else 2 end)) * power(10, floor(log(x)) - case when x < 1000000 then 1 else 2 end))::bigint end;
$$;
-- Base por media: media² / 10 (mínimo 50) hasta 100; en la zona Leyenda cada punto multiplica por 1,15.
create or replace function public._mk_base(media numeric) returns numeric language sql immutable set search_path to '' as $$
  select case when coalesce(media, 10) <= 100 then greatest(50, round(coalesce(media, 10) * coalesce(media, 10) / 10.0)) else 1000 * power(1.15, media - 100) end;
$$;
-- Escala de precios: la que fije el admin, o automática (un Oro de media 60 cuesta el 30 % del presupuesto promedio).
-- La automática se congela en "mscale" cada vez que abre el mercado, para que no se mueva durante la ventana.
create or replace function public._mk_scale(st jsonb) returns numeric language plpgsql immutable set search_path to '' as $$
declare px jsonb := public._mk_rules(st)->'priceX'; avg numeric; v numeric;
begin
  if jsonb_typeof(px) = 'number' and (px)::text::numeric > 0 then return (px)::text::numeric; end if;
  if (st->>'mscale') is not null and (st->>'mscale')::numeric > 0 then return (st->>'mscale')::numeric; end if;
  select avg(coalesce((t->>'budget')::numeric, 0)) into avg from jsonb_array_elements(coalesce(st->'teams', '[]')) t;
  v := coalesce(avg, 0) * 0.3 / 360;
  return case when v < 1 then 1 when v < 100 then round(v) else public._mk_nice(v) end;
end $$;
-- Demanda: +8 % por cada equipo distinto que oferta o puja por él (máximo +30 %).
create or replace function public._mk_demand(st jsonb, p_id int) returns numeric language sql immutable set search_path to '' as $$
  select 1 + least(0.3, 0.08 * count(distinct tm)) from (
    select (o->>'buyer')::int tm from jsonb_array_elements(coalesce(st->'offers', '[]')) o where (o->>'player')::int = p_id and o->>'status' in ('pending', 'countered')
    union select (b->>'team')::int from jsonb_array_elements(coalesce(st->'auctions', '[]')) a, jsonb_array_elements(a->'bids') b where a->>'status' = 'open' and (a->>'player')::int = p_id) q;
$$;
-- Valor = base × factores del jugador (forma, rol, experiencia, prestigio, contrato; entre 0,6 y 1,6) × demanda × escala.
create or replace function public._mk_value(st jsonb, pl jsonb) returns bigint language sql immutable set search_path to '' as $$
  select public._mk_nice(public._mk_base((pl->>'media')::numeric) * least(1.6, greatest(0.6, coalesce((pl->>'vf')::numeric, 1))) * public._mk_demand(st, (pl->>'id')::int) * public._mk_scale(st));
$$;
-- Valor base de una media (sin factores): lo usan las tablas de precios.
drop function if exists public._mk_price(jsonb, numeric);
create or replace function public._mk_price(st jsonb, media numeric) returns bigint language sql immutable set search_path to '' as $$
  select public._mk_nice(public._mk_base(media) * public._mk_scale(st));
$$;
create or replace function public._mk_clause(st jsonb, pl jsonb) returns bigint language sql immutable set search_path to '' as $$
  select public._mk_nice(public._mk_value(st, pl) * case when public._mk_legend(pl) then greatest(3, public._mk_r(st, 'clauseX')) else public._mk_r(st, 'clauseX') end);
$$;

create or replace function public._mk_exp(st jsonb, h numeric) returns text language sql stable set search_path to '' as $$
  select to_char(least(now() at time zone 'utc' + make_interval(secs => h * 3600), coalesce((st->'market'->>'closes')::timestamp, 'infinity'::timestamp)), 'YYYY-MM-DD HH24:MI:SS');
$$;

create or replace function public._mk_player(st jsonb, p_id int) returns jsonb language sql immutable set search_path to '' as $$
  select p from jsonb_array_elements(st->'players') p where (p->>'id')::int = p_id limit 1;
$$;
create or replace function public._mk_team(st jsonb, t_id int) returns jsonb language sql immutable set search_path to '' as $$
  select t from jsonb_array_elements(st->'teams') t where (t->>'id')::int = t_id limit 1;
$$;
create or replace function public._mk_loaned(pl jsonb) returns boolean language sql immutable set search_path to '' as $$
  select coalesce(jsonb_typeof(pl->'loan') = 'object', false);
$$;

-- Plantilla para el tope de 4: los que juegan ahí + los que tiene prestados afuera + los que esperan llegar.
create or replace function public._mk_squad(st jsonb, t_id int) returns int language sql immutable set search_path to '' as $$
  select (select count(*) from jsonb_array_elements(st->'players') p where (p->>'teamId')::int = t_id)::int
       + (select count(*) from jsonb_array_elements(st->'players') p where jsonb_typeof(p->'loan') = 'object' and (p->'loan'->>'from')::int = t_id)::int
       + (select count(*) from jsonb_array_elements(coalesce(st->'deals', '[]')) d where d->>'status' = 'awaiting' and (d->>'to')::int = t_id)::int;
$$;
-- Jugadores disponibles para el mínimo: los que juegan ahí menos los que ya tienen un traspaso de salida esperando.
create or replace function public._mk_playing(st jsonb, t_id int) returns int language sql immutable set search_path to '' as $$
  select (select count(*) from jsonb_array_elements(st->'players') p where (p->>'teamId')::int = t_id)::int
       - (select count(*) from jsonb_array_elements(coalesce(st->'deals', '[]')) d where d->>'status' = 'awaiting' and (d->>'from')::int = t_id)::int;
$$;
-- Fichajes de esta ventana (desde que abrió el mercado), incluidos los que esperan el sí del jugador.
create or replace function public._mk_signs(st jsonb, t_id int) returns int language sql immutable set search_path to '' as $$
  select (select count(*) from jsonb_array_elements(coalesce(st->'moves', '[]')) m where (m->>'to')::int = t_id and m->>'kind' in ('sign', 'auction', 'buy', 'offer', 'clause', 'loan')
            and (st->'market'->>'since' is null or (m->>'at')::timestamp >= (st->'market'->>'since')::timestamp))::int
       + (select count(*) from jsonb_array_elements(coalesce(st->'deals', '[]')) d where d->>'status' = 'awaiting' and (d->>'to')::int = t_id)::int;
$$;
-- Bucks apartados: ofertas activas + pujas que va ganando (opcionalmente sin contar las de un jugador).
create or replace function public._mk_reserved(st jsonb, t_id int, skip_player int default null) returns bigint language sql immutable set search_path to '' as $$
  select (select coalesce(sum((o->>'amount')::bigint), 0) from jsonb_array_elements(coalesce(st->'offers', '[]')) o
          where (o->>'buyer')::int = t_id and o->>'status' in ('pending', 'countered') and (skip_player is null or (o->>'player')::int <> skip_player))
       + (select coalesce(sum((a->'bids'->-1->>'amount')::bigint), 0) from jsonb_array_elements(coalesce(st->'auctions', '[]')) a
          where a->>'status' = 'open' and (a->'bids'->-1->>'team')::int = t_id and (skip_player is null or (a->>'player')::int <> skip_player));
$$;
create or replace function public._mk_busy(st jsonb, p_id int) returns boolean language sql immutable set search_path to '' as $$
  select exists (select 1 from jsonb_array_elements(coalesce(st->'deals', '[]')) d where d->>'status' = 'awaiting' and (d->>'player')::int = p_id);
$$;

-- ¿Puede este equipo llevarse a este jugador por este monto? Devuelve el motivo si no.
create or replace function public._mk_can_buy(st jsonb, t_id int, pl jsonb, amt bigint, skip_player int) returns text language plpgsql immutable set search_path to '' as $$
declare t jsonb := public._mk_team(st, t_id); mx int := public._mk_r(st, 'maxSigns')::int; free bigint;
begin
  if t is null then return 'El equipo no existe'; end if;
  if public._mk_legend(pl) then
    if public._level_rank(t->>'level') < 3 then return 'Las leyendas solo las pueden fichar equipos de nivel Élite'; end if;
    if (select count(*) from jsonb_array_elements(st->'players') p where (p->>'teamId')::int = t_id and coalesce((p->>'media')::numeric, 0) >= 101 and (p->>'id')::int <> (pl->>'id')::int) > 0
       or exists (select 1 from jsonb_array_elements(coalesce(st->'deals', '[]')) d where d->>'status' = 'awaiting' and (d->>'to')::int = t_id and coalesce((public._mk_player(st, (d->>'player')::int)->>'media')::numeric, 0) >= 101)
      then return (t->>'name') || ' ya tiene una leyenda: máximo una por equipo'; end if;
  elsif public._tier_rank((pl->>'media')::numeric) > public._level_rank(t->>'level') then return 'Está por encima del nivel de fichajes de ' || (t->>'name'); end if;
  if public._mk_squad(st, t_id) >= 4 then return 'La plantilla de ' || (t->>'name') || ' ya está llena (4)'; end if;
  if mx > 0 and public._mk_signs(st, t_id) >= mx then return (t->>'name') || ' ya hizo sus ' || mx || ' fichajes de esta ventana'; end if;
  free := coalesce((t->>'budget')::bigint, 0) - public._mk_reserved(st, t_id, skip_player);
  if free < amt then return 'A ' || (t->>'name') || ' no le alcanzan los Bucks libres (' || free || ' de ' || amt || ')'; end if;
  return null;
end $$;
create or replace function public._mk_can_sell(st jsonb, t_id int) returns text language plpgsql immutable set search_path to '' as $$
declare mn int := public._mk_r(st, 'minSquad')::int; t jsonb := public._mk_team(st, t_id);
begin
  if mn > 0 and public._mk_playing(st, t_id) - 1 < mn then return coalesce(t->>'name', 'El equipo') || ' quedaría con menos de ' || mn || ' jugadores'; end if;
  return null;
end $$;

create or replace function public._mk_set_in(st jsonb, coll text, o_id int, patch jsonb) returns jsonb language sql immutable set search_path to '' as $$
  select jsonb_set(st, array[coll], coalesce((select jsonb_agg(case when (x->>'id')::int = o_id then x || patch else x end order by k) from jsonb_array_elements(coalesce(st->coll, '[]')) with ordinality e(x, k)), '[]'));
$$;
create or replace function public._mk_seq(st jsonb) returns int language sql immutable set search_path to '' as $$ select coalesce((st->>'seq')::int, 1); $$;
-- Agrega un elemento con id nuevo a una lista, guardando solo los últimos "cap".
create or replace function public._mk_push(st jsonb, coll text, obj jsonb, cap int default 300) returns jsonb language sql immutable set search_path to '' as $$
  select jsonb_set(jsonb_set(st, array[coll], coalesce((select jsonb_agg(x order by k) from jsonb_array_elements(coalesce(st->coll, '[]') || jsonb_build_array(obj || jsonb_build_object('id', public._mk_seq(st)))) with ordinality e(x, k)
    where k > jsonb_array_length(coalesce(st->coll, '[]')) + 1 - cap), '[]')), '{seq}', to_jsonb(public._mk_seq(st) + 1));
$$;
create or replace function public._mk_notify_player(p_id int, ttl text, msg text) returns void language sql security definer set search_path to '' as $$
  insert into public.notifications (account_id, kind, title, body) select a.id, 'info', ttl, msg from public.accounts a where a.player_id = p_id;
$$;
create or replace function public._mk_close_offers(st jsonb, p_id int) returns jsonb language sql immutable set search_path to '' as $$
  select case when jsonb_array_length(coalesce(st->'offers', '[]')) = 0 then st else
    jsonb_set(st, '{offers}', (select jsonb_agg(case when (x->>'player')::int = p_id and x->>'status' in ('pending', 'countered') then x || '{"status":"rejected"}' else x end order by k) from jsonb_array_elements(st->'offers') with ordinality e(x, k))) end;
$$;

-- Mueve a un jugador (a otro equipo o a agente libre): quita precio de venta y préstamo, cierra sus ofertas
-- activas y, si el equipo que lo pierde queda con menos de 3 titulares, sube a su suplente.
create or replace function public._mk_move(st jsonb, p_id int, to_tid int) returns jsonb language plpgsql immutable set search_path to '' as $$
declare from_tid int; st_n int; rs int;
begin
  select (p->>'teamId')::int into from_tid from jsonb_array_elements(st->'players') p where (p->>'id')::int = p_id;
  if to_tid is null then st := public._ss_set_player(st, p_id, '{"teamId":null,"slot":null,"sale":null,"loan":null}');
  else
    select count(*) filter (where p->>'slot' = 'starter') into st_n from jsonb_array_elements(st->'players') p where (p->>'teamId')::int = to_tid;
    st := public._ss_set_player(st, p_id, jsonb_build_object('teamId', to_tid, 'slot', case when st_n < 3 then 'starter' else 'reserve' end, 'sale', null, 'loan', null));
  end if;
  if from_tid is not null and from_tid is distinct from to_tid then
    select count(*) filter (where p->>'slot' = 'starter') into st_n from jsonb_array_elements(st->'players') p where (p->>'teamId')::int = from_tid;
    select (p->>'id')::int into rs from jsonb_array_elements(st->'players') p where (p->>'teamId')::int = from_tid and p->>'slot' = 'reserve' limit 1;
    if st_n < 3 and rs is not null then st := public._ss_set_player(st, rs, '{"slot":"starter"}'); end if;
  end if;
  return public._mk_close_offers(st, p_id);
end $$;

-- Partidos oficiales terminados de un equipo (para contar los préstamos).
create or replace function public._mk_played(st jsonb, t_id int) returns int language sql immutable set search_path to '' as $$
  select count(*)::int from jsonb_array_elements(coalesce(st->'matches', '[]')) m
  where m->>'status' = 'finished' and coalesce(m->>'type', '') <> 'friendly' and ((m->>'home')::int = t_id or (m->>'away')::int = t_id);
$$;

-- Ejecuta un traspaso ya aceptado por el jugador (o que no necesita su sí). El comprador ya pagó.
create or replace function public._mk_finish(st jsonb, d jsonb) returns jsonb language plpgsql volatile security definer set search_path to '' as $$
declare pl jsonb := public._mk_player(st, (d->>'player')::int); fid int := (d->>'from')::int; tid int := (d->>'to')::int; fr jsonb; tt jsonb;
  amt bigint := coalesce((d->>'amount')::bigint, 0); fee bigint := coalesce((d->>'fee')::bigint, 0); k text := d->>'kind'; txt text;
begin
  fr := public._mk_team(st, fid); tt := public._mk_team(st, tid);
  st := public._mk_move(st, (pl->>'id')::int, tid);
  if k = 'loan' then
    st := public._ss_set_player(st, (pl->>'id')::int, jsonb_build_object('loan', jsonb_build_object('from', fid, 'matches', (d->>'matches')::int, 'base', public._mk_played(st, tid), 'at', public._mk_now())));
  end if;
  if fr is not null and amt - fee > 0 then
    fr := public._mk_team(st, fid);
    st := public._ss_set_team(st, fid, jsonb_build_object('budget', coalesce((fr->>'budget')::bigint, 0) + amt - fee));
  end if;
  st := public._mk_push(st, 'moves', jsonb_build_object('at', public._mk_now(), 'kind', k, 'player', (pl->>'id')::int, 'from', fid, 'to', tid, 'amount', amt, 'fee', fee));
  txt := case k
    when 'loan' then (pl->>'name') || ' se va prestado de ' || (fr->>'name') || ' a ' || (tt->>'name') || ' por ' || (d->>'matches') || ' partidos' || case when amt > 0 then ' (' || amt || ' Bucks).' else '.' end
    when 'clause' then (tt->>'name') || ' paga la cláusula de ' || (pl->>'name') || ': ' || amt || ' Bucks a ' || (fr->>'name') || '.'
    when 'auction' then (pl->>'name') || ' ficha por ' || (tt->>'name') || ' tras ganar la subasta con ' || amt || ' Bucks.'
    when 'sign' then (pl->>'name') || ' ficha por ' || (tt->>'name') || ' por ' || amt || ' Bucks.'
    else (pl->>'name') || ' pasa de ' || (fr->>'name') || ' a ' || (tt->>'name') || ' por ' || amt || ' Bucks.' end;
  st := public._ss_news(st, 'transfer', txt);
  if d ? 'id' then st := public._mk_set_in(st, 'deals', (d->>'id')::int, jsonb_build_object('status', 'done', 'done', public._mk_now())); end if;
  if fr is not null then perform public._notify_team(st, fid, 'Traspaso cerrado', txt || case when fee > 0 then ' Comisión del mercado: ' || fee || ' Bucks.' else '' end); end if;
  perform public._notify_team(st, tid, 'Traspaso cerrado', txt);
  return st;
end $$;

-- Cierra un trato: cobra al comprador y, si el jugador tiene cuenta y la regla está activa, espera su sí.
create or replace function public._mk_deal(st jsonb, k text, pl jsonb, from_tid int, to_tid int, amt bigint, matches int default null) returns jsonb language plpgsql volatile security definer set search_path to '' as $$
declare tt jsonb := public._mk_team(st, to_tid); fee bigint := 0; d jsonb; ask boolean;
begin
  st := public._ss_set_team(st, to_tid, jsonb_build_object('budget', coalesce((tt->>'budget')::bigint, 0) - amt));
  st := public._ss_set_player(st, (pl->>'id')::int, '{"sale":null}');
  if from_tid is not null then fee := floor(amt * public._mk_r(st, 'fee') / 100.0); end if;
  d := jsonb_build_object('kind', k, 'player', (pl->>'id')::int, 'from', from_tid, 'to', to_tid, 'amount', amt, 'fee', fee, 'matches', matches, 'at', public._mk_now());
  ask := (coalesce((public._mk_rules(st)->>'consent')::boolean, true) or public._mk_legend(pl)) and exists (select 1 from public.accounts a where a.player_id = (pl->>'id')::int)
         and (pl->>'id')::int is distinct from (tt->>'coach')::int;
  if not ask then return public._mk_finish(st, d); end if;
  st := public._mk_close_offers(st, (pl->>'id')::int);
  st := public._mk_push(st, 'deals', d || jsonb_build_object('status', 'awaiting', 'exp', public._mk_at(public._mk_r(st, 'consentH'))));
  perform public._mk_notify_player((pl->>'id')::int, '¿Aceptas ir a ' || (tt->>'name') || '?',
    case k when 'loan' then 'Te quieren a préstamo por ' || matches || ' partidos.' when 'auction' then 'Ganaron tu subasta.' when 'clause' then 'Pagaron tu cláusula.' else 'Cerraron tu traspaso.' end
    || ' Acepta o rechaza en Mi cuenta. Si no respondes en ' || public._mk_r(st, 'consentH') || ' h, se acepta solo.');
  perform public._notify_team(st, to_tid, 'Esperando al jugador', (pl->>'name') || ' tiene que aceptar el traspaso. Tus ' || amt || ' Bucks quedan guardados mientras tanto.');
  if from_tid is not null then perform public._notify_team(st, from_tid, 'Esperando al jugador', (pl->>'name') || ' tiene que aceptar ir a ' || (tt->>'name') || '.'); end if;
  return st;
end $$;

-- Devuelve los Bucks de un trato que no se hizo.
create or replace function public._mk_undeal(st jsonb, d jsonb, newst text) returns jsonb language plpgsql immutable set search_path to '' as $$
declare tt jsonb := public._mk_team(st, (d->>'to')::int);
begin
  if tt is not null then st := public._ss_set_team(st, (tt->>'id')::int, jsonb_build_object('budget', coalesce((tt->>'budget')::bigint, 0) + coalesce((d->>'amount')::bigint, 0))); end if;
  return public._mk_set_in(st, 'deals', (d->>'id')::int, jsonb_build_object('status', newst, 'done', public._mk_now()));
end $$;

-- Lo que pasa solo con el tiempo: ofertas que vencen, subastas que terminan, tratos que se aceptan solos y préstamos que vuelven.
create or replace function public._mk_tick(st jsonb) returns jsonb language plpgsql volatile security definer set search_path to '' as $$
declare op boolean := public._ss_market_open(st); a jsonb; b jsonb; pl jsonb; d jsonb; why text; won boolean; p jsonb; owner jsonb; n int;
begin
  -- 1) ofertas vencidas o con el mercado cerrado
  if jsonb_array_length(coalesce(st->'offers', '[]')) > 0 then
    st := jsonb_set(st, '{offers}', (select jsonb_agg(case when x->>'status' in ('pending', 'countered') and (not op or coalesce((x->>'exp')::timestamp, (x->>'at')::timestamp + interval '48 hours') <= now() at time zone 'utc') then x || '{"status":"expired"}' else x end order by k) from jsonb_array_elements(st->'offers') with ordinality e(x, k)));
  end if;
  -- 2) subastas terminadas: gana la puja más alta que todavía cumpla las reglas
  for a in select x from jsonb_array_elements(coalesce(st->'auctions', '[]')) x where x->>'status' = 'open' and (x->>'ends')::timestamp <= now() at time zone 'utc' loop
    pl := public._mk_player(st, (a->>'player')::int); won := false;
    if pl is not null and pl->>'teamId' is null and not public._mk_busy(st, (pl->>'id')::int) then
      for b in select y from jsonb_array_elements(a->'bids') with ordinality e(y, k) order by k desc loop
        why := public._mk_can_buy(st, (b->>'team')::int, pl, (b->>'amount')::bigint, (pl->>'id')::int);
        if why is null then
          st := public._mk_set_in(st, 'auctions', (a->>'id')::int, jsonb_build_object('status', 'done', 'winner', (b->>'team')::int, 'price', (b->>'amount')::bigint));
          st := public._mk_deal(st, 'auction', pl, null, (b->>'team')::int, (b->>'amount')::bigint);
          won := true; exit;
        end if;
      end loop;
    end if;
    if not won then
      st := public._mk_set_in(st, 'auctions', (a->>'id')::int, '{"status":"void"}');
      if pl is not null then st := public._ss_news(st, 'market', 'La subasta por ' || (pl->>'name') || ' terminó sin ganador: sigue como agente libre.'); end if;
    end if;
  end loop;
  -- 3) tratos sin respuesta del jugador: se aceptan solos
  for d in select x from jsonb_array_elements(coalesce(st->'deals', '[]')) x where x->>'status' = 'awaiting' and (x->>'exp')::timestamp <= now() at time zone 'utc' loop
    st := public._mk_finish(st, d);
  end loop;
  -- 4) una vez al día se guarda el valor de cada jugador (últimos 8) para la tendencia del catálogo
  if coalesce(st->>'vday', '') <> to_char(now() at time zone 'utc', 'YYYY-MM-DD') then
    st := jsonb_set(jsonb_set(st, '{players}', coalesce((select jsonb_agg(x || jsonb_build_object('vh', (select coalesce(jsonb_agg(v order by i), '[]') from jsonb_array_elements(coalesce(x->'vh', '[]') || to_jsonb(public._mk_value(st, x))) with ordinality q(v, i)
        where i > jsonb_array_length(coalesce(x->'vh', '[]')) + 1 - 8)) order by o) from jsonb_array_elements(st->'players') with ordinality e(x, o)), '[]')), '{vday}', to_jsonb(to_char(now() at time zone 'utc', 'YYYY-MM-DD')));
  end if;
  -- 5) préstamos cumplidos: vuelven a su equipo
  for p in select x from jsonb_array_elements(st->'players') x where jsonb_typeof(x->'loan') = 'object' loop
    n := public._mk_played(st, (p->>'teamId')::int) - coalesce((p->'loan'->>'base')::int, 0);
    if n >= coalesce((p->'loan'->>'matches')::int, 0) then
      owner := public._mk_team(st, (p->'loan'->>'from')::int);
      st := public._mk_move(st, (p->>'id')::int, (owner->>'id')::int);
      st := public._ss_news(st, 'transfer', (p->>'name') || ' termina su préstamo y vuelve a ' || coalesce(owner->>'name', 'su equipo') || '.');
      perform public._notify_team(st, (owner->>'id')::int, 'Vuelve tu jugador', (p->>'name') || ' terminó su préstamo y ya está de nuevo en tu plantilla.');
    end if;
  end loop;
  return st;
end $$;

-- Lo puede llamar cualquiera (y pg_cron cada 5 minutos): solo aplica lo que ya venció.
create or replace function public.market_tick() returns boolean language plpgsql security definer set search_path to '' as $$
declare st jsonb; nw jsonb;
begin
  select data into st from public.site_state where id = 1 for update;
  nw := public._mk_tick(st);
  if nw is distinct from st then perform public._ss_save(nw); return true; end if;
  return false;
end $$;

-- ========================= acciones de los coaches =========================

-- Fichar ya a un agente libre por el precio de compra inmediata (precio × buyNowX). Cancela su subasta.
drop function if exists public.coach_sign(integer);
create or replace function public.coach_sign(p_player integer) returns bigint language plpgsql security definer set search_path to '' as $$
declare c record; pl jsonb; price bigint; a jsonb; why text; tm int;
begin
  select * into c from public._coach_ctx(); c.st := public._mk_tick(c.st);
  if not public._ss_market_open(c.st) then raise exception 'El mercado de fichajes está cerrado'; end if;
  pl := public._mk_player(c.st, p_player);
  if pl is null then raise exception 'Ese jugador no existe'; end if;
  if pl->>'teamId' is not null then raise exception 'Ese jugador ya tiene equipo'; end if;
  if coalesce(pl->>'kind', 'player') = 'coach' then raise exception 'Es "Solo coach": no puede jugar'; end if;
  if public._mk_busy(c.st, p_player) then raise exception 'Ese jugador tiene un traspaso esperando su respuesta'; end if;
  if public._mk_legend(pl) then raise exception 'Las leyendas no se fichan directo: solo en subasta'; end if;
  price := public._mk_nice(public._mk_value(c.st, pl) * public._mk_r(c.st, 'buyNowX'));
  select x into a from jsonb_array_elements(coalesce(c.st->'auctions', '[]')) x where x->>'status' = 'open' and (x->>'player')::int = p_player;
  if a is not null and (a->'bids'->-1->>'amount')::bigint >= price then raise exception 'La subasta ya superó el precio de compra inmediata: puja'; end if;
  why := public._mk_can_buy(c.st, c.tid, pl, price, p_player); if why is not null then raise exception '%', why; end if;
  if a is not null then
    c.st := public._mk_set_in(c.st, 'auctions', (a->>'id')::int, jsonb_build_object('status', 'void', 'bought', c.tid));
    for tm in select distinct (y->>'team')::int from jsonb_array_elements(a->'bids') y where (y->>'team')::int <> c.tid loop
      perform public._notify_team(c.st, tm, 'Subasta cancelada', (pl->>'name') || ' fue fichado directo por ' || (c.team->>'name') || '. Tus Bucks apartados quedan libres.');
    end loop;
  end if;
  c.st := public._mk_deal(c.st, 'sign', pl, null, c.tid, price);
  perform public._ss_save(c.st);
  return price;
end $$;

-- Pujar por un agente libre. La primera puja abre la subasta (mínimo: su precio). Cada puja sube al menos 5 %.
create or replace function public.coach_bid(p_player integer, p_amount integer) returns void language plpgsql security definer set search_path to '' as $$
declare c record; pl jsonb; a jsonb; lead jsonb; minb bigint; why text; ends timestamp; cl timestamp;
begin
  select * into c from public._coach_ctx(); c.st := public._mk_tick(c.st);
  if not public._ss_market_open(c.st) then raise exception 'El mercado de fichajes está cerrado'; end if;
  pl := public._mk_player(c.st, p_player);
  if pl is null or pl->>'teamId' is not null then raise exception 'Solo se puja por agentes libres'; end if;
  if coalesce(pl->>'kind', 'player') = 'coach' then raise exception 'Es "Solo coach": no puede jugar'; end if;
  if public._mk_busy(c.st, p_player) then raise exception 'Ese jugador tiene un traspaso esperando su respuesta'; end if;
  select x into a from jsonb_array_elements(coalesce(c.st->'auctions', '[]')) x where x->>'status' = 'open' and (x->>'player')::int = p_player;
  lead := a->'bids'->-1;
  if lead is not null and (lead->>'team')::int = c.tid then raise exception 'Ya vas ganando esta subasta'; end if;
  minb := case when lead is null then public._mk_value(c.st, pl) else greatest((lead->>'amount')::bigint + 1, ceil((lead->>'amount')::bigint * 1.05)) end;
  if p_amount is null or p_amount < minb then raise exception 'La puja mínima es % Bucks', minb; end if;
  if p_amount > 1000000000 then raise exception 'Monto no válido'; end if;
  why := public._mk_can_buy(c.st, c.tid, pl, p_amount, p_player); if why is not null then raise exception '%', why; end if;
  cl := (c.st->'market'->>'closes')::timestamp;
  if a is null then
    ends := least(now() at time zone 'utc' + make_interval(secs => public._mk_r(c.st, 'auctionH') * 3600 * case when public._mk_legend(pl) then 2 else 1 end), coalesce(cl, 'infinity'::timestamp));
    c.st := public._mk_push(c.st, 'auctions', jsonb_build_object('player', p_player, 'status', 'open', 'start', public._mk_now(), 'ends', to_char(ends, 'YYYY-MM-DD HH24:MI:SS'),
      'bids', jsonb_build_array(jsonb_build_object('team', c.tid, 'amount', p_amount, 'at', public._mk_now()))));
    c.st := public._ss_news(c.st, 'market', 'Arranca la subasta por ' || (pl->>'name') || ': ' || (c.team->>'name') || ' abre con ' || p_amount || ' Bucks.');
  else
    ends := (a->>'ends')::timestamp;
    -- puja en los últimos 10 minutos: la subasta se alarga 10 minutos (sin pasar el cierre del mercado)
    if ends - (now() at time zone 'utc') < interval '10 minutes' then ends := least(now() at time zone 'utc' + interval '10 minutes', coalesce(cl, 'infinity'::timestamp)); end if;
    c.st := public._mk_set_in(c.st, 'auctions', (a->>'id')::int, jsonb_build_object('ends', to_char(ends, 'YYYY-MM-DD HH24:MI:SS'),
      'bids', (a->'bids') || jsonb_build_array(jsonb_build_object('team', c.tid, 'amount', p_amount, 'at', public._mk_now()))));
    perform public._notify_team(c.st, (lead->>'team')::int, 'Te superaron en la subasta', (c.team->>'name') || ' puja ' || p_amount || ' Bucks por ' || (pl->>'name') || '. Tus Bucks apartados quedan libres.');
  end if;
  perform public._ss_save(c.st);
end $$;

drop function if exists public.coach_release(integer);
create or replace function public.coach_release(p_player integer) returns bigint language plpgsql security definer set search_path to '' as $$
declare c record; pl jsonb; back bigint; why text;
begin
  select * into c from public._coach_ctx(); c.st := public._mk_tick(c.st);
  if not public._ss_market_open(c.st) then raise exception 'El mercado de fichajes está cerrado'; end if;
  pl := public._mk_player(c.st, p_player);
  if pl is null or (pl->>'teamId')::int is distinct from c.tid then raise exception 'Ese jugador no es de tu plantilla'; end if;
  if p_player = c.pid then raise exception 'No puedes liberarte a ti mismo siendo DT'; end if;
  if public._mk_loaned(pl) then raise exception 'Está prestado: vuelve solo a su equipo al terminar el préstamo'; end if;
  if public._mk_busy(c.st, p_player) then raise exception 'Ese jugador tiene un traspaso esperando su respuesta'; end if;
  why := public._mk_can_sell(c.st, c.tid); if why is not null then raise exception '%', why; end if;
  back := public._mk_value(c.st, pl) / 2;
  c.st := public._mk_move(c.st, p_player, null);
  c.st := public._ss_set_team(c.st, c.tid, jsonb_build_object('budget', coalesce((c.team->>'budget')::bigint, 0) + back));
  c.st := public._mk_push(c.st, 'moves', jsonb_build_object('at', public._mk_now(), 'kind', 'release', 'player', p_player, 'from', c.tid, 'to', null, 'amount', back));
  c.st := public._ss_news(c.st, 'transfer', (pl->>'name') || ' deja ' || (c.team->>'name') || ' y queda como agente libre.');
  perform public._ss_save(c.st);
  return back;
end $$;

-- Oferta de compra (p_kind 'buy') o de préstamo (p_kind 'loan', con p_matches partidos).
drop function if exists public.coach_offer(integer, integer);
create or replace function public.coach_offer(p_player integer, p_amount integer, p_kind text default 'buy', p_matches integer default null) returns void language plpgsql security definer set search_path to '' as $$
declare c record; pl jsonb; seller int; why text;
begin
  select * into c from public._coach_ctx(); c.st := public._mk_tick(c.st);
  if not public._ss_market_open(c.st) then raise exception 'El mercado de fichajes está cerrado'; end if;
  if p_kind not in ('buy', 'loan') then raise exception 'Tipo de oferta no válido'; end if;
  if p_amount is null or p_amount < (case when p_kind = 'loan' then 0 else 1 end) or p_amount > 1000000000 then raise exception 'Monto no válido'; end if;
  if p_kind = 'loan' and (p_matches is null or p_matches < 1 or p_matches > 20) then raise exception 'El préstamo debe ser de 1 a 20 partidos'; end if;
  pl := public._mk_player(c.st, p_player);
  if pl is null or pl->>'teamId' is null then raise exception 'Ese jugador no tiene equipo: puja por él'; end if;
  seller := (pl->>'teamId')::int; if seller = c.tid then raise exception 'Ese jugador ya es tuyo'; end if;
  if public._mk_loaned(pl) then raise exception 'Está prestado: espera a que vuelva a su equipo'; end if;
  if (public._mk_team(c.st, seller)->>'coach')::int = p_player then raise exception 'El DT no se puede fichar'; end if;
  if public._mk_busy(c.st, p_player) then raise exception 'Ese jugador tiene un traspaso esperando su respuesta'; end if;
  if exists (select 1 from jsonb_array_elements(coalesce(c.st->'offers', '[]')) o where (o->>'player')::int = p_player and (o->>'buyer')::int = c.tid and o->>'status' in ('pending', 'countered')) then raise exception 'Ya tienes una oferta activa por ese jugador'; end if;
  why := public._mk_can_buy(c.st, c.tid, pl, p_amount, null); if why is not null then raise exception '%', why; end if;
  why := public._mk_can_sell(c.st, seller); if why is not null then raise exception '% si se va: ahora no se puede negociar por él', why; end if;
  c.st := public._mk_push(c.st, 'offers', jsonb_build_object('player', p_player, 'buyer', c.tid, 'seller', seller, 'amount', p_amount, 'kind', p_kind, 'matches', p_matches, 'status', 'pending', 'at', public._mk_now(), 'exp', public._mk_exp(c.st, public._mk_r(c.st, 'offerH'))), 1000);
  perform public._ss_save(c.st);
  perform public._notify_team(c.st, seller, case when p_kind = 'loan' then 'Piden a préstamo a ' else 'Oferta por ' end || (pl->>'name'),
    (c.team->>'name') || case when p_kind = 'loan' then ' lo quiere por ' || p_matches || ' partidos y paga ' else ' ofrece ' end || p_amount || ' Bucks. Acepta, rechaza o pide más en Mi equipo → Ofertas.');
end $$;

-- Responder una oferta. Vendedor: accept / reject / counter (p_amount). Comprador: cancel / accept_counter.
drop function if exists public.coach_offer_reply(integer, text);
create or replace function public.coach_offer_reply(p_offer integer, p_action text, p_amount integer default null) returns void language plpgsql security definer set search_path to '' as $$
declare c record; o jsonb; pl jsonb; amt bigint; why text; pname text; isloan boolean;
begin
  if p_action not in ('accept', 'reject', 'cancel', 'counter', 'accept_counter') then raise exception 'Acción no válida'; end if;
  select * into c from public._coach_ctx(); c.st := public._mk_tick(c.st);
  select x into o from jsonb_array_elements(coalesce(c.st->'offers', '[]')) x where (x->>'id')::int = p_offer;
  if o is null then raise exception 'Esa oferta no existe'; end if;
  if o->>'status' not in ('pending', 'countered') then raise exception 'Esa oferta ya no está activa (venció o ya se respondió)'; end if;
  pl := public._mk_player(c.st, (o->>'player')::int); pname := coalesce(pl->>'name', 'el jugador'); isloan := coalesce(o->>'kind', 'buy') = 'loan';

  if p_action = 'cancel' then
    if (o->>'buyer')::int <> c.tid then raise exception 'Solo quien hizo la oferta puede retirarla'; end if;
    c.st := public._mk_set_in(c.st, 'offers', p_offer, '{"status":"cancelled"}'); perform public._ss_save(c.st);
    perform public._notify_team(c.st, (o->>'seller')::int, 'Oferta retirada', 'Retiraron la oferta por ' || pname || '.');
    return;
  end if;
  if p_action = 'reject' then
    if (o->>'seller')::int <> c.tid then raise exception 'Solo el equipo vendedor puede rechazarla'; end if;
    c.st := public._mk_set_in(c.st, 'offers', p_offer, '{"status":"rejected"}'); perform public._ss_save(c.st);
    perform public._notify_team(c.st, (o->>'buyer')::int, 'Oferta rechazada', 'Rechazaron tu oferta de ' || (o->>'amount') || ' Bucks por ' || pname || '.');
    return;
  end if;
  if p_action = 'counter' then
    if (o->>'seller')::int <> c.tid then raise exception 'Solo el equipo vendedor puede contraofertar'; end if;
    if o->>'status' <> 'pending' then raise exception 'Ya enviaste una contraoferta: espera la respuesta'; end if;
    if not public._ss_market_open(c.st) then raise exception 'El mercado de fichajes está cerrado'; end if;
    if p_amount is null or p_amount <= (o->>'amount')::int or p_amount > 1000000000 then raise exception 'La contraoferta debe ser mayor que lo ofrecido (% Bucks)', o->>'amount'; end if;
    c.st := public._mk_set_in(c.st, 'offers', p_offer, jsonb_build_object('status', 'countered', 'counter', p_amount, 'exp', public._mk_exp(c.st, public._mk_r(c.st, 'offerH')), 'cat', public._mk_now()));
    perform public._ss_save(c.st);
    perform public._notify_team(c.st, (o->>'buyer')::int, 'Contraoferta por ' || pname, (c.team->>'name') || ' pide ' || p_amount || ' Bucks (ofreciste ' || (o->>'amount') || '). Acéptala o retírate en Mi equipo → Ofertas.');
    return;
  end if;

  if p_action = 'accept' then
    if (o->>'seller')::int <> c.tid then raise exception 'Solo el equipo vendedor puede aceptarla'; end if;
    if o->>'status' <> 'pending' then raise exception 'Enviaste una contraoferta: ahora decide el comprador'; end if;
    amt := (o->>'amount')::bigint;
  else
    if (o->>'buyer')::int <> c.tid then raise exception 'Solo el comprador puede aceptar la contraoferta'; end if;
    if o->>'status' <> 'countered' then raise exception 'Esa oferta no tiene contraoferta'; end if;
    amt := (o->>'counter')::bigint;
  end if;
  if not public._ss_market_open(c.st) then raise exception 'El mercado de fichajes está cerrado'; end if;
  if pl is null or (pl->>'teamId')::int is distinct from (o->>'seller')::int or public._mk_loaned(pl) then raise exception 'Ese jugador ya no está disponible en el equipo vendedor'; end if;
  if (pl->>'id')::int = (public._mk_team(c.st, (o->>'seller')::int)->>'coach')::int then raise exception 'El DT no se puede vender'; end if;
  if public._mk_busy(c.st, (pl->>'id')::int) then raise exception 'Ese jugador tiene un traspaso esperando su respuesta'; end if;
  why := public._mk_can_sell(c.st, (o->>'seller')::int); if why is not null then raise exception '%', why; end if;
  why := public._mk_can_buy(c.st, (o->>'buyer')::int, pl, amt, (pl->>'id')::int); if why is not null then raise exception '%', why; end if;
  c.st := public._mk_set_in(c.st, 'offers', p_offer, jsonb_build_object('status', 'accepted', 'final', amt, 'done', public._mk_now()));
  c.st := public._mk_deal(c.st, case when isloan then 'loan' else 'offer' end, pl, (o->>'seller')::int, (o->>'buyer')::int, amt, case when isloan then (o->>'matches')::int end);
  perform public._ss_save(c.st);
end $$;

-- Poner (o quitar, con p_price null) a un jugador propio en la lista de transferibles.
create or replace function public.coach_list(p_player integer, p_price integer) returns void language plpgsql security definer set search_path to '' as $$
declare c record; pl jsonb; why text;
begin
  select * into c from public._coach_ctx();
  pl := public._mk_player(c.st, p_player);
  if pl is null or (pl->>'teamId')::int is distinct from c.tid then raise exception 'Ese jugador no es de tu plantilla'; end if;
  if p_player = c.pid then raise exception 'El DT no se puede poner en venta'; end if;
  if public._mk_loaned(pl) then raise exception 'Está prestado: no lo puedes vender'; end if;
  if p_price is not null then
    if p_price < 1 or p_price > 1000000000 then raise exception 'Precio no válido'; end if;
    why := public._mk_can_sell(c.st, c.tid); if why is not null then raise exception '%: no puedes poner jugadores en venta', why; end if;
  end if;
  c.st := public._ss_set_player(c.st, p_player, jsonb_build_object('sale', p_price));
  if p_price is not null and coalesce((pl->>'sale')::bigint, 0) = 0 then
    c.st := public._ss_news(c.st, 'market', (c.team->>'name') || ' pone en venta a ' || (pl->>'name') || ' por ' || p_price || ' Bucks.');
  end if;
  perform public._ss_save(c.st);
end $$;

-- Comprar directo a un transferible por su precio de venta.
drop function if exists public.coach_buy(integer);
create or replace function public.coach_buy(p_player integer) returns bigint language plpgsql security definer set search_path to '' as $$
declare c record; pl jsonb; amt bigint; why text; seller int;
begin
  select * into c from public._coach_ctx(); c.st := public._mk_tick(c.st);
  if not public._ss_market_open(c.st) then raise exception 'El mercado de fichajes está cerrado'; end if;
  pl := public._mk_player(c.st, p_player);
  if pl is null or pl->>'teamId' is null then raise exception 'Ese jugador no está en venta'; end if;
  amt := (pl->>'sale')::bigint; if amt is null then raise exception 'Ese jugador ya no está en venta'; end if;
  seller := (pl->>'teamId')::int; if seller = c.tid then raise exception 'Ese jugador ya es tuyo'; end if;
  if (public._mk_team(c.st, seller)->>'coach')::int = p_player then raise exception 'El DT no se puede vender'; end if;
  if public._mk_busy(c.st, p_player) then raise exception 'Ese jugador tiene un traspaso esperando su respuesta'; end if;
  why := public._mk_can_sell(c.st, seller); if why is not null then raise exception '%', why; end if;
  why := public._mk_can_buy(c.st, c.tid, pl, amt, p_player); if why is not null then raise exception '%', why; end if;
  c.st := public._mk_deal(c.st, 'buy', pl, seller, c.tid, amt);
  perform public._ss_save(c.st);
  return amt;
end $$;

-- Pagar la cláusula de rescisión: el jugador se va aunque su coach no quiera.
drop function if exists public.coach_clause(integer);
create or replace function public.coach_clause(p_player integer) returns bigint language plpgsql security definer set search_path to '' as $$
declare c record; pl jsonb; amt bigint; why text; seller int;
begin
  select * into c from public._coach_ctx(); c.st := public._mk_tick(c.st);
  if not public._ss_market_open(c.st) then raise exception 'El mercado de fichajes está cerrado'; end if;
  pl := public._mk_player(c.st, p_player);
  if pl is null or pl->>'teamId' is null then raise exception 'Ese jugador no tiene equipo: puja por él'; end if;
  seller := (pl->>'teamId')::int; if seller = c.tid then raise exception 'Ese jugador ya es tuyo'; end if;
  if public._mk_loaned(pl) then raise exception 'Está prestado: espera a que vuelva a su equipo'; end if;
  if (public._mk_team(c.st, seller)->>'coach')::int = p_player then raise exception 'El DT no tiene cláusula'; end if;
  if public._mk_busy(c.st, p_player) then raise exception 'Ese jugador tiene un traspaso esperando su respuesta'; end if;
  amt := public._mk_clause(c.st, pl);
  why := public._mk_can_sell(c.st, seller); if why is not null then raise exception '%: su cláusula no se puede pagar ahora', why; end if;
  why := public._mk_can_buy(c.st, c.tid, pl, amt, p_player); if why is not null then raise exception '%', why; end if;
  c.st := public._mk_deal(c.st, 'clause', pl, seller, c.tid, amt);
  perform public._ss_save(c.st);
  return amt;
end $$;

-- El jugador acepta o rechaza el traspaso que cerraron por él.
create or replace function public.player_deal_reply(p_deal integer, p_accept boolean) returns void language plpgsql security definer set search_path to '' as $$
declare acc public.accounts; st jsonb; d jsonb; pl jsonb; tt jsonb;
begin
  select * into acc from public.accounts where id = auth.uid();
  if acc.id is null or acc.player_id is null then raise exception 'Tu cuenta no está unida a una ficha'; end if;
  select data into st from public.site_state where id = 1 for update;
  st := public._mk_tick(st);
  select x into d from jsonb_array_elements(coalesce(st->'deals', '[]')) x where (x->>'id')::int = p_deal;
  if d is null or (d->>'player')::int <> acc.player_id then raise exception 'Ese traspaso no es tuyo'; end if;
  if d->>'status' <> 'awaiting' then raise exception 'Ese traspaso ya se resolvió'; end if;
  pl := public._mk_player(st, acc.player_id); tt := public._mk_team(st, (d->>'to')::int);
  if p_accept then st := public._mk_finish(st, d);
  else
    st := public._mk_undeal(st, d, 'rejected');
    st := public._ss_news(st, 'market', (pl->>'name') || ' rechazó ir a ' || (tt->>'name') || '.');
    perform public._notify_team(st, (d->>'to')::int, 'El jugador dijo que no', (pl->>'name') || ' rechazó el traspaso. Te devolvimos ' || (d->>'amount') || ' Bucks.');
    if d->>'from' is not null then perform public._notify_team(st, (d->>'from')::int, 'Se queda', (pl->>'name') || ' rechazó irse a ' || (tt->>'name') || ' y sigue en tu equipo.'); end if;
  end if;
  perform public._ss_save(st);
end $$;

-- El precio público usa la escala de precios del admin.
drop function if exists public.player_price(numeric);
create or replace function public.player_price(media numeric) returns bigint language sql stable set search_path to '' as $$
  select public._mk_price((select data from public.site_state where id = 1), media);
$$;

-- Premios por partido: los Bucks se multiplican por la escala de precios, así ganar partidos alcanza para fichar.
CREATE OR REPLACE FUNCTION public.econ_settle()
 RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $function$
declare st jsonb; m jsonb; sd text; tid int; won boolean; mult numeric; fac numeric; ib bigint; iu bigint; bank bigint; tm jsonb; pr record; paid bigint; short int; n int := 0; changed boolean := false; tname text; opp text; sc numeric;
begin
  if auth.uid() is null then raise exception 'Entra con tu cuenta'; end if;
  perform pg_advisory_xact_lock(424242);
  select data into st from public.site_state where id = 1 for update;
  sc := public._mk_scale(st);
  for m in select x from jsonb_array_elements(st->'matches') x
    where x->>'status' = 'finished' and coalesce(x->>'type', '') <> 'friendly' and x->>'hs' is not null and x->>'as' is not null and (x->>'hs')::int <> (x->>'as')::int
      and not exists (select 1 from public.econ_settled e where e.match_id = (x->>'id')::int)
  loop
    insert into public.econ_settled(match_id) values ((m->>'id')::int) on conflict do nothing;
    if not found then continue; end if;
    n := n + 1; fac := public._econ_factor(st, m);
    foreach sd in array array['home', 'away'] loop
      tid := (m->>sd)::int; won := case when sd = 'home' then (m->>'hs')::int > (m->>'as')::int else (m->>'as')::int > (m->>'hs')::int end;
      select t into tm from jsonb_array_elements(st->'teams') t where (t->>'id')::int = tid; if tm is null then continue; end if;
      tname := tm->>'name'; opp := coalesce((select t->>'name' from jsonb_array_elements(st->'teams') t where (t->>'id')::int = (m->>(case when sd = 'home' then 'away' else 'home' end))::int), 'rival');
      mult := public._econ_mult(st, tid);
      ib := (round((case when won then 400 else 150 end) * mult * fac / 5) * 5)::bigint;
      iu := public._mk_nice((case when won then 300 else 100 end) * mult * fac * sc);
      insert into public.team_bank(team_id, bits) values (tid, ib) on conflict (team_id) do update set bits = public.team_bank.bits + ib;
      st := public._ss_set_team(st, tid, jsonb_build_object('budget', coalesce((tm->>'budget')::numeric, 0)::bigint + iu)); changed := true;
      insert into public.team_bank_log(team_id, kind, bits, bucks, note, match_id) values (tid, 'income', ib, iu, (case when won then 'Victoria' else 'Derrota' end) || ' vs ' || opp || ' · x' || mult || case when fac <> 1 then ' · bono competición x' || fac else '' end, (m->>'id')::int);
      paid := 0; short := 0;
      for pr in select (p->>'id')::int pid, p->>'name' pname, tp.bits pay, a.id acc
        from jsonb_array_elements(st->'players') p join public.team_pay tp on tp.team_id = tid and tp.player_id = (p->>'id')::int
        left join public.accounts a on a.player_id = (p->>'id')::int
        where (p->>'teamId')::int = tid and tp.bits > 0 order by tp.bits desc
      loop
        if pr.acc is null then continue; end if;
        select bits into bank from public.team_bank where team_id = tid for update;
        if bank < pr.pay then short := short + 1; end if;
        if least(bank, pr.pay) <= 0 then continue; end if;
        update public.team_bank set bits = bits - least(bank, pr.pay) where team_id = tid;
        update public.accounts set bits = bits + least(bank, pr.pay) where id = pr.acc;
        insert into public.notifications(account_id, kind, title, body, amount) values (pr.acc, 'gift', '💰 Sueldo de ' || tname || ': +' || least(bank, pr.pay) || ' Bits', 'Pago por el partido contra ' || opp || '.', least(bank, pr.pay));
        paid := paid + least(bank, pr.pay);
      end loop;
      if paid > 0 then insert into public.team_bank_log(team_id, kind, bits, note, match_id) values (tid, 'salary', -paid, 'Sueldos del partido vs ' || opp, (m->>'id')::int); end if;
      perform public._notify_team(st, tid, '💰 Ingresos: +' || ib || ' Bits y +' || iu || ' Bucks', (case when won then 'Victoria' else 'Derrota' end) || ' vs ' || opp || '. Sueldos pagados: ' || paid || ' Bits.' || case when short > 0 then ' ⚠️ A ' || short || ' jugador(es) no les alcanzó el sueldo completo.' else '' end);
    end loop;
  end loop;
  if changed then perform public._ss_save(st); end if;
  return n;
end $function$;

revoke all on function public.coach_sign(integer), public.coach_bid(integer, integer), public.coach_release(integer), public.coach_offer(integer, integer, text, integer), public.coach_offer_reply(integer, text, integer), public.coach_list(integer, integer), public.coach_buy(integer), public.coach_clause(integer), public.player_deal_reply(integer, boolean), public.market_tick() from public, anon;
grant execute on function public.coach_sign(integer), public.coach_bid(integer, integer), public.coach_release(integer), public.coach_offer(integer, integer, text, integer), public.coach_offer_reply(integer, text, integer), public.coach_list(integer, integer), public.coach_buy(integer), public.coach_clause(integer), public.player_deal_reply(integer, boolean), public.market_tick() to authenticated;
grant execute on function public.market_tick() to anon;
revoke all on function public._mk_finish(jsonb, jsonb), public._mk_deal(jsonb, text, jsonb, int, int, bigint, int), public._mk_tick(jsonb), public._mk_notify_player(int, text, text) from public, anon, authenticated;

-- Reloj del mercado: cada 5 minutos cierra subastas, vence ofertas, acepta tratos sin respuesta y devuelve préstamos.
create extension if not exists pg_cron;
select cron.unschedule(jobid) from cron.job where jobname = 'magna-market-tick';
select cron.schedule('magna-market-tick', '*/5 * * * *', 'select public.market_tick()');
