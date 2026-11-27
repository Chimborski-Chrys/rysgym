import { useStore } from '../store/useStore.js'
import { t } from '../lib/i18n.js'
import { DEMO, REPO } from '../lib/demo.js'
import { SUPABASE_ON, signInWithGoogle, sendEmailCode, verifyEmailCode } from '../lib/supabase.js'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import Logo from '../components/Logo.jsx'
import { Button, TextField } from '../components/ui.jsx'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const CODE_RE = /^\d{6}$/

// Supabase's own messages never reach the screen: they can name accounts and internals.
const failMsg = e => e?.status === 429
  ? t('Too many attempts. Wait a minute and try again.')
  : t('Could not sign in. Check your connection and try again.')

const head = <>
  <div style={{ display: 'flex', justifyContent: 'center' }}><Logo size={76} /></div>
  <h1 style={{ fontSize: 38, fontWeight: 800, letterSpacing: '-.03em', margin: '14px 0 4px' }}>Rys<span className="wm-gym">Gym</span></h1>
</>
const wrap = { display: 'flex', flexDirection: 'column', justifyContent: 'center', minHeight: '78vh', textAlign: 'center' }
// Public pages, reachable before signing in
const legal = (
  <div className="dim small" style={{ marginTop: 22, display: 'flex', gap: 18, justifyContent: 'center' }}>
    <Link to="/about">{t('About and license')}</Link>
    <Link to="/privacy">{t('Privacy and your data')}</Link>
  </div>
)
const errStyle = { color: 'var(--red)', marginTop: 8 }

// First sign-in: profiles start with no name, and the e-mail is never used as one.
function NameStep() {
  const { saveName, signOut } = useStore()
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const go = async e => {
    e.preventDefault()
    const n = name.trim()
    if (!n) { setErr(t('Enter a name')); return }
    setBusy(true); setErr('')
    try { await saveName(n) } catch { setErr(t('Could not save your name. Try again.')); setBusy(false) }
  }
  return (
    <form className="narrow" style={wrap} onSubmit={go}>
      {head}
      <div className="muted" style={{ marginBottom: 20 }}>{t('What should we call you?')}</div>
      <TextField autoFocus placeholder={t('Your name')} maxLength={40} value={name} disabled={busy}
        onChange={e => setName(e.target.value)} />
      {err && <div className="small" role="alert" style={errStyle}>{err}</div>}
      <div style={{ height: 12 }} />
      <Button variant="primary" type="submit" disabled={busy}>{busy ? t('Saving…') : t('Continue')}</Button>
      <div style={{ height: 10 }} />
      <Button variant="ghost" className="dim" type="button" disabled={busy} onClick={() => signOut()}>{t('Cancel')}</Button>
    </form>
  )
}

// Blocked account: the only things left are deleting the stored data and signing out.
function BlockedStep() {
  const { deleteAccount, signOut } = useStore()
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [armed, setArmed] = useState(false)
  const del = async () => {
    if (!armed) { setArmed(true); return }
    setBusy(true); setMsg('')
    try { await deleteAccount() } catch { setMsg(t('Could not delete your data. Try again.')); setBusy(false); setArmed(false) }
  }
  return (
    <div className="narrow" style={wrap}>
      {head}
      <div className="muted" role="alert" style={{ marginBottom: 24 }}>{t('This account is blocked.')}</div>
      <Button variant="tinted" icon="trash" disabled={busy} onClick={del}>
        {busy ? t('Deleting…') : armed ? t('Tap again to delete everything') : t('Delete my data')}</Button>
      {msg && <div className="small" role="alert" style={errStyle}>{msg}</div>}
      <div style={{ height: 10 }} />
      <Button variant="ghost" className="dim" disabled={busy} onClick={() => signOut()}>{t('Sign out')}</Button>
    </div>
  )
}

