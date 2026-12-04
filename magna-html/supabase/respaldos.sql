-- Magna Arena · Respaldos automáticos en la nube
-- Pégalo completo en Supabase → SQL Editor → New query y pulsa Run. Solo crea cosas nuevas: no borra ni cambia datos actuales.

create table if not exists public.backups (
  id bigserial primary key,
  at timestamptz not null default now(),
  kind text not null default 'auto' check (kind in ('auto','manual','pre-restore')),
  note text,
  size integer,
  counts jsonb,
  data jsonb not null
);
alter table public.backups enable row level security;
revoke all on public.backups from anon, authenticated;

create or replace function public._backup_snapshot() returns jsonb
language sql security definer set search_path to '' as $$
  select jsonb_build_object(
    'version', 1,
    'site_state', (select data from public.site_state where id = 1),
    'team_crests', coalesce((select jsonb_agg(to_jsonb(c)) from public.team_crests c), '[]'),
    'articles', coalesce((select jsonb_agg(to_jsonb(a)) from public.articles a), '[]'),
    'accounts', coalesce((select jsonb_agg(jsonb_build_object('id',a.id,'username',a.username,'display_name',a.display_name,'role',a.role,'player_id',a.player_id,'bits',a.bits,'avatar',a.avatar,'equipped',a.equipped,'created_at',a.created_at)) from public.accounts a), '[]'),
    'inventory', coalesce((select jsonb_agg(to_jsonb(i)) from public.inventory i), '[]'),
    'bets', coalesce((select jsonb_agg(to_jsonb(b)) from public.bets b), '[]'),
    'ballon_votes', coalesce((select jsonb_agg(to_jsonb(v)) from public.ballon_votes v), '[]'),
    'event_rsvp', coalesce((select jsonb_agg(to_jsonb(r)) from public.event_rsvp r), '[]')
  );
$$;

create or replace function public._backup_make(p_kind text, p_note text) returns bigint
language plpgsql security definer set search_path to '' as $$
declare d jsonb := public._backup_snapshot(); nid bigint; st jsonb := d->'site_state';
begin
  insert into public.backups(kind, note, size, counts, data)
  values (p_kind, nullif(trim(coalesce(p_note,'')),''), octet_length(d::text),
    jsonb_build_object(
      'equipos', coalesce(jsonb_array_length(st->'teams'),0),
      'jugadores', coalesce(jsonb_array_length(st->'players'),0),
      'partidos', coalesce(jsonb_array_length(st->'matches'),0),
      'cuentas', jsonb_array_length(d->'accounts'),
      'escudos', jsonb_array_length(d->'team_crests'),
      'articulos', jsonb_array_length(d->'articles'),
      'items', jsonb_array_length(d->'inventory'),
      'apuestas', jsonb_array_length(d->'bets'),
      'rev', st->'rev'), d)
  returning id into nid;
  delete from public.backups where kind = 'auto' and id not in (select b.id from public.backups b where b.kind='auto' order by b.at desc, b.id desc limit 14);
  delete from public.backups where kind <> 'auto' and id not in (select b.id from public.backups b where b.kind<>'auto' order by b.at desc, b.id desc limit 15);
  return nid;
end $$;
revoke all on function public._backup_snapshot() from public, anon, authenticated;
revoke all on function public._backup_make(text,text) from public, anon, authenticated;

create or replace function public.admin_backup_now(p_note text default null) returns bigint
language plpgsql security definer set search_path to '' as $$
begin
  if not public.is_admin() then raise exception 'Solo administradores'; end if;
  return public._backup_make('manual', left(p_note, 120));
end $$;

create or replace function public.admin_backups() returns table(id bigint, at timestamptz, kind text, note text, size integer, counts jsonb)
language plpgsql security definer set search_path to '' as $$
begin
  if not public.is_admin() then raise exception 'Solo administradores'; end if;
  return query select b.id, b.at, b.kind, b.note, b.size, b.counts from public.backups b order by b.at desc, b.id desc;
end $$;

create or replace function public.admin_backup_get(p_id bigint) returns jsonb
language plpgsql security definer set search_path to '' as $$
declare d jsonb;
begin
  if not public.is_admin() then raise exception 'Solo administradores'; end if;
  select b.data || jsonb_build_object('backup_id', b.id, 'backup_at', b.at, 'backup_kind', b.kind) into d from public.backups b where b.id = p_id;
  if d is null then raise exception 'Respaldo no encontrado'; end if;
  return d;
