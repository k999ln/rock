import type { Metadata } from 'next';
import Link from 'next/link';
import { NOAH_PUBLIC_ORIGIN } from '@/lib/noah-public-origin';
import shell from '@/components/noah-service-shell.module.css';
import styles from './page.module.css';

const title = 'Noah and Eve for Princeton';
const description = 'Organize a reading list with Noah, explore research tools, or draft a student club meeting agenda with Eve.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: `${NOAH_PUBLIC_ORIGIN}/princeton` },
};

export default function PrincetonPage() {
  return (
    <main lang="en" className={shell.shell}>
      <div className={styles.guide}>
        <header className={styles.intro}>
          <h1>{title}</h1>
          <p>An independent guide to using Noah and Eve for coursework, research and student groups.</p>
        </header>

        <div className={styles.tasks}>
          <section aria-labelledby="princeton-sources">
            <h2 id="princeton-sources">Organize your sources</h2>
            <p>Turn the links in your seminar notes into a single source list. In Noah, choose “Use sample” and then “Organize sources” to try it before adding your own notes.</p>
            <Link className={styles.action} href="/noah/tools/mr-citations?lang=en#noah-tool-input" prefetch={false}>Open citations in Noah</Link>
          </section>
          <section aria-labelledby="princeton-agenda">
            <h2 id="princeton-agenda">Plan a club meeting</h2>
            <p>Start with an editable request for a meeting agenda. Tell Eve how long you have and what your group needs to decide, then send it when you’re ready.</p>
            <Link className={styles.action} href="/noah/engineering?starter=club-agenda&lang=en#eve-compose" prefetch={false}>Draft an agenda with Eve</Link>
          </section>
        </div>

        <nav className={styles.resources} aria-label="More resources">
          <Link href="/noah?collectionTopic=research#noah-collection" prefetch={false}>Browse research tools in Noah</Link>
          <a href="https://library.princeton.edu/">Princeton University Library</a>
          <a href="https://odus.princeton.edu/undergraduate-student-organizations">Princeton’s undergraduate club directory</a>
        </nav>
      </div>
    </main>
  );
}
