'use client';

import { Link } from '@ValenceUI/Link';
import { MetricsHero } from '@ValenceMetrics/components/MetricsHero/MetricsHero';
import { SOURCE_URL } from '@ValenceMetrics/constants/SOURCE_URL';
import { TELEMETRY_DOCS_URL } from '@ValenceMetrics/constants/TELEMETRY_DOCS_URL';

const SENT = [
  'A random id the server made for itself, which says nothing about who runs it',
  'The Valence version, how it was installed and which database it uses',
  'The operating system, its release and the processor architecture',
  'The processor’s model name and how many cores it has',
  'Roughly how much memory there is, as a range such as 16 to 32 GB',
  'The graphics hardware and which hardware video backends work on it',
  'Roughly how big each library is, as a range such as 100 to 999 films',
  'Which kinds of app have watched in the last 30 days, again only as a range',
];

const NEVER = [
  'The address the report came from. The site never writes it down',
  'The browser or program that sent it',
  'Any name, title, file, path, account, person or place',
  'Anything about what anybody watched, or when',
];

const PART = 'flex flex-col gap-3 border-t border-border/50 pt-8 first:border-t-0 first:pt-0';

const HEADING = 'text-2xl font-semibold leading-[1.1] tracking-[-0.03em] text-text';

const LIST = 'flex list-disc flex-col gap-1.5 pl-5 marker:text-text-muted';

/**
 * Says what the statistics are made from, what is never sent or kept, how small groups are hidden
 * and how to stop a server reporting, under the dithered blue card as one centred reading column
 * split by hairlines.
 */
const AboutPage = () => (
  <>
    <MetricsHero
      title="About this data"
      description={
        <p>
          Valence is built by people who cannot see how it is used. These figures are how they find
          out which systems to test on, which graphics hardware to support and when an old version
          can be left behind, without asking anybody to give up anything about themselves.
        </p>
      }
    />

    <div className="bg-[var(--home-back)] p-6 sm:p-8">
      <article className="mx-auto flex max-w-2xl flex-col gap-8 py-4 text-[0.9375rem] leading-relaxed text-text sm:py-8">
        <section className={PART}>
          <h2 className={HEADING}>What a server sends, once a day</h2>
          <ul className={LIST}>
            {SENT.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </section>

        <section className={PART}>
          <h2 className={HEADING}>What is never sent or kept</h2>
          <ul className={LIST}>
            {NEVER.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </section>

        <section className={PART}>
          <h2 className={HEADING}>What is shown</h2>
          <p>
            Only totals are ever shown, here or through the JSON the page is drawn from. Every
            answer is listed under its own name, so a graphics card or a version only one server has
            shows with a count of one. A report holds nothing that says who runs a server or where
            it is, so that count cannot be traced back to anybody. Until three servers have
            reported, nothing but the count is shown at all.
          </p>
          <p>
            A server counts as active while it has reported in the last 30 days. Its latest report
            replaces its last one, and a server that reports more than once an hour is turned away.
          </p>
        </section>

        <section className={PART}>
          <h2 className={HEADING}>Turning it off</h2>
          <p>
            Reporting is off unless a server’s owner turns it on, and they can change their mind at
            any time:
          </p>
          <ul className={LIST}>
            <li>
              In the admin area, under Settings, with the “Share anonymous usage statistics” switch.
            </li>
            <li>In the access step of the setup wizard, where it starts off.</li>
            <li>
              By starting the server with <code className="font-mono">VALENCE_TELEMETRY=off</code>{' '}
              or <code className="font-mono">DO_NOT_TRACK=1</code>, which keeps it off whatever the
              setting says.
            </li>
          </ul>
          <p>
            A server that stops reporting drops out of the figures after 30 days, and is forgotten
            altogether after a year.
          </p>
          <p className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
            <Link href={TELEMETRY_DOCS_URL}>Exactly what is sent, field by field</Link>
            <Link href={SOURCE_URL}>The code for this site</Link>
          </p>
        </section>
      </article>
    </div>
  </>
);

AboutPage.displayName = 'AboutPage';

export { AboutPage };