end $$;

-- p_parts: 'sitio' (equipos, jugadores, partidos, torneos, escudos, noticias) y/o 'bits' (Bits, cosméticos equipados, inventarios, apuestas)
create or replace function public.admin_backup_restore(p_id bigint, p_parts text[]) returns bigint
language plpgsql security definer set search_path to '' as $$
declare d jsonb; cur int; pre bigint; st jsonb;
begin
  if not public.is_admin() then raise exception 'Solo administradores'; end if;
  if p_parts is null or not (p_parts && array['sitio','bits']) then raise exception 'Elige qué restaurar'; end if;
  select b.data into d from public.backups b where b.id = p_id;
  if d is null then raise exception 'Respaldo no encontrado'; end if;
  pre := public._backup_make('pre-restore', 'Antes de restaurar el respaldo #' || p_id);
  if 'sitio' = any(p_parts) then
    st := d->'site_state';
    if st is not null and jsonb_typeof(st) = 'object' then
      select coalesce((s.data->>'rev')::int, 0) into cur from public.site_state s where s.id = 1;
      update public.site_state set data = jsonb_set(st, '{rev}', to_jsonb(greatest(cur, coalesce((st->>'rev')::int,0)) + 1)) where id = 1;
    end if;
    delete from public.team_crests c where c.team_id not in (select r.team_id from jsonb_populate_recordset(null::public.team_crests, d->'team_crests') r);
    insert into public.team_crests select r.* from jsonb_populate_recordset(null::public.team_crests, d->'team_crests') r
      on conflict (team_id) do update set img = excluded.img, updated_at = excluded.updated_at;
    delete from public.articles a where a.id not in (select r.id from jsonb_populate_recordset(null::public.articles, d->'articles') r);
    insert into public.articles overriding system value select r.* from jsonb_populate_recordset(null::public.articles, d->'articles') r
      on conflict (id) do update set title = excluded.title, summary = excluded.summary, body = excluded.body, category = excluded.category, cover_url = excluded.cover_url, status = excluded.status, publish_at = excluded.publish_at, featured = excluded.featured, author_email = excluded.author_email, created_at = excluded.created_at, ai = excluded.ai;
  end if;
  if 'bits' = any(p_parts) then
    update public.accounts a set bits = (x->>'bits')::bigint, equipped = coalesce(x->'equipped', '{}'::jsonb)
      from jsonb_array_elements(d->'accounts') x where a.id = (x->>'id')::uuid;
    delete from public.inventory where true;
    insert into public.inventory select r.* from jsonb_populate_recordset(null::public.inventory, d->'inventory') r
      where exists (select 1 from public.accounts a where a.id = r.account_id) on conflict do nothing;
    delete from public.bets b where b.id not in (select r.id from jsonb_populate_recordset(null::public.bets, d->'bets') r);
    insert into public.bets overriding system value select r.* from jsonb_populate_recordset(null::public.bets, d->'bets') r
      where exists (select 1 from public.accounts a where a.id = r.account_id)
      on conflict (id) do update set account_id = excluded.account_id, match_id = excluded.match_id, side = excluded.side, stake = excluded.stake, odds = excluded.odds, status = excluded.status, payout = excluded.payout, created_at = excluded.created_at, settled_at = excluded.settled_at;
  end if;
  return pre;
end $$;

revoke all on function public.admin_backup_now(text), public.admin_backups(), public.admin_backup_get(bigint), public.admin_backup_restore(bigint, text[]) from public, anon;
grant execute on function public.admin_backup_now(text), public.admin_backups(), public.admin_backup_get(bigint), public.admin_backup_restore(bigint, text[]) to authenticated;

create extension if not exists pg_cron;
select cron.unschedule('magna-respaldo-diario') where exists (select 1 from cron.job where jobname = 'magna-respaldo-diario');
select cron.schedule('magna-respaldo-diario', '0 8 * * *', $$select public._backup_make('auto', null)$$); -- 3:00 a. m. hora de Colombia
select public._backup_make('auto', 'Primer respaldo');
