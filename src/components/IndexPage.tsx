// src/components/IndexPage.tsx
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge, Button, makeStyles, mergeClasses, shorthands, tokens } from '@fluentui/react-components';
import { useTasks } from '../context/TaskContext';
import type { BudeStage } from '../context/TaskContext';
import { CLOSED_CONSULTATION_CASE_ID } from '../utils/cases';
import { asset } from '../utils/asset';
import TaskHint from './tasks/TaskHint';

const useStyles = makeStyles({
  page: {
    height: '100vh', overflowY: 'auto', boxSizing: 'border-box', backgroundColor: '#fff',
    color: '#323130', fontFamily: '"Segoe UI", Arial, sans-serif', fontSize: '16px', lineHeight: '1.6',
    borderTop: '8px solid #009d45',
    '& a': { color: '#0078d4', textDecoration: 'underline', textDecorationThickness: '1px', textUnderlineOffset: '3px' },
    '& a:hover': { color: '#0078d4', textDecoration: 'none' },
    '& a:active': { color: '#0078d4' },
    '& a:focus-visible': { outline: '3px solid #0078d4', outlineOffset: '4px' },
  },
  container: { maxWidth: '1000px', margin: '0 auto', padding: '40px 32px 28px', '@media (max-width: 600px)': { padding: '28px 24px' } },
  logo: { height: '80px', maxWidth: '100%', marginBottom: '36px' },
  title: { fontSize: '40px', lineHeight: '1.15', fontWeight: 600, margin: '0 0 20px', maxWidth: '700px', '@media (max-width: 600px)': { fontSize: '32px' } },
  intro: { fontSize: '19px', lineHeight: '1.6', color: '#605e5c', maxWidth: '690px', margin: '0 0 22px' },
  stage: { marginBottom: '16px' },
  sectionTitle: { fontSize: '24px', lineHeight: '1.3', fontWeight: 600, margin: '0 0 8px' },
  iteration: {
    display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 250px', gap: '40px',
    padding: '28px 0 32px', borderTop: '1px solid #d2d0ce',
    '@media (max-width: 700px)': { gridTemplateColumns: '1fr', gap: '16px' },
  },
  iterationHeading: { display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '12px' },
  iterationTitle: { margin: 0, fontSize: '22px', fontWeight: 600, lineHeight: '1.3' },
  status: { borderRadius: '2px', ...shorthands.borderStyle('none'), padding: '3px 8px', height: 'auto', fontSize: '14px', fontWeight: 500, lineHeight: '20px' },
  inProgress: { backgroundColor: '#cfe4f8', color: '#0c2d4a' },
  tested: { backgroundColor: tokens.colorPaletteGreenBackground2, color: tokens.colorPaletteGreenForeground2 },
  description: { margin: '0 0 18px', maxWidth: '590px' },
  prototypeLink: { fontWeight: 'inherit' },
  shortcuts: {
    '& .fui-Accordion': { marginBottom: 0 },
    '& .fui-AccordionHeader button': {
      fontSize: '16px', lineHeight: '1.6', minHeight: '32px', fontWeight: 600, alignItems: 'center',
      textDecorationLine: 'underline', textDecorationThickness: '1px', textUnderlineOffset: '3px',
    },
    '& .fui-AccordionHeader button:hover': { textDecorationLine: 'none' },
    '& .fui-AccordionHeader__expandIcon': { marginTop: 0 },
    '& .fui-AccordionPanel > div': { fontSize: '16px', lineHeight: '1.6' },
  },
  explorations: { margin: '8px 0 0', fontWeight: 600 },
  jumpHeading: { margin: '20px 0 4px', fontSize: '16px', fontWeight: 600 },
  jumpIntro: { margin: '0 0 4px', color: '#605e5c', maxWidth: '590px' },
  jumpList: { margin: 0, paddingLeft: '20px' },
  resources: { display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '12px', paddingTop: '4px', fontSize: '15px' },
  resourceTitle: { margin: 0, fontSize: '16px', fontWeight: 600, color: '#323130' },
  pending: { color: '#605e5c' },
  caseGuidance: { margin: '16px 0 0', paddingLeft: '20px', maxWidth: '590px' },
  resetActions: { display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '36px' },
  resetButton: {
    ':hover': { backgroundColor: tokens.colorBrandBackgroundSelected },
    ':active': { backgroundColor: tokens.colorBrandBackgroundPressed },
  },
  success: { color: '#107c10', fontSize: '14px' },
  guide: { borderTop: '1px solid #d2d0ce', padding: '28px 0 32px' },
  guideLink: { display: 'inline-block', margin: '8px 0 12px', fontWeight: 600 },
  guideDescription: { margin: 0, maxWidth: '650px', color: '#605e5c' },
  footer: { borderTop: '1px solid #d2d0ce', paddingTop: '24px', display: 'flex', flexWrap: 'wrap', gap: '12px 28px', fontSize: '14px' },
});