function EmailLogin() {
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  const send = async e => {
    e?.preventDefault()
    const addr = email.trim()
    if (!EMAIL_RE.test(addr)) { setErr(t('Enter a valid e-mail address.')); return }
    setBusy(true); setErr('')
    try { await sendEmailCode(addr); setSent(true); setCode('') } catch (x) { setErr(failMsg(x)) }
    setBusy(false)
  }
  const verify = async e => {
    e.preventDefault()
    if (!CODE_RE.test(code)) { setErr(t('Enter the 6-digit code.')); return }
    setBusy(true); setErr('')
    try { await verifyEmailCode(email.trim(), code) }
    catch (x) { setErr(x?.status === 429 ? failMsg(x) : t('Invalid or expired code. Check it or request a new one.')); setBusy(false) }
  }
  const back = () => { setSent(false); setCode(''); setErr('') }

  if (!sent) return (
    <form onSubmit={send}>
      <TextField type="email" inputMode="email" autoComplete="email" placeholder={t('Your e-mail')} value={email}
        disabled={busy} onChange={e => setEmail(e.target.value)} />
      <div style={{ height: 10 }} />
      <Button type="submit" icon="sparkles" disabled={busy}>{busy ? t('Sending…') : t('Send code')}</Button>
      {err && <div className="small" role="alert" style={errStyle}>{err}</div>}
    </form>
  )
  return (
    <form onSubmit={verify}>
      <div className="muted small" style={{ marginBottom: 10 }}>{t('We sent a 6-digit code to your e-mail. It may take a minute.')}</div>
      <TextField autoFocus inputMode="numeric" autoComplete="one-time-code" placeholder="000000" maxLength={6} value={code}
        disabled={busy} onChange={e => setCode(e.target.value.replace(/\D/g, ''))}
        style={{ letterSpacing: '.3em', fontWeight: 600, textAlign: 'center' }} />
      <div style={{ height: 10 }} />
      <Button variant="primary" type="submit" disabled={busy}>{busy ? t('Signing in…') : t('Sign in')}</Button>
      {err && <div className="small" role="alert" style={errStyle}>{err}</div>}
      <div className="row" style={{ justifyContent: 'center', gap: 4, marginTop: 6 }}>
        <Button variant="ghost" size="sm" className="dim" type="button" disabled={busy} onClick={send}>{t('Resend code')}</Button>
        <Button variant="ghost" size="sm" className="dim" type="button" disabled={busy} onClick={back}>{t('Change e-mail')}</Button>
      </div>
    </form>
  )
}

export default function Login({ onBack }) {
  const { setGuest, needsName, blocked } = useStore()
  const [googleBusy, setGoogleBusy] = useState(false)
  const [googleErr, setGoogleErr] = useState('')
  const google = async () => {
    setGoogleBusy(true); setGoogleErr('')
    try { await signInWithGoogle() } catch (x) { setGoogleErr(failMsg(x)); setGoogleBusy(false) }
  }

  if (blocked) return <BlockedStep />
  if (needsName) return <NameStep />

  // Demo build: no backend to sign in against — the only way in is the local guest profile.
  if (DEMO) return (
    <div className="narrow" style={wrap}>
      {head}
      <div className="muted" style={{ marginBottom: 30 }}>{t('Live demo — everything stays in this browser.')}</div>
      <Button variant="primary" icon="sparkles" onClick={() => setGuest(true)}>{t('Start the demo')}</Button>
      <div className="card small muted" style={{ textAlign: 'left', marginTop: 16 }}>
        {t('This demo runs entirely in your browser on example data — nothing is sent anywhere. Sign-in and sync across your devices come with your own RysGym setup.')}
      </div>
      {REPO && <div className="dim small" style={{ marginTop: 22, lineHeight: 1.6 }}>
        <a href={REPO} target="_blank" rel="noopener">{t('Self-host it in a minute →')}</a>
      </div>}
      {legal}
    </div>
  )

  return (
    <div className="narrow" style={wrap}>
      {onBack && <Button variant="ghost" size="sm" className="dim" icon="chevronLeft" onClick={onBack} style={{ alignSelf: 'flex-start' }}>{t('Back')}</Button>}
      {head}
      <div className="muted" style={{ marginBottom: 34 }}>{t('Train. Log. Evolve.')}</div>
      {SUPABASE_ON && <>
        <Button variant="primary" icon="person" onClick={google} disabled={googleBusy}>{googleBusy ? t('Redirecting…') : t('Sign in with Google')}</Button>
        {googleErr && <div className="small" role="alert" style={errStyle}>{googleErr}</div>}
        <div className="dim small" style={{ margin: '16px 0' }}>{t('or')}</div>
        <EmailLogin />
        <div style={{ height: 22 }} />
      </>}
      <Button variant="ghost" className="dim" onClick={() => setGuest(true)}>{t('Continue without account')}</Button>
      {SUPABASE_ON && <div className="dim small" style={{ marginTop: 14, lineHeight: 1.5 }}>
        {t('By signing in, you agree with how we handle your data.')} <Link to="/privacy">{t('Privacy and your data')}</Link>
      </div>}
      {SUPABASE_ON && <div className="dim small" style={{ marginTop: 26, lineHeight: 1.5 }}>{t('No passwords — we use Google or a code sent to your e-mail.')}<br />{t('Each profile keeps its own plan, workouts & body weight.')}</div>}
      {legal}
    </div>
  )
}
