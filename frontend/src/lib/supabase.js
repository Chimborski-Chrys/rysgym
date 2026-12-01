// Supabase direto do navegador: login (Google ou código por e-mail), perfil, estado do usuário
// e RPCs do painel. Sem as variáveis de ambiente o cliente é null e o app roda só em modo convidado.
// Somente a chave anon fica aqui — nunca a service_role.
import { createClient } from '@supabase/supabase-js'

const URL = import.meta.env.VITE_SUPABASE_URL
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY

export const supabase = URL && KEY ? createClient(URL, KEY, { auth: { flowType: 'pkce' } }) : null
export const SUPABASE_ON = !!supabase

const ok = ({ data, error }) => { if (error) throw error; return data }

export const signInWithGoogle = () =>
  supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin } }).then(ok)
export const sendEmailCode = email => supabase.auth.signInWithOtp({ email }).then(ok)
export const verifyEmailCode = (email, token) => supabase.auth.verifyOtp({ email, token, type: 'email' }).then(ok)
export const signOutLocal = () => supabase.auth.signOut()
export const signOutGlobal = () => supabase.auth.signOut({ scope: 'global' }).then(({ error }) => { if (error) throw error })

export const getSession = () => supabase.auth.getSession().then(r => ok(r).session)
export const onAuthChange = cb => supabase.auth.onAuthStateChange(cb).data.subscription

export const fetchProfile = id =>
  supabase.from('profiles').select('id, name, is_admin, disabled').eq('id', id).single().then(ok)
export const saveProfileName = (id, name) =>
  supabase.from('profiles').update({ name }).eq('id', id).then(ok)

export const fetchState = id =>
  supabase.from('user_state').select('state').eq('user_id', id).maybeSingle().then(ok)
export const saveState = (id, state) =>
  supabase.from('user_state').upsert({ user_id: id, state }).then(ok)

// Admin-edited exercise names: public read, admin-only write (enforced by RLS).
// Paged because PostgREST returns at most 1000 rows per request and the catalogue is larger.
export async function fetchExerciseNames() {
  const rows = []
  for (let from = 0; ; from += 1000) {
    const page = await supabase.from('exercise_names').select('ex_id, name').order('ex_id').range(from, from + 999).then(ok)
    rows.push(...page)
    if (page.length < 1000) return rows
  }
}
export const saveExerciseName = (ex_id, name) =>
  supabase.from('exercise_names').upsert({ ex_id, name, updated_at: new Date().toISOString() }).then(ok)
// RLS turns a forbidden delete into "zero rows", so ask for the deleted row back.
export const deleteExerciseName = ex_id =>
  supabase.from('exercise_names').delete().eq('ex_id', ex_id).select('ex_id').then(ok)
    .then(rows => { if (!rows.length) throw new Error('not deleted') })

export const deleteMyAccount = () => supabase.rpc('delete_my_account').then(ok)
export const adminListUsers = () => supabase.rpc('admin_list_users').then(ok)
export const adminGetUser = target => supabase.rpc('admin_get_user', { target }).then(ok)
export const adminSetDisabled = (target, value) => supabase.rpc('admin_set_disabled', { target, value }).then(ok)
