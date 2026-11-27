import { useSyncExternalStore } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from '../store/useStore.js'
import { t } from '../lib/i18n.js'
import { REPO, APK } from '../lib/demo.js'
import Icon from '../components/Icon.jsx'
import Logo from '../components/Logo.jsx'
import { Button } from '../components/ui.jsx'

const shot = name => `${import.meta.env.BASE_URL}shots/${name}.webp`

// CSS-only phone frame around a real screenshot (390x844 @ 2x, served as 780 px wide WebP).
const Phone = ({ name, alt, eager }) => (
  <div className="ld-phone">
    <img src={shot(name)} alt={alt} width="390" height="844" loading={eager ? undefined : 'lazy'} decoding="async" />
  </div>
)

// beforeinstallprompt can fire before React mounts, so it is captured at module scope.
let installEvent = null
const listeners = new Set()
const setInstallEvent = e => { installEvent = e; listeners.forEach(l => l()) }
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); setInstallEvent(e) })
  window.addEventListener('appinstalled', () => setInstallEvent(null))
}
const subscribe = l => { listeners.add(l); return () => listeners.delete(l) }
const useInstallEvent = () => useSyncExternalStore(subscribe, () => installEvent, () => null)

const isStandalone = () =>
  window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true

async function promptInstall(e) {
  e.prompt()
  const { outcome } = await e.userChoice
  if (outcome === 'accepted') setInstallEvent(null)
}

export default function Landing({ onEnter }) {
  const setGuest = useStore(s => s.setGuest)
  const install = useInstallEvent()
  const standalone = isStandalone()

  const features = [
    { shot: 'workout', title: 'Log sets and loads as you train', text: 'Weights and reps come pre-filled from your last session. Tick off each set and the rest timer starts.', alt: 'Workout screen with sets, weights and reps filled in' },
    { shot: 'stats', title: 'Your progress, in numbers', text: 'Charts, an activity map, muscle balance and personal records.', alt: 'Statistics screen with activity map and muscle balance' },
    { shot: 'plan', title: 'A weekly plan that fits your week', text: 'One routine per day. Build your own or start from a ready-made plan.', alt: 'Plan screen with the weekly schedule and routines' },
  ]
  const highlights = [
    { icon: 'chartLine', title: 'Load progression', text: 'Linear, Greyskull LP or double progression suggests your next weight.' },
    { icon: 'shield', title: 'Your data, your control', text: 'Export a full backup, or delete your account and data from the app.' },
    { icon: 'bolt', title: 'Works offline', text: 'Everything is saved on your device first, so a workout never waits for a connection.' },
    { icon: 'reset', title: 'Sync across devices', text: 'Sign in and your plan and workouts follow you everywhere.' },
  ]

  return (
    <div className="ld">
      <main>
        <section className="ld-hero ld-wrap">
          <div className="ld-hero-copy">
            <Logo size={64} />
            <h1 className="ld-wm">Rys<span className="wm-gym">Gym</span></h1>
            <p className="ld-sign">{t('Train. Log. Evolve.')}</p>
            <p className="ld-lead">{t('Log every set, follow every load and see your progress.')}</p>
            <div className="ld-cta">
              <Button variant="primary" onClick={onEnter}>{t('Sign in')}</Button>
              <Button className="ld-ghost" onClick={() => setGuest(true)}>{t('Get started')}</Button>
            </div>
          </div>
          <Phone name="home" alt={t('RysGym home screen with the week, the routine of the day and body weight')} eager />
        </section>

        <section className="ld-wrap" aria-labelledby="ld-feat">
          <h2 id="ld-feat" className="ld-h2">{t('What RysGym does')}</h2>
          {features.map(f => (
            <article key={f.shot} className="ld-feat">
              <div className="ld-feat-copy">
                <h3>{t(f.title)}</h3>
                <p>{t(f.text)}</p>
              </div>
              <Phone name={f.shot} alt={t(f.alt)} />
            </article>
          ))}
        </section>

        {!standalone && (
          <section className="ld-wrap" aria-labelledby="ld-install">
            <h2 id="ld-install" className="ld-h2">{t('Install on your phone')}</h2>
            <ul className="ld-grid ld-install">
              <li className="ld-card">
                <span className="ld-ico"><Icon name="house" size={24} /></span>
                <h3>{t('Install as an app (PWA)')}</h3>
                <p>{t('Works on Android and iPhone, with your account and sync.')}</p>
                {install && <Button variant="primary" icon="download" onClick={() => promptInstall(install)}>{t('Install app')}</Button>}
                <p className="ld-hint">{t('If your browser does not offer the button:')}</p>
                <ul className="ld-steps">
                  <li>{t('Android (Chrome): menu ⋮ → "Install app" or "Add to Home screen".')}</li>
                  <li>{t('iPhone (Safari): Share → "Add to Home Screen".')}</li>
                </ul>
              </li>
              {APK && (
                <li className="ld-card">
                  <span className="ld-ico"><Icon name="download" size={24} /></span>
                  <h3>{t('Download the Android APK')}</h3>
                  <p>{t('Works without an account and without internet. Your data stays on the device only and does not sync with your site account. Includes a rest timer in the notification bar and a workout-day reminder.')}</p>
                  <a className="btn primary" href={APK} rel="noopener noreferrer">
                    <Icon name="download" size={19} />{t('Download APK')}
                  </a>
                  <p className="ld-hint">{t('Installing outside the Play Store: Android will ask you to allow installing this file.')}</p>
                </li>
              )}
            </ul>
          </section>
        )}

        <section className="ld-wrap" aria-labelledby="ld-why">
          <h2 id="ld-why" className="ld-h2">{t('Built around your training')}</h2>
          <ul className="ld-grid">
            {highlights.map(h => (
              <li key={h.icon} className="ld-card">
                <span className="ld-ico"><Icon name={h.icon} size={24} /></span>
                <h3>{t(h.title)}</h3>
                <p>{t(h.text)}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="ld-wrap">
          <div className="ld-privacy">
            <span className="ld-ico"><Icon name="lock" size={26} /></span>
            <div>
              <strong>{t('Your training, your data.')}</strong>
              <span>{t('No ads and no tracking.')}</span>
            </div>
          </div>
        </section>
      </main>

      <footer className="ld-wrap ld-foot">
        <span>RysGym · {t('Free software (AGPL-3.0)')}</span>
        {REPO && <a href={REPO} target="_blank" rel="noopener noreferrer">{t('Source code')}</a>}
        <Link to="/about">{t('About and license')}</Link>
        <Link to="/privacy">{t('Privacy and your data')}</Link>
      </footer>
    </div>
  )
}