const playbackUrls: Record<number, string> = {
  1: 'https://defra.sharepoint.com/:p:/r/teams/Team4307/Change%20Delivery%20%20Implementation/MMO%20CHANGE%20PROGRAMME/MPLP%20(Marine%20Planning%20%26%20Licensing%20Programme)/7%20Low%20Complexity%20Marine%20Licences/User%20research/Marine%20Applications%20System%20(internal%20facing%20research)/MAS%20Round%202%20testing.pptx?d=w9ec5d7d94e004be29adca68b6fd8cdc1&csf=1&web=1&e=nfOZqp',
  2: 'https://defra.sharepoint.com/:p:/r/teams/Team4307/Change%20Delivery%20%20Implementation/MMO%20CHANGE%20PROGRAMME/MPLP%20(Marine%20Planning%20%26%20Licensing%20Programme)/7%20Low%20Complexity%20Marine%20Licences/User%20research/Marine%20Applications%20System%20(internal%20facing%20research)/MAS%20round%203/MAS%20Round%203-%20Usability_testing_playback_deck.pptx?d=w7004debe41d34501b11a61474b0e08af&csf=1&web=1&e=oWUJPf',
};

// The live app is the iteration in progress; earlier ones are frozen snapshots
// served under /iteration-N/ (see docs/iteration-snapshots.md).
const CURRENT_ITERATION = 3;

// Consultation sits across both stages: Iteration 3 picks the case up there.
const stages = [
  { id: 'decision', title: 'Make and issue a decision stage', iterations: [3] },
  { id: 'receive-assess', title: 'Receive and assess stage', iterations: [2, 1] },
];

const descriptions: Record<number, string> = {
  3: 'Takes cases through consultation to making and issuing a decision. Every case shares one design and keeps its own answers.',
  2: 'Develops the assessment journey and includes marine plan policy assessments, consultation preparation, public register decisions, public notice evidence review, and starting and extending a consultation.',
  1: 'The first application review journey, with the Case list, applicant review tabs, Site check and Water Framework Directive tasks.',
};

// Iterations whose design overview page exists in public/docs.
const designOverviews = [1, 2, 3];

// Prototype shortcuts on Iteration 3: each puts Bude at the start of a stage,
// with everything before it done, and opens the case.
const budeUrl = `/receive-assess/cases/${encodeURIComponent(CLOSED_CONSULTATION_CASE_ID)}`;
const jumpStages: [BudeStage, string][] = [
  ['summarise', 'Summarise consultation ready to start'],
  ['awaiting-response', "Waiting for the applicant's response to the summary"],
  ['responded', 'Applicant has responded, Record decision ready to start'],
];

