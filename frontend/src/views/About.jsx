import { Link } from 'react-router-dom'
import { t } from '../lib/i18n.js'
import { REPO, CONTACT } from '../lib/demo.js'
import DocPage, { ContactLink, DocSection as Section } from '../components/DocPage.jsx'


export default function About() {
  return (
    <DocPage title={t('About and license')}>
      <p>{t('RysGym is a free app to plan your routines, log your workouts and follow your progress over time. It works on the web, as an installable app and as an Android app.')}</p>

      <Section title={t('License')}>
        <p>{t('RysGym is free software under the GNU AGPL-3.0 license: you can use, study, change and share it. If you use this software over a network, you have the right to receive the source code of the version in use.')}</p>
      </Section>

      <Section title={t('Source code')}>
        {REPO
          ? <p>{t('The source code of this version is available at:')} <a href={REPO} target="_blank" rel="noopener noreferrer">{REPO}</a></p>
          : <p>{t('Ask the person or organization responsible for this installation for the source code.')}</p>}
        {!REPO && CONTACT && <p>{t('Contact e-mail:')} <ContactLink /></p>}
      </Section>

      <Section title={t('Credits')}>
        <p>{t('RysGym is derived from openGym, Copyright (C) 2026 Duarte Santos, under the GNU AGPL-3.0 license.')}</p>
      </Section>

      <Section title={t('No warranty')}>
        <p>{t('This software comes with no warranty, to the extent permitted by law.')}</p>
      </Section>

      <p><Link to="/privacy">{t('Privacy and your data')}</Link></p>
    </DocPage>
  )
}
