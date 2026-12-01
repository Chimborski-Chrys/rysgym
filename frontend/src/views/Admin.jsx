import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'
import { adminListUsers, adminGetUser, adminSetDisabled, fetchExerciseNames, saveExerciseName, deleteExerciseName } from '../lib/supabase.js'
import { EXDB, exName, nameOverride, setNameOverride, setNameOverrides } from '../lib/exercises.js'
import { mapAdminRow, mapAdminDetail } from '../lib/admin.js'
import { t } from '../lib/i18n.js'
import { fmtDate, fmtVol, fmtDur } from '../lib/format.js'
import { confirmSheet } from '../sheets.jsx'
import Icon from '../components/Icon.jsx'
import { Thumb } from '../components/Media.jsx'
import { Button } from '../components/ui.jsx'

// Admin-only dashboard (web only). Access is enforced by the database functions, not by this screen.

const displayName = n => n || t('No name')

const rel = ts => {
  if (!ts) return t('never')
  const s = Math.max(0, (Date.now() - ts) / 1000)
  if (s < 60) return t('just now')
  if (s < 3600) return t('{0}m ago', Math.floor(s / 60))
  if (s < 86400) return t('{0}h ago', Math.floor(s / 3600))
  return t('{0}d ago', Math.floor(s / 86400))
}

function UserDetail({ id, onChanged, close }) {
  const [d, setD] = useState(null)
  const toast = useUI(s => s.toast)
  useEffect(() => { adminGetUser(id).then(r => setD(mapAdminDetail(r))).catch(() => toast(t('Failed to load'))) }, [id])
  if (!d) return <div className="muted small">{t('Loading…')}</div>
  const u = d.user
  const setDisabled = disabled => {
    adminSetDisabled(u.id, disabled)
      .then(() => { toast(disabled ? t('User disabled') : t('User enabled')); onChanged(); close() })
      .catch(() => toast(t('Could not update the account.')))
  }
  return <>
    <h3 className="capitalize">{displayName(u.name)}</h3>
    <div className="row" style={{ gap: 6, flexWrap: 'wrap', margin: '8px 0 12px' }}>
      {u.admin && <span className="tag acc">{t('admin')}</span>}
      {u.disabled && <span className="tag" style={{ color: 'var(--red)' }}>{t('disabled')}</span>}
      <span className="tag">{t('joined {0}', u.created ? fmtDate(u.created.slice(0, 10)) : '—')}</span>
    </div>
    <div className="tiles" style={{ textAlign: 'left' }}>
      <div className="tile"><div className="l">{t('Workouts')}</div><div className="v" style={{ fontSize: '1.1rem' }}>{d.workouts.length}</div></div>
      <div className="tile"><div className="l">{t('Routines')}</div><div className="v" style={{ fontSize: '1.1rem' }}>{d.routines.length}</div></div>
      <div className="tile"><div className="l">{t('Last sync')}</div><div className="v" style={{ fontSize: '.95rem' }}>{rel(d.lastSync)}</div></div>
    </div>
    {!u.admin && <button className={'btn ' + (u.disabled ? 'primary' : 'danger')} style={{ margin: '12px 0 4px' }}
      onClick={() => u.disabled ? setDisabled(false)
        : confirmSheet({ title: t('Disable {0}?', displayName(u.name)), message: t('They are signed out everywhere and can no longer sync or log in until re-enabled.'), confirmText: t('Disable'), danger: true, onConfirm: () => setDisabled(true) })}>
      {u.disabled ? t('Enable account') : t('Disable account')}</button>}
    <h4 className="sec">{t('Routines')}</h4>
    {d.routines.length ? <div className="list" style={{ gap: 0 }}>
      {d.routines.map(r => <div key={r.id} className="row between" style={{ padding: '9px 2px', borderBottom: '1px solid var(--sep)' }}>
        <div className="small" style={{ fontWeight: 600 }}>{r.name}</div>
        <span className="small muted">{t('{0} exercises', r.count)}</span>
      </div>)}
    </div> : <div className="empty small">{t('No routines.')}</div>}
    <h4 className="sec">{t('Workout history')}</h4>
    {d.workouts.length ? <div className="list" style={{ gap: 0 }}>
      {d.workouts.slice(0, 60).map(w => <div key={w.id} className="row between" style={{ padding: '9px 2px', borderBottom: '1px solid var(--sep)' }}>
        <div><div className="small" style={{ fontWeight: 600 }}>{w.name}</div>
          <div className="dim" style={{ fontSize: '.72rem' }}>{w.d ? fmtDate(w.d, true) : '—'} · {fmtDur((w.end || w.start) - w.start)} · {t('{0} sets', w.sets)}{w.prs ? ' · ' + t('{0} PR', w.prs) : ''}</div></div>
        <span className="small muted">{fmtVol(w.vol, d.unit)}</span>
      </div>)}
    </div> : <div className="empty small">{t('No workouts logged.')}</div>}
  </>
}

