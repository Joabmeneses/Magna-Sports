-- Fichajes: nada de compra directa. Toda compra queda como oferta hasta que el jugador responde,
-- no se permite si la plantilla está llena (4, contando ofertas esperando) y se avisa a todos.
-- Reusa site_state.data.deals, que la página ya sabe mostrar en "Mi cuenta".

create or replace function public._fx_squad(st jsonb, t_id int) returns int language sql immutable set search_path to '' as $$
  select (select count(*) from jsonb_array_elements(st->'players') p where (p->>'teamId')::int = t_id)::int
       + (select count(*) from jsonb_array_elements(coalesce(st->'deals', '[]')) d where d->>'status' = 'awaiting' and (d->>'to')::int = t_id)::int;
$$;

create or replace function public._fx_notify_player(p_id int, ttl text, msg text) returns void language sql security definer set search_path to '' as $$
  insert into public.notifications (account_id, kind, title, body) select a.id, 'info', ttl, msg from public.accounts a where a.player_id = p_id;
$$;

-- Aparta los Bucks del comprador, guarda la oferta y avisa al jugador.
create or replace function public._fx_deal(st jsonb, k text, pl jsonb, from_tid int, to_tid int, amt int) returns jsonb language plpgsql volatile security definer set search_path to '' as $$
declare t jsonb; sq int := coalesce((st->>'seq')::int, 1); pid int := (pl->>'id')::int;
begin
  select x into t from jsonb_array_elements(st->'teams') x where (x->>'id')::int = to_tid;
  if public._fx_squad(st, to_tid) >= 4 then raise exception 'La plantilla de % ya está llena (4)', t->>'name'; end if;
  if coalesce((t->>'budget')::int, 0) < amt then raise exception 'Presupuesto insuficiente: la oferta es de % Bucks y hay %', amt, coalesce((t->>'budget')::int, 0); end if;
  if exists (select 1 from jsonb_array_elements(coalesce(st->'deals', '[]')) d where d->>'status' = 'awaiting' and (d->>'player')::int = pid and (d->>'to')::int = to_tid)
    then raise exception 'Ya hay una oferta esperando la respuesta de ese jugador'; end if;
  if not exists (select 1 from public.accounts a where a.player_id = pid) then raise exception 'Ese jugador no tiene cuenta todavía: no puede decidir'; end if;
  st := public._ss_set_team(st, to_tid, jsonb_build_object('budget', (t->>'budget')::int - amt));
  st := jsonb_set(st, '{deals}', coalesce(st->'deals', '[]'::jsonb) || jsonb_build_array(jsonb_build_object('id', sq, 'kind', k, 'player', pid, 'from', from_tid, 'to', to_tid, 'amount', amt, 'status', 'awaiting', 'at', to_char(now() at time zone 'utc', 'YYYY-MM-DD HH24:MI:SS'))));
  st := jsonb_set(st, '{seq}', to_jsonb(sq + 1));
  perform public._fx_notify_player(pid, '✍️ Tienes una oferta de fichaje', (t->>'name') || ' quiere ficharte por ' || amt || ' Bucks. Acéptala o recházala en Mi cuenta.');
  return st;
end $$;

-- Cancela una oferta y devuelve los Bucks al comprador.
create or replace function public._fx_refund(st jsonb, d jsonb, newst text) returns jsonb language plpgsql immutable set search_path to '' as $$
declare b int;
begin
  select coalesce((x->>'budget')::int, 0) into b from jsonb_array_elements(st->'teams') x where (x->>'id')::int = (d->>'to')::int;
  if found then st := public._ss_set_team(st, (d->>'to')::int, jsonb_build_object('budget', b + (d->>'amount')::int)); end if;
  return jsonb_set(st, '{deals}', (select jsonb_agg(case when x->>'id' = d->>'id' then x || jsonb_build_object('status', newst) else x end order by o) from jsonb_array_elements(st->'deals') with ordinality e(x, o)));
end $$;

