import { Avatar } from '@ValenceLabs/core/components/Avatar/Avatar';
import { AvatarBorder } from '@ValenceLabs/core/components/AvatarBorder/AvatarBorder';
import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Section } from '@ValenceLabsSite/lab/Section';

const KINDS = ['ring', 'gradient', 'glow', 'dashed', 'double'] as const;

const AvatarBorderPage = () => (
  <Section
    title="AvatarBorder"
    note="A border somebody chose for their picture: a ring, a ring turning between two colours, a glow, a dashed line or two rings. It wraps any round picture, and its weight follows --bw so a large picture can wear a heavier one."
  >
    <Demo title="Every kind" wide>
      <div className="flex flex-wrap items-center gap-6">
        {KINDS.map((kind) => (
          <figure key={kind} className="m-0 flex flex-col items-center gap-2">
            <AvatarBorder kind={kind} colour="#e86a85" to="#8b5ce8" className="size-16">
              <Avatar
                name="Marques"
                src="/art/interstellar-poster-w640.webp"
                size="lg"
                className="size-full"
              />
            </AvatarBorder>
            <figcaption className="text-xs text-muted capitalize">{kind}</figcaption>
          </figure>
        ))}
      </div>
    </Demo>

    <Demo title="Heavier, on a large picture">
      <AvatarBorder kind="gradient" colour="#3ac2e8" to="#8b5ce8" className="size-28 [--bw:5px]">
        <Avatar name="Dana" size="xl" className="size-full" />
      </AvatarBorder>
    </Demo>
  </Section>
);
AvatarBorderPage.displayName = 'AvatarBorderPage';

export { AvatarBorderPage };
