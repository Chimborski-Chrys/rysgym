import { useNavigate, useLocation } from 'react-router-dom'
import { t } from '../lib/i18n.js'
import { CONTACT } from '../lib/demo.js'
import { Button } from './ui.jsx'

// Reading page shared by Privacy and About. They open without sign-in, so "Back" goes to the
// previous screen, or to the root when the page was opened straight from a link.
export default function DocPage({ title, children }) {
  const nav = useNavigate()
  const { key } = useLocation()
  const back = () => key !== 'default' ? nav(-1) : nav('/', { replace: true })
  return (
    <main className="doc">
      <Button variant="ghost" size="sm" className="dim" icon="chevronLeft" onClick={back}>{t('Back')}</Button>
      <h1>{title}</h1>
      {children}
    </main>
  )
}

// Contact e-mail as a mailto: link; CONTACT is already validated in lib/demo.js.
export const ContactLink = () => <a href={`mailto:${CONTACT}`}>{CONTACT}</a>

// One titled block of a reading page.
export const DocSection = ({ title, children }) => <section><h2>{title}</h2>{children}</section>