-- Agente libre: antes entraba directo al equipo; ahora queda como oferta.
create or replace function public.coach_sign(p_player integer) returns integer language plpgsql security definer set search_path to '' as $$
declare c record; pl jsonb; price int;
begin
  select * into c from public._coach_ctx();
  if not public._ss_market_open(c.st) then raise exception 'El mercado de fichajes está cerrado'; end if;
  select p into pl from jsonb_array_elements(c.st->'players') p where (p->>'id')::int = p_player;
  if pl is null then raise exception 'Ese jugador no existe'; end if;
  if pl->>'teamId' is not null then raise exception 'Ese jugador ya tiene equipo: haz una oferta'; end if;
  if coalesce(pl->>'kind', 'player') = 'coach' then raise exception 'Es "Solo coach": no puede jugar'; end if;
  if public._tier_rank((pl->>'media')::numeric) > public._level_rank(c.team->>'level') then raise exception 'Está por encima del nivel de fichajes de tu equipo'; end if;
  price := public.player_price((pl->>'media')::numeric);
  c.st := public._fx_deal(c.st, 'sign', pl, null, c.tid, price);
  perform public._ss_save(c.st);
  return price;
end $$;

-- Venta entre equipos: aunque el vendedor acepte, falta el sí del jugador.
create or replace function public.coach_offer_reply(p_offer integer, p_action text) returns void language plpgsql security definer set search_path to '' as $$
declare c record; o jsonb; pl jsonb; newst text;
begin
  if p_action not in ('accept', 'reject', 'cancel') then raise exception 'Acción no válida'; end if;
  select * into c from public._coach_ctx();
  select x into o from jsonb_array_elements(coalesce(c.st->'offers', '[]')) x where (x->>'id')::int = p_offer;
  if o is null or o->>'status' <> 'pending' then raise exception 'Esa oferta ya no está pendiente'; end if;
  if p_action = 'cancel' and (o->>'buyer')::int <> c.tid then raise exception 'Solo quien hizo la oferta puede cancelarla'; end if;
  if p_action in ('accept', 'reject') and (o->>'seller')::int <> c.tid then raise exception 'Solo el equipo vendedor puede responderla'; end if;
  newst := case p_action when 'accept' then 'accepted' when 'reject' then 'rejected' else 'cancelled' end;
  if p_action = 'accept' then
    if not public._ss_market_open(c.st) then raise exception 'El mercado de fichajes está cerrado'; end if;
    select p into pl from jsonb_array_elements(c.st->'players') p where (p->>'id')::int = (o->>'player')::int;
    if pl is null or (pl->>'teamId')::int is distinct from c.tid then raise exception 'Ese jugador ya no está en tu plantilla'; end if;
    if (pl->>'id')::int = c.pid then raise exception 'No puedes venderte a ti mismo siendo DT'; end if;
    c.st := public._fx_deal(c.st, 'offer', pl, c.tid, (o->>'buyer')::int, (o->>'amount')::int);
  end if;
  c.st := jsonb_set(c.st, '{offers}', (select jsonb_agg(case when (x->>'id')::int = p_offer then x || jsonb_build_object('status', newst) when p_action = 'accept' and x->>'status' = 'pending' and (x->>'player')::int = (o->>'player')::int then x || '{"status":"rejected"}' else x end order by k) from jsonb_array_elements(c.st->'offers') with ordinality e(x, k)));
  perform public._ss_save(c.st);
  if p_action in ('accept', 'reject') then perform public._notify_team(c.st, (o->>'buyer')::int, case when p_action = 'accept' then 'El vendedor aceptó' else 'Oferta rechazada' end, 'Tu oferta de ' || (o->>'amount') || ' Bucks ' || case when p_action = 'accept' then 'fue aceptada por el equipo. Falta que el jugador decida.' else 'fue rechazada.' end); end if;
end $$;

