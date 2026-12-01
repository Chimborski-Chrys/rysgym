import { create } from 'zustand'
import { localTZ } from '../lib/format.js'
import { registerCustom, setNameOverrides } from '../lib/exercises.js'
import { DEMO, DEMO_SEEDED } from '../lib/demo.js'
import { MOBILE, nativeLoad, nativeSave, syncReminder } from '../lib/mobile.js'
import * as sb from '../lib/supabase.js'
import { t } from '../lib/i18n.js'
import { OWNER_KEY, keepsLocalState } from '../lib/session.js'
import { useUI } from './useUI.js'

const KEY = 'gym_state_v1'
export const DEF = {
  unit: 'kg', restSec: 90, sound: true, keepAwake: true, lang: 'pt',
  theme: 'dark', accent: 'violet', body: 'male', targetW: null,
  bodyweight: [], routines: [], week: {}, dayPlan: {},
  exWeights: {}, workouts: [], active: null, customEx: [], gifSize: 'full',
  // effort: which per-set effort scale is logged — 'none' | 'rir' | 'rpe'. null, not 'none', so
  // that a profile which never chose (loaded state is overlaid on DEF, on every path: local,
  // server pull, backup import) still falls back to the `showRir` boolean this replaced and
  // keeps the column it had. See effortOf.
  reminder: { on: false, time: '08:00', tz: null }, effort: null
}
const clone = o => JSON.parse(JSON.stringify(o))

function loadState() {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return Object.assign(clone(DEF), JSON.parse(raw))
  } catch (e) { /* ignore */ }
  return clone(DEF)
}

const hasData = st => !!((st.workouts || []).length || (st.routines || []).length || (st.bodyweight || []).length)