// Edits the Portuguese name, whatever language the admin is using.
function EditName({ ex, defaultName, close }) {
  const override = nameOverride(ex.id)
  const [name, setName] = useState(override || defaultName)
  const [busy, setBusy] = useState(false)
  const toast = useUI(s => s.toast)
  // The local name only changes after the server accepted it.
  const commit = (request, value, message) => {
    setBusy(true)
    request.then(() => { setNameOverride(ex.id, value); toast(message); close() })
      .catch(() => { toast(t('Could not save the name.')); setBusy(false) })
  }
  const save = ev => {
    ev.preventDefault()
    if (busy) return
    const v = name.trim()
    if (!v) { toast(t('Give it a name')); return }
    commit(saveExerciseName(ex.id, v), v, t('Saved'))
  }
  return <form onSubmit={save}>
    <h3>{t('Edit exercise name')}</h3>
    <div className="muted small">{t('Original name (English)')}</div>
    <div style={{ fontWeight: 600, marginBottom: 12 }}>{ex.n}</div>
    <label className="muted small" htmlFor="exname">{t('Name in Portuguese (pt-BR)')}</label>
    <input id="exname" className="input" maxLength={120} value={name} onChange={ev => setName(ev.target.value)} style={{ margin: '4px 0 14px' }} />
    <Button type="submit" variant="primary" disabled={busy}>{busy ? t('Saving…') : t('Save')}</Button>
    {override && <><div style={{ height: 8 }} /><Button type="button" variant="danger" disabled={busy}
      onClick={() => commit(deleteExerciseName(ex.id), null, t('Default name restored'))}>{t('Restore default')}</Button></>}
  </form>
}

function ExerciseNames() {
  const [pt, setPt] = useState(null)   // default pt-BR names, loaded even if the app is in another language
  const [failed, setFailed] = useState(false)
  const [q, setQ] = useState('')
  const [shown, setShown] = useState(40)
  const openSheet = useUI(s => s.openSheet)
  const load = () => {
    setFailed(false)
    Promise.all([import('../locales/pt.js'), fetchExerciseNames()])
      .then(([pack, rows]) => { setNameOverrides(rows); setPt(pack.default) })
      .catch(() => setFailed(true))
  }
  useEffect(() => { load() }, [])
  const title = <h3>{t('Exercise names')}</h3>
  if (failed) return <>{title}<div className="empty">{t('Could not load the exercise names.')}</div><Button onClick={load}>{t('Try again')}</Button></>
  if (!pt) return <>{title}<div className="muted small">{t('Loading…')}</div></>

  const defaultName = e => pt[e.n] || e.n
  const ptName = e => nameOverride(e.id) || defaultName(e)
  const ql = q.toLowerCase().trim()
  const hit = name => name.toLowerCase().includes(ql)
  const found = ql ? EXDB.filter(e => hit(e.n) || hit(ptName(e)) || hit(exName(e))) : EXDB
  const edit = e => openSheet(close => <EditName ex={e} defaultName={defaultName(e)} close={close} />)
  return <>
    {title}
    <div className="search" style={{ marginBottom: 10 }}><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" /></svg>
      <input className="input" placeholder={t('Search…')} value={q} onChange={e => { setQ(e.target.value); setShown(40) }} /></div>
    <div className="list">
      {found.slice(0, shown).map(e => <div key={e.id} className="item" onClick={() => edit(e)}>
        <Thumb ex={e} /><div className="grow"><div className="tt">{ptName(e)}</div><div className="ss">{e.n}</div></div><Icon name="chevronRight" className="chev" />
      </div>)}
      {!found.length && <div className="empty">{t('No match')}</div>}
    </div>
    {found.length > shown && <><div style={{ height: 8 }} /><Button onClick={() => setShown(s => s + 40)}>{t('Show more')}</Button></>}
  </>
}