export default function IndexPage() {
  const styles = useStyles();
  const { resetAll, jumpBudeToStage } = useTasks();
  const [justReset, setJustReset] = useState('');
  const handleReset = () => {
    if (window.confirm('Reset all prototype data and start afresh? This clears the Site check answers and task statuses.')) {
      resetAll();
      setJustReset('Prototype data cleared');
      setTimeout(() => setJustReset(''), 3000);
    }
  };
  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <header>
          <img className={styles.logo} src={asset('images/Marine_Management_Organisation_logo.svg')} alt="Marine Management Organisation" />
          <h1 className={styles.title}>Marine Applications System (MAS) prototype</h1>
          <p className={styles.intro}>MAS will replace the legacy MCMS system, providing a new caseworker service built in Microsoft Dynamics 365.</p>
        </header>
        <main>
          <div className={styles.resetActions}>
            <Button className={styles.resetButton} appearance="primary" size="large" onClick={handleReset}>Clear saved data</Button>
            <span className={styles.success} role="status">{justReset}</span>
          </div>
          {stages.map(stage => (
            <section key={stage.id} className={styles.stage} aria-labelledby={`${stage.id}-heading`}>
              <h2 id={`${stage.id}-heading`} className={styles.sectionTitle}>{stage.title}</h2>
              {stage.iterations.map(iteration => {
                const current = iteration === CURRENT_ITERATION;
                return (
                  <article key={iteration} className={styles.iteration} aria-labelledby={`iteration-${iteration}`}>
                    <div>
                      <div className={styles.iterationHeading}>
                        <h3 id={`iteration-${iteration}`} className={styles.iterationTitle}>
                          {current ? (
                            <Link className={styles.prototypeLink} to="/receive-assess">Iteration {iteration}</Link>
                          ) : (
                            <a className={styles.prototypeLink} href={`/iteration-${iteration}/receive-assess`}>Iteration {iteration}</a>
                          )}
                        </h3>
                        <Badge className={mergeClasses(styles.status, current ? styles.inProgress : styles.tested)}>
                          {current ? 'In progress' : 'As usability-tested'}
                        </Badge>
                      </div>
                      <p className={styles.description}>{descriptions[iteration]}</p>
                      {iteration === 1 && (
                        <ul className={styles.caseGuidance}>
                          <li>MLA/2026/1002 is the active case. After completing the tasks, clear the saved data to start again.</li>
                        </ul>
                      )}
                      {iteration === 2 && (
                        <div className={styles.shortcuts}>
                          <TaskHint title="Shortcuts">
                            <a href="/iteration-2/examples/start-consultation">The Start consultation task</a>
                            <p>Loads an example with all assessment tasks and marine plan policies Done, and Start consultation To do.</p>
                          </TaskHint>
                        </div>
                      )}
                      {iteration === 2 && (
                        <p className={styles.explorations}><a href="/iteration-2/mockups/index.html">Design explorations</a></p>
                      )}
                      {iteration === 3 && <>
                        <p className={styles.explorations}><a href={asset('mockups/index.html')}>Design explorations</a></p>
                        <h4 className={styles.jumpHeading}>Jump to a stage</h4>
                        <p className={styles.jumpIntro}>Sets up the Bude outfall pipe repair case (MLA/2026/10016) and opens its tasks.</p>
                        <ul className={styles.jumpList}>
                          {jumpStages.map(([stage, label]) => (
                            <li key={stage}>
                              <Link to={budeUrl} onClick={() => jumpBudeToStage(stage)}>{label}</Link>
                            </li>
                          ))}
                        </ul>
                      </>}
                    </div>
                    <div className={styles.resources}>
                      <p className={styles.resourceTitle}>Design and research</p>
                      {designOverviews.includes(iteration) ? (
                        <a href={asset(`docs/iteration-${iteration}-design-overview.html`)}>Iteration {iteration} – design overview</a>
                      ) : <span className={styles.pending}>Design overview to be added</span>}
                      {playbackUrls[iteration] ? (
                        <a href={playbackUrls[iteration]} target="_blank" rel="noopener noreferrer">UR playback (opens in a new tab)</a>
                      ) : <span className={styles.pending}>UR playback link to be added</span>}
                    </div>
                  </article>
                );
              })}
            </section>
          ))}
          <section className={styles.guide} aria-labelledby="guide-heading">
            <h2 id="guide-heading" className={styles.sectionTitle}>For designers and developers</h2>
            <a className={styles.guideLink} href="https://github.com/defra-design/mmo-mas/blob/main/docs/design-and-development-guide.md" target="_blank" rel="noopener noreferrer">Design and development guide (opens in a new tab)</a>
            <p className={styles.guideDescription}>How the prototype fits together, where screens and data live, and how to make changes.</p>
          </section>
        </main>
        <footer className={styles.footer}>
          <Link to="/proof-of-concept">Earlier proof of concept</Link>
        </footer>
      </div>
    </div>
  );
}
