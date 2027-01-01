import { motion } from "motion/react";
import { groupVariants } from "@ValenceLabs/core/animations/groupVariants";
import { ChangelogSummary } from "@ValenceLanding/components/ChangelogPage/components/ChangelogSummary/ChangelogSummary";
import { LandingPageHero } from "@ValenceLanding/components/LandingPageHero/LandingPageHero";
import { PageBody } from "@ValenceLanding/components/PageBody/PageBody";
import { CHANGELOG } from "@ValenceLanding/content/changelog/CHANGELOG";

/**
 * Every release Valence has shipped, newest first, each written up by hand and leading to a page of
 * its own, in borderless rows across the full width beneath the page's opening card and above the way to get started.
 */
const ChangelogPage = () => (
  <>
    <LandingPageHero
      eyebrow="Changelog"
      lead="What is"
      accent="new"
      trail="in Valence"
      description="New things in Valence, and what got better, written up as they ship."
    />

    <PageBody>
      <motion.ul
        initial="hidden"
        animate="shown"
        variants={groupVariants}
        className="mx-auto flex max-w-5xl flex-col"
      >
        {CHANGELOG.map((entry, index) => (
          <ChangelogSummary key={entry.slug} entry={entry} index={index} />
        ))}
      </motion.ul>
    </PageBody>
  </>
);

ChangelogPage.displayName = "ChangelogPage";

export { ChangelogPage };
