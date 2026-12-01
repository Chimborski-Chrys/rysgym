import { EXDB } from './exercises-data.js'
import { t, getLang, refreshUI } from './i18n.js'

export { EXDB }
export const EXIDX = {}
EXDB.forEach(e => { EXIDX[e.id] = e })
export const BODYPARTS = [...new Set(EXDB.map(e => e.bp))].sort()

// Admin-edited Portuguese names (table exercise_names), cached for offline boot.
// The cache is global, not per account, so signing out keeps it.
const NAMES_KEY = 'gym_exnames_v1'
const CATALOGUE = new Set(EXDB.map(e => e.id))
// Cache and server rows are untrusted: only catalogue ids with a non-blank string pass.
const toNames = pairs => new Map(pairs.filter(([id, n]) => CATALOGUE.has(id) && typeof n === 'string' && n.trim()))
function readNames() {
  try { return toNames(Object.entries(JSON.parse(localStorage.getItem(NAMES_KEY)) || {})) } catch { return new Map() }
}
let ptNames = readNames()
function storeNames(pairs) {
  const next = toNames(pairs)
  // Most boots bring nothing new: skip the write and the whole-app re-render.
  if (next.size === ptNames.size && [...next].every(([id, n]) => ptNames.get(id) === n)) return
  ptNames = next
  try { localStorage.setItem(NAMES_KEY, JSON.stringify(Object.fromEntries(ptNames))) } catch { /* no storage: memory only */ }
  refreshUI()
}
export const nameOverride = id => ptNames.get(id)
export const setNameOverrides = rows => storeNames(rows.map(r => [r.ex_id, r.name]))
// A null name removes the override.
export const setNameOverride = (id, name) => storeNames([...new Map(ptNames).set(id, name)])

// Display name: admin override (pt only), else the translation in the active language, else ex.n.
export const exName = ex => {
  if (!ex) return ''
  const item = typeof ex === 'string' ? EXIDX[ex] : ex
  if (!item) return typeof ex === 'string' ? ex : ''
  return (getLang() === 'pt' && nameOverride(item.id)) || t(item.n || '') || item.n || ''
}


// Equipment options present in a given list of exercises, most common first (issue #6).
// Deriving them from the *already filtered* list keeps the chip row short and means
// every body-part × equipment combination on screen has results behind it.
export function equipmentOf(list) {
  const c = {}
  list.forEach(e => { if (e.eq) c[e.eq] = (c[e.eq] || 0) + 1 })
  return Object.keys(c).sort((a, b) => c[b] - c[a] || (a < b ? -1 : 1))
}

// Custom (user-created) exercises live in synced state S.customEx (issue #11) and are
// merged into the id index here so every EXIDX[id] lookup keeps working unchanged.
let customIds = []
export function registerCustom(list) {
  customIds.forEach(id => delete EXIDX[id])
  customIds = (list || []).map(e => e.id)
  ;(list || []).forEach(e => { EXIDX[e.id] = e })
}
// Full searchable catalogue — customs first so your own exercises are easy to find.
export const allExercises = st => [...(st.customEx || []), ...EXDB]

// Media normally sits next to the app (img/ and gif/, mounted into the web container).
// A build can point them somewhere else — the demo build pulls them off a CDN instead of
const CDN_IMG = 'https://cdn.jsdelivr.net/gh/hasaneyldrm/exercises-dataset@7455efae41b330c265e7cd4b78dfa848e7ce5ebd/images/'
const CDN_GIF = 'https://cdn.jsdelivr.net/gh/hasaneyldrm/exercises-dataset@7455efae41b330c265e7cd4b78dfa848e7ce5ebd/videos/'
const IMG_BASE = import.meta.env.VITE_IMG_BASE || CDN_IMG
const GIF_BASE = import.meta.env.VITE_GIF_BASE || CDN_GIF
export const imgSrc = ex => ex?.img ? (ex.img.startsWith('http') ? ex.img : IMG_BASE + ex.img) : ''
export const gifSrc = ex => ex?.gif ? (ex.gif.startsWith('http') ? ex.gif : GIF_BASE + ex.gif) : ''

// Cardio exercises log time + speed instead of weight × reps.
export const isCardio = idOrEx => (typeof idOrEx === 'string' ? EXIDX[idOrEx] : idOrEx)?.bp === 'cardio'

// Exercises the dataset already knows carry no external load (issue #32) — a quarter of the
// catalogue. This seeds the `bw` flag on a fresh config so a push-up never asks for a weight
// nobody was going to enter. It is only the default: the flag lives on the config, so a dip
// done with a belt can turn it off and a custom exercise can turn it on.
export const isBodyweightEq = idOrEx =>
  (typeof idOrEx === 'string' ? EXIDX[idOrEx] : idOrEx)?.eq === 'body weight'

// An id that resolves to nothing — a plan file built against a different exercise dataset,
// a custom exercise deleted on another device before the sync arrived — still has to
// render. A placeholder keeps it visible (and removable) instead of taking the whole view
// down on the first `ex.n`.
export const exOr = id => EXIDX[id] ||
  { id, n: t('Unknown exercise'), bp: '', tg: '', eq: '', sm: [], st: [], missing: true }