export default function Admin() {
  const nav = useNavigate()
  const user = useStore(s => s.user)
  const toast = useUI(s => s.toast)
  const openSheet = useUI(s => s.openSheet)
  const [users, setUsers] = useState(null)
  const [loading, setLoading] = useState(false)

  const loadUsers = () => {
    setLoading(true)
    return adminListUsers().then(rows => setUsers(rows.map(mapAdminRow))).catch(() => toast(t('Failed to load'))).finally(() => setLoading(false))
  }
  useEffect(() => { if (user?.admin) loadUsers() }, [])
  if (!user?.admin) return null

  const openUser = id => openSheet(close => <UserDetail id={id} onChanged={loadUsers} close={close} />)
  const activeCount = (users || []).filter(u => u.lastSync && Date.now() - u.lastSync < 7 * 86400000).length
  const disabledCount = (users || []).filter(u => u.disabled).length

  return <div className="narrow">
    <div className="hdr">
      <button className="iconbtn" onClick={() => nav('/settings')} aria-label={t('Back')}><Icon name="chevronLeft" /></button>
      <div style={{ flex: 1, marginLeft: 8 }}><h1 style={{ margin: 0 }}>{t('Admin')}</h1>
        <div className="sub">{users ? t('{0} users · {1} active this week', users.length, activeCount) : t('Loading…')}</div></div>
      <button className="iconbtn" disabled={loading} onClick={loadUsers} aria-label={t('Refresh')}>↻</button>
    </div>

    <div className="tiles" style={{ marginBottom: 12 }}>
      <div className="tile"><div className="l">{t('Users')}</div><div className="v">{users ? users.length : '—'}</div></div>
      <div className="tile"><div className="l">{t('Active 7d')}</div><div className="v">{users ? activeCount : '—'}</div></div>
      <div className="tile"><div className="l">{t('Disabled')}</div><div className="v">{users ? disabledCount : '—'}</div></div>
    </div>

    <div className="list" style={{ marginBottom: 12 }}>
      <div className="item" onClick={() => openSheet(() => <ExerciseNames />)}>
        <div className="grow"><div className="tt">{t('Exercise names')}</div><div className="ss">{t('Rename exercises in Portuguese, for everyone')}</div></div>
        <Icon name="chevronRight" className="chev" />
      </div>
    </div>

    <h4 className="sec">Users</h4>
    <div className="list">
      {(users || []).map(u => <div key={u.id} className="item" onClick={() => openUser(u.id)} style={u.disabled ? { opacity: .55 } : null}>
        <div className="grow"><div className="tt">{displayName(u.name)} {u.admin && <span className="tag acc" style={{ marginLeft: 4 }}>{t('admin')}</span>}{u.disabled && <span className="tag" style={{ marginLeft: 4, color: 'var(--red)' }}>{t('off')}</span>}</div>
          <div className="ss">{t('joined {0}', u.created ? fmtDate(u.created.slice(0, 10)) : '—') + ' · ' + t('{0} workouts', u.workouts) + (u.lastWorkout ? ' · ' + t('last {0}', fmtDate(u.lastWorkout)) : '') + ' · ' + t('synced {0}', rel(u.lastSync))}</div></div>
        <Icon name="chevronRight" className="chev" />
      </div>)}
      {users && !users.length && <div className="empty">{t('No users yet.')}</div>}
    </div>
  </div>
}