export const useStore = create((set, get) => {
  let pushTm = null
  let saveTm = null

  // Mobile build: mirror the state into a file in the app's data directory (survives WebView
  // storage eviction) and keep the native reminder schedule in step with the weekly plan.
  const nativePersist = () => {
    clearTimeout(saveTm)
    saveTm = setTimeout(() => { saveTm = null; nativeSave(get().S); syncReminder(get().S) }, 800)
  }

  const persist = (S, push = true) => {
    S._ts = Date.now()
    registerCustom(S.customEx)
    localStorage.setItem(KEY, JSON.stringify(S))
    set({ S })
    if (MOBILE) nativePersist()
    if (push && get().user) {
      clearTimeout(pushTm)
      pushTm = setTimeout(() => get().pushState(), 1500)
    }
  }

  // A setting changed right before switching away/closing the tab must not get lost mid-debounce
  // (e.g. setting the reminder time then immediately backgrounding to test it). On mobile the
  // same applies to the file mirror — backgrounding is often the last thing before the OS
  // kills the app.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'hidden') return
    if (MOBILE && saveTm) {
      clearTimeout(saveTm)
      saveTm = null
      nativeSave(get().S)
    }
    if (pushTm) {
      clearTimeout(pushTm)
      pushTm = null
      get().pushState()
    }
  })

  // Everything a sign-out leaves behind on this device, whichever way it was triggered.
  const clearLocalSession = () => {
    get().setUser(null)
    localStorage.removeItem('gym_guest')
    localStorage.removeItem('gym_dirty')
    localStorage.removeItem(OWNER_KEY)
    localStorage.removeItem(KEY)
    persist(clone(DEF), false)
  }

  // Session -> profile -> app state. A profile without a name stops at the name prompt
  // (`needsName`); a blocked account stops at the blocked screen (`blocked`). Offline, the
  // cached user stays.
  let loadingId = null
  const loadSession = async session => {
    const id = session.user.id
    if (loadingId === id) return
    loadingId = id
    try {
      get().setGuest(false)
      let profile
      try { profile = await sb.fetchProfile(id) } catch (e) { return }
      // Stays signed in so the blocked screen can still call "delete my data".
      if (profile.disabled) {
        get().setUser(null)
        set({ needsName: false, blocked: true })
        return
      }
      if (!profile.name) { set({ needsName: true }); return }
      await get().finishLogin({ id, name: profile.name, admin: profile.is_admin })
    } finally { loadingId = null }
  }

  return {
    S: (() => { const s = loadState(); registerCustom(s.customEx); return s })(),
    user: (() => { try { return JSON.parse(localStorage.getItem('gym_user')) || null } catch { return null } })(),
    ready: false,
    needsName: false,
    blocked: false,

    // Mutate a draft of S via producer fn, then persist + schedule sync.
    update(mut, push = true) {
      const S = clone(get().S)
      mut(S)
      persist(S, push)
    },
    replaceState(S, push = false) { persist(clone(S), push) },

    isGuest: () => localStorage.getItem('gym_guest') === '1',
    setGuest(v) { if (v) localStorage.setItem('gym_guest', '1'); else localStorage.removeItem('gym_guest'); set({}) },

    setUser(u) {
      if (u) { localStorage.setItem('gym_user', JSON.stringify(u)); localStorage.removeItem('gym_guest') }
      else localStorage.removeItem('gym_user')
      set({ user: u })
    },

    // The in-progress workout stays on this device only.
    async pushState() {
      const { user } = get()
      if (!user) return
      clearTimeout(pushTm)
      try {
        const state = clone(get().S)
        delete state.active
        await sb.saveState(user.id, state)
        localStorage.removeItem('gym_dirty')
      } catch (e) { localStorage.setItem('gym_dirty', '1') }
    },
    async pullState() {
      const { user } = get()
      if (!user) return
      try {
        const row = await sb.fetchState(user.id)
        const state = row?.state
        const S = get().S
        const dirty = localStorage.getItem('gym_dirty') === '1'
        if (state && (!hasData(S) || ((state._ts || 0) >= (S._ts || 0) && !dirty))) {
          const active = S.active
          const next = Object.assign(clone(DEF), state)
          if (active) next.active = active
          persist(next, false)
        } else if (hasData(S)) { await get().pushState() }
      } catch (e) { /* offline — keep local */ }
    },

    // Final step of a login: the user is known and has a name — adopt them, then sync.
    async finishLogin(user) {
      // Local data left by another account (expired session, blocked account) is never
      // adopted — pullState could otherwise push it into this user's row.
      if (!keepsLocalState(localStorage.getItem(OWNER_KEY), user.id)) {
        localStorage.removeItem('gym_dirty')
        persist(clone(DEF), false)
      }
      localStorage.setItem(OWNER_KEY, user.id)
      get().setUser(user)
      set({ needsName: false })
      await get().pullState()
      // Re-stamp the reminder's timezone on every load — keeps it correct if you're travelling,
      // without needing to revisit Settings.
      const tz = localTZ()
      if (get().S.reminder?.on && get().S.reminder.tz !== tz) {
        get().update(s => { s.reminder = { ...s.reminder, tz } })
      }
    },

    async saveName(name) {
      const { user } = get()
      const id = user?.id || (await sb.getSession())?.user.id
      await sb.saveProfileName(id, name)
      if (user) get().setUser({ ...user, name })
      else await get().finishLogin({ id, name, admin: (await sb.fetchProfile(id)).is_admin })
    },

    async signOut() {
      try { await get().pushState(); await sb.signOutLocal() } catch (e) { /* */ }
      clearLocalSession()
      set({ needsName: false, blocked: false })
    },

    // "Sign out everywhere": kills this profile's sessions on every device, this one included.
    // Unlike signOut the request is NOT swallowed: if it fails the sessions elsewhere are still
    // valid, and wiping this device's copy of the data would sign the user out of the one place
    // it didn't reach. Caller reports the error.
    async signOutAll() {
      await get().pushState()   // never throws — stores gym_dirty and moves on when offline
      await sb.signOutGlobal()
      clearLocalSession()
    },

    // Deletes the account and its data server-side (throws if that fails), then wipes this device.
    // For a blocked account the server deletes only the data and keeps the blocked login.
    async deleteAccount() {
      await sb.deleteMyAccount()
      await sb.signOutLocal().catch(() => {})
      clearLocalSession()
      set({ blocked: false })
    },

    // Demo build only: drop the seeded example profile back in (Settings → "Reset demo data").
    // Dynamic import so the generator never ships in a self-hosted bundle.
    async resetDemo() {
      const { buildDemoState } = await import('../lib/demoSeed.js')
      localStorage.removeItem('gym_dirty')
      persist(Object.assign(clone(DEF), buildDemoState()), false)
    },

    // Boot: ask the server who we are, then pull.
    async boot() {
      // Mobile build: no backend either — restore from the file mirror (the durable copy;
      // localStorage may have been evicted since the last run) and go straight in.
      if (MOBILE) {
        const saved = await nativeLoad()
        const S = get().S
        if (saved && (!hasData(S) || (saved._ts || 0) >= (S._ts || 0))) {
          persist(Object.assign(clone(DEF), saved), false)
        } else if (hasData(S)) {
          nativeSave(S)   // first run after an update from a file-less version: seed the mirror
        }
        get().setGuest(true)
        syncReminder(get().S)
        set({ ready: true })
        return
      }
      // Demo build (GitHub Pages): no backend at all — seed once, stay in guest mode.
      if (DEMO) {
        if (!localStorage.getItem(DEMO_SEEDED)) {
          localStorage.setItem(DEMO_SEEDED, '1')
          await get().resetDemo()
        }
        get().setGuest(true)
        set({ ready: true })
        return
      }
      if (!sb.SUPABASE_ON) { get().setUser(null); set({ ready: true }); return }
      // Not awaited, so the splash never waits; on failure (offline, table missing) the cache stays.
      sb.fetchExerciseNames().then(setNameOverrides).catch(() => {})
      sb.onAuthChange((event, session) => {
        // No Supabase calls inside this callback (the SDK would deadlock) — defer.
        if (event === 'SIGNED_IN' && session) setTimeout(() => loadSession(session), 0)
        // Ended elsewhere or expired: keep the local data, just drop the account link.
        else if (event === 'SIGNED_OUT') {
          if (get().user) get().setUser(null)
          set({ needsName: false, blocked: false })
        }
      })
      try {
        const session = await sb.getSession()
        if (session) await loadSession(session)
        else get().setUser(null)
      } catch (e) { /* offline — keep local */ }
      set({ ready: true })
    }
  }
})

export { hasData }
