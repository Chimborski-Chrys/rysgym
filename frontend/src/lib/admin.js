// Adapta o retorno cru das RPCs do painel ao formato que a tela usa.
// Datas de sincronização viram milissegundos; treinos ficam do mais novo para o mais antigo.
// O estado vem de outra pessoa e é não confiável: cada campo é forçado a texto/número aqui,
// para que um treino malformado nunca derrube a tela do administrador.
import { setsDone, workoutVolume } from './history.js'

const ms = iso => (iso ? Date.parse(iso) : 0)
const str = (v, max = 80) => (typeof v === 'string' ? v.slice(0, max) : '')
const num = v => (Number.isFinite(v) ? v : 0)
const key = v => (typeof v === 'string' || typeof v === 'number' ? String(v).slice(0, 40) : '')
const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v)
const guard = fn => { try { return num(fn()) } catch { return 0 } }

export const mapAdminRow = r => ({
  id: r.id, name: r.name || '', created: r.created_at, disabled: r.disabled, admin: r.is_admin,
  workouts: r.workouts || 0, lastWorkout: /^\d{4}-\d{2}-\d{2}$/.test(r.last_workout) ? r.last_workout : null, lastSync: ms(r.last_sync),
})

const mapWorkout = w => ({
  id: key(w.id), name: str(w.name), d: /^\d{4}-\d{2}-\d{2}$/.test(w.d) ? w.d : '',
  start: num(w.start), end: num(w.end),
  sets: guard(() => setsDone(w)), vol: guard(() => w.vol ?? workoutVolume(w)),
  prs: Array.isArray(w.prs) ? w.prs.length : 0,
})

export const mapAdminDetail = d => ({
  user: { ...d.user, name: d.user.name || '' },
  unit: d.unit === 'lb' ? 'lb' : 'kg',
  lastSync: ms(d.lastSync),
  routines: (Array.isArray(d.routines) ? d.routines : []).filter(isObj)
    .map(r => ({ id: key(r.id), name: str(r.name), count: Array.isArray(r.ex) ? r.ex.length : 0 })),
  workouts: (Array.isArray(d.workouts) ? d.workouts : []).filter(isObj).map(mapWorkout).reverse(),
})
