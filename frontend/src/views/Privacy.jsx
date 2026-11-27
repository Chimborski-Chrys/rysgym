import { t, dateLocale } from '../lib/i18n.js'
import { OWNER, CONTACT } from '../lib/demo.js'
import DocPage, { ContactLink, DocSection as Section } from '../components/DocPage.jsx'

// Update this date whenever the text changes.
const UPDATED = new Date(2026, 10, 27)

const List = ({ items }) => <ul className="doc-list">{items.map(i => <li key={i}>{t(i)}</li>)}</ul>

export default function Privacy() {
  return (
    <DocPage title={t('Privacy and your data')}>
      <p className="doc-meta">{t('Last updated: {0}', UPDATED.toLocaleDateString(dateLocale(), { day: 'numeric', month: 'long', year: 'numeric' }))}</p>
      <p>{t('This page explains what RysGym stores about you, why, who can see it and how you control it. It covers privacy and your rights under the Brazilian data protection law (LGPD).')}</p>

      <Section title={t('Who is responsible')}>
        <p>{OWNER
          ? t('The person or organization responsible for your data is {0}.', OWNER)
          : t('The person or organization responsible for your data is the one that maintains this installation of RysGym.')}</p>
        {CONTACT && <p>{t('Contact e-mail for requests about your data:')} <ContactLink /></p>}
      </Section>

      <Section title={t('What is stored with an account')}>
        <List items={[
          'Your display name.',
          'Your plan, routines, workouts, weights and repetitions.',
          'Your body weight and goal, only if you record them.',
          'Your preferences (unit, theme, language and similar).',
        ]} />
        <p>{t('Your e-mail address stays only in the authentication area (Supabase Auth), separate from your workouts. No table of the app stores your e-mail. If you sign in with Google, the app receives the name and e-mail of your Google account. There are no passwords.')}</p>
      </Section>

      <Section title={t('Without an account and on Android')}>
        <p>{t('In guest mode and in the Android app, everything stays only on your device. Your training data is not sent to any server.')}</p>
      </Section>

      <Section title={t('Where your data is processed')}>
        <p>{t('To run the service, these providers take part:')}</p>
        <List items={[
          'Supabase: database and authentication, where the data of your account is stored.',
          'Google: only if you choose to sign in with Google.',
          'The e-mail service that sends the sign-in code, if you sign in with e-mail.',
          'The hosting service that serves this website.',
          'jsDelivr, a public CDN that may serve the exercise images. Like any web server, it receives your IP address.',
        ]} />
      </Section>

      <Section title={t('What your data is used for')}>
        <p>{t('Your data is used only to make the app work and to sync it between your devices. There are no ads, no tracking or analytics, and your data is not sold or shared for marketing.')}</p>
      </Section>

      <Section title={t('Legal basis')}>
        <p>{t('Your data is processed to provide the service you asked for.')}</p>
      </Section>

      <Section title={t('Storage on your device')}>
        <p>{t('RysGym uses the local storage of your browser to keep your session and your data available offline. It does not use advertising or tracking cookies.')}</p>
      </Section>

      <Section title={t('Who else can see your data')}>
        <p>{t('The administrators of this installation can see your name, routines and workouts. They cannot see your e-mail or your body weight. They can block accounts.')}</p>
      </Section>

      <Section title={t('How long your data is kept')}>
        <p>{t('Your data is kept while your account exists. “Delete my account and data” in Settings deletes your account and your data.')}</p>
        <p>{t('Exception: if your account was blocked, you can delete your workouts, but your login (with your e-mail, in the authentication area) and your name remain. This prevents a new sign-up with the same e-mail.')}</p>
      </Section>

      <Section title={t('Your rights (LGPD, art. 18)')}>
        <p>{t('You can ask to confirm and access your data, correct it, take it with you or delete it, among the other rights of LGPD art. 18. In the app:')}</p>
        <List items={[
          'See and correct: edit your name in Settings.',
          'Portability: export a full backup in JSON in Settings.',
          'Deletion: use “Delete my account and data” in Settings.',
          'Sign out of all devices: use “Sign out everywhere” in Settings.',
        ]} />
        <p>{t('For any other request, contact the party responsible for this installation.')}</p>
        <p>{t('You can also file a complaint with the ANPD, the Brazilian data protection authority.')}</p>
      </Section>

      <Section title={t('Changes to this page')}>
        <p>{t('This page may be updated. The date at the top shows the latest version.')}</p>
      </Section>
    </DocPage>
  )
}