-- El jugador decide.
create or replace function public.player_deal_reply(p_deal integer, p_accept boolean) returns void language plpgsql security definer set search_path to '' as $$
declare acc public.accounts; st jsonb; d jsonb; od jsonb; pl jsonb; tt jsonb; fid int; tid int; n int; st_n int; b int;
begin
  select * into acc from public.accounts where id = auth.uid();
  if acc.id is null or acc.player_id is null then raise exception 'Tu cuenta no está unida a una ficha'; end if;
  select data into st from public.site_state where id = 1 for update;
  select x into d from jsonb_array_elements(coalesce(st->'deals', '[]')) x where (x->>'id')::int = p_deal;
  if d is null or (d->>'player')::int <> acc.player_id then raise exception 'Esa oferta no es tuya'; end if;
  if d->>'status' <> 'awaiting' then raise exception 'Esa oferta ya se resolvió'; end if;
  select p into pl from jsonb_array_elements(st->'players') p where (p->>'id')::int = acc.player_id;
  fid := (d->>'from')::int; tid := (d->>'to')::int;
  select x into tt from jsonb_array_elements(st->'teams') x where (x->>'id')::int = tid;
  if not p_accept then
    st := public._fx_refund(st, d, 'rejected');
    perform public._notify_team(st, tid, 'El jugador dijo que no', (pl->>'name') || ' rechazó tu oferta. Te devolvimos ' || (d->>'amount') || ' Bucks.');
    if fid is not null then perform public._notify_team(st, fid, 'Se queda', (pl->>'name') || ' rechazó irse a ' || (tt->>'name') || '.'); end if;
  else
    if not public._ss_market_open(st) then raise exception 'El mercado de fichajes está cerrado'; end if;
    if tt is null or (pl->>'teamId')::int is distinct from fid then raise exception 'Esa oferta ya no es válida: recházala'; end if;
    select count(*), count(*) filter (where p->>'slot' = 'starter') into n, st_n from jsonb_array_elements(st->'players') p where (p->>'teamId')::int = tid;
    if n >= 4 then raise exception 'La plantilla de % ya está llena', tt->>'name'; end if;
    st := public._ss_set_player(st, acc.player_id, jsonb_build_object('teamId', tid, 'slot', case when st_n < 3 then 'starter' else 'reserve' end, 'sale', null));
    if fid is not null then
      select coalesce((x->>'budget')::int, 0) into b from jsonb_array_elements(st->'teams') x where (x->>'id')::int = fid;
      st := public._ss_set_team(st, fid, jsonb_build_object('budget', b + (d->>'amount')::int));
      perform public._notify_team(st, fid, 'Traspaso cerrado', (pl->>'name') || ' aceptó irse a ' || (tt->>'name') || ' por ' || (d->>'amount') || ' Bucks.');
    end if;
    st := jsonb_set(st, '{deals}', (select jsonb_agg(case when x->>'id' = d->>'id' then x || '{"status":"done"}' else x end order by o) from jsonb_array_elements(st->'deals') with ordinality e(x, o)));
    -- las demás ofertas por este jugador se cancelan y se devuelven
    for od in select x from jsonb_array_elements(st->'deals') x where x->>'status' = 'awaiting' and (x->>'player')::int = acc.player_id loop
      st := public._fx_refund(st, od, 'cancelled');
      perform public._notify_team(st, (od->>'to')::int, 'Fichó por otro equipo', (pl->>'name') || ' se fue a ' || (tt->>'name') || '. Te devolvimos ' || (od->>'amount') || ' Bucks.');
    end loop;
    st := public._ss_news(st, 'transfer', (pl->>'name') || ' ficha por ' || (tt->>'name') || ' por ' || (d->>'amount') || ' Bucks.');
    perform public._notify_team(st, tid, '¡Aceptó tu oferta!', (pl->>'name') || ' ya es parte de tu plantilla.');
  end if;
  perform public._ss_save(st);
end $$;

revoke all on function public._fx_notify_player(int, text, text), public._fx_deal(jsonb, text, jsonb, int, int, int) from public, anon, authenticated;
revoke all on function public.player_deal_reply(int, boolean) from public, anon;
grant execute on function public.player_deal_reply(int, boolean) to authenticated;
