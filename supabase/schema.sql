-- RysGym — esquema do banco no Supabase (Postgres).
-- Rode este arquivo inteiro no painel do Supabase: SQL Editor → New query → Run.
-- Pode ser executado mais de uma vez sem perder dados.
--
-- Modelo de segurança:
--   * O e-mail fica só em auth.users (área de autenticação do Supabase). Nenhuma tabela
--     daqui guarda e-mail: os dados são ligados apenas ao id aleatório da conta.
--   * RLS ligado em todas as tabelas: cada pessoa só lê e grava o próprio registro.
--     Exceção: exercise_names (nomes de exercícios), que todos leem e só administrador grava.
--   * Administradores não leem as tabelas diretamente; usam funções que devolvem só o
--     necessário para o painel (sem peso corporal, sem e-mail).
--   * Ninguém consegue se promover a administrador nem se desbloquear: o cliente só tem
--     permissão de alterar a coluna "name" do próprio perfil.

-- ---------------------------------------------------------------- tabelas

create table if not exists public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  name       text not null default '' check (char_length(name) <= 40),
  is_admin   boolean not null default false,
  disabled   boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.user_state (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  -- limite de 5 MB por pessoa: impede que uma conta encha o banco
  state      jsonb not null check (jsonb_typeof(state) = 'object' and octet_length(state::text) <= 5000000),
  updated_at timestamptz not null default now()
);

alter table public.profiles   enable row level security;
alter table public.user_state enable row level security;

-- ---------------------------------------------------------------- funções auxiliares

-- security definer: consultam profiles sem passar pelo RLS (evita recursão nas políticas).
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and is_admin and not disabled
  );
$$;

create or replace function public.is_active()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and not disabled
  );
$$;

-- Cria o perfil quando a conta nasce. O nome vem do Google quando existe; nunca do e-mail.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, name)
  values (
    new.id,
    left(coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''), 40)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Conta bloqueada não pode trocar o e-mail: isso liberaria o e-mail antigo para um novo cadastro.
create or replace function public.block_disabled_email_change()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.email is distinct from old.email
     and exists (select 1 from public.profiles where id = old.id and disabled) then
    raise exception 'conta bloqueada' using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists on_auth_user_email_change on auth.users;
create trigger on_auth_user_email_change
  before update of email on auth.users
  for each row execute function public.block_disabled_email_change();

create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists user_state_touch on public.user_state;
create trigger user_state_touch
  before update on public.user_state
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------- permissões de tabela

-- O Supabase concede tudo a anon/authenticated por padrão; aqui fica só o mínimo.
revoke all on public.profiles, public.user_state from anon, authenticated;

grant select        on public.profiles to authenticated;
grant update (name) on public.profiles to authenticated;   -- is_admin e disabled ficam fora
grant select, insert, update, delete on public.user_state to authenticated;

-- ---------------------------------------------------------------- políticas (RLS)

drop policy if exists profiles_select_own on public.profiles;
create policy profiles_select_own on public.profiles
  for select to authenticated
  using (id = (select auth.uid()));

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- Conta bloqueada perde leitura e escrita do próprio estado.
drop policy if exists user_state_select_own on public.user_state;
create policy user_state_select_own on public.user_state
  for select to authenticated
  using (user_id = (select auth.uid()) and (select public.is_active()));

drop policy if exists user_state_insert_own on public.user_state;
create policy user_state_insert_own on public.user_state
  for insert to authenticated
  with check (user_id = (select auth.uid()) and (select public.is_active()));

drop policy if exists user_state_update_own on public.user_state;
create policy user_state_update_own on public.user_state
  for update to authenticated
  using (user_id = (select auth.uid()) and (select public.is_active()))
  with check (user_id = (select auth.uid()) and (select public.is_active()));

drop policy if exists user_state_delete_own on public.user_state;
create policy user_state_delete_own on public.user_state
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------- nomes de exercícios (editados no painel)

-- Dado público e global: todos leem (inclusive sem login); só administrador grava.
create table if not exists public.exercise_names (
  ex_id      text primary key check (char_length(ex_id) between 1 and 20),
  name       text not null check (char_length(btrim(name)) between 1 and 120 and char_length(name) <= 120),
  updated_at timestamptz not null default now()
);

alter table public.exercise_names enable row level security;

revoke all on public.exercise_names from anon, authenticated;
grant select on public.exercise_names to anon, authenticated;
grant insert, update, delete on public.exercise_names to authenticated;

