import { RevealItem } from "@ValenceUI/RevealItem";
import { UiBuiltOn } from "@ValenceLanding/components/UiLibraryPage/components/UiBuiltOn/UiBuiltOn";
import { UiPropsTable } from "@ValenceLanding/components/UiLibraryPage/components/UiPropsTable/UiPropsTable";
import { splitInlineCode } from "@ValenceLanding/components/UiLibraryPage/splitInlineCode";
import type { UiComponentViewProps } from "@ValenceLanding/components/UiLibraryPage/components/UiComponentView/UiComponentView.types";

const HEADING = "text-2xl font-semibold tracking-[-0.02em] text-text";

/**
 * One component in the UI library: its name and what it is for, each of its examples drawn live on a
 * borderless panel under its title, the props it takes, and the libraries it is built on. The theme toggle in the bar switches the examples between
 * light and dark with the rest of the site.
 *
 * @param doc - What the component documents about itself.
 * @param group - The group it is listed under.
 * @param examples - Its examples.
 */
const UiComponentView = ({ doc, group, examples }: UiComponentViewProps) => (
  <article aria-labelledby="ui-component-name" className="flex flex-col gap-12">
    <header className="flex flex-col gap-4">
      <div className="flex max-w-2xl flex-col gap-2">
        <span className="text-sm text-text-muted">{group}</span>
        <h1
          id="ui-component-name"
          className="text-3xl font-semibold leading-[1.05] tracking-[-0.03em] text-text sm:text-4xl"
        >
          {doc.name}
        </h1>
        {doc.summary === "" ? null : (
          <p className="text-[0.9375rem] leading-relaxed text-text-muted">
            {splitInlineCode(doc.summary).map((part, at) =>
              part.isCode ? (
                <code key={at} className="font-mono text-[0.9em] text-text">
                  {part.text}
                </code>
              ) : (
                <span key={at}>{part.text}</span>
              ),
            )}
          </p>
        )}
        <UiBuiltOn doc={doc} />
      </div>
    </header>

    <section aria-label="Examples" className="flex flex-col gap-6">
      <h2 className={HEADING}>Examples</h2>

      <ul className="flex flex-col gap-6">
        {examples.map((example, index) => (
          <RevealItem key={example.title} index={index}>
            <figure className="flex flex-col gap-3">
              <figcaption className="text-sm font-medium text-text">{example.title}</figcaption>
              <div className="overflow-x-auto rounded-xl bg-surface-raised p-6 sm:p-8">
                {example.render()}
              </div>
            </figure>
          </RevealItem>
        ))}
      </ul>
    </section>

    <section aria-label="Props" className="flex flex-col gap-6">
      <h2 className={HEADING}>Props</h2>
      <UiPropsTable doc={doc} />
    </section>
  </article>
);

UiComponentView.displayName = "UiComponentView";

export { UiComponentView };