drop policy if exists exercise_names_select on public.exercise_names;
create policy exercise_names_select on public.exercise_names
  for select to anon, authenticated
  using (true);

drop policy if exists exercise_names_insert_admin on public.exercise_names;
create policy exercise_names_insert_admin on public.exercise_names
  for insert to authenticated
  with check ((select public.is_admin()));

drop policy if exists exercise_names_update_admin on public.exercise_names;
create policy exercise_names_update_admin on public.exercise_names
  for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists exercise_names_delete_admin on public.exercise_names;
create policy exercise_names_delete_admin on public.exercise_names
  for delete to authenticated
  using ((select public.is_admin()));

-- ---------------------------------------------------------------- funções do app (RPC)

-- Excluir a própria conta: apaga o login e, em cascata, perfil e treinos.
-- Conta bloqueada só apaga os treinos: o login e o perfil bloqueado ficam, e é isso que
-- impede a pessoa de se cadastrar de novo com o mesmo e-mail (o Supabase não aceita dois
-- logins com o mesmo e-mail; entrar de novo cai na mesma conta bloqueada).
create or replace function public.delete_my_account()
returns void language plpgsql security definer set search_path = '' as $$
begin
  if public.is_active() then
    delete from auth.users where id = (select auth.uid());
  else
    delete from public.user_state where user_id = (select auth.uid());
  end if;
end;
$$;

-- Painel: lista de pessoas. Para quem não é administrador devolve zero linhas.
create or replace function public.admin_list_users()
returns table (
  id uuid, name text, created_at timestamptz, disabled boolean, is_admin boolean,
  workouts integer, last_workout text, last_sync timestamptz
)
language sql stable security definer set search_path = '' as $$
  select
    p.id, p.name, p.created_at, p.disabled, p.is_admin,
    coalesce(jsonb_array_length(w.list), 0),
    w.list -> -1 ->> 'd',
    s.updated_at
  from public.profiles p
  left join public.user_state s on s.user_id = p.id
  left join lateral (
    select case when jsonb_typeof(s.state -> 'workouts') = 'array' then s.state -> 'workouts' end as list
  ) w on true
  where (select public.is_admin())
  order by p.created_at;
$$;

-- Painel: treinos e rotinas de uma pessoa. Não devolve peso corporal nem e-mail.
create or replace function public.admin_get_user(target uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'user', jsonb_build_object(
      'id', p.id, 'name', p.name, 'created', p.created_at,
      'disabled', p.disabled, 'admin', p.is_admin
    ),
    'unit',     coalesce(s.state ->> 'unit', 'kg'),
    'lastSync', s.updated_at,
    'routines', coalesce(s.state -> 'routines', '[]'::jsonb),
    'workouts', coalesce(s.state -> 'workouts', '[]'::jsonb)
  )
  from public.profiles p
  left join public.user_state s on s.user_id = p.id
  where p.id = target and (select public.is_admin());
$$;

-- Painel: bloquear ou desbloquear. Administradores não podem ser bloqueados por aqui.
create or replace function public.admin_set_disabled(target uuid, value boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then
    raise exception 'acesso negado' using errcode = '42501';
  end if;
  update public.profiles set disabled = value where id = target and not is_admin;
  if not found then
    raise exception 'usuário não encontrado ou é administrador' using errcode = 'P0002';
  end if;
  -- Encerra os logins abertos da conta bloqueada. É um reforço: o RLS já nega os dados,
  -- então uma falha aqui não pode impedir o bloqueio.
  if value then
    begin
      delete from auth.sessions where user_id = target;
    exception when others then null;
    end;
  end if;
end;
$$;

-- Funções novas ficam executáveis por todos por padrão; aqui só quem está logado.
-- (As duas funções de trigger ficam de fora: o Postgres não deixa chamá-las diretamente.)
revoke execute on function
  public.is_admin(), public.is_active(),
  public.delete_my_account(), public.admin_list_users(), public.admin_get_user(uuid),
  public.admin_set_disabled(uuid, boolean)
from public, anon, authenticated;

grant execute on function
  public.is_admin(), public.is_active(),
  public.delete_my_account(), public.admin_list_users(), public.admin_get_user(uuid),
  public.admin_set_disabled(uuid, boolean)
to authenticated;

-- ---------------------------------------------------------------- primeiro administrador
-- Depois de criar sua conta pelo app, copie seu id em Authentication → Users e rode:
--   update public.profiles set is_admin = true where id = 'COLE-SEU-ID-AQUI';
