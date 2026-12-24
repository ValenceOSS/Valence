import { StyledName } from '@ValenceLabs/core/components/StyledName/StyledName';
import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Section } from '@ValenceLabsSite/lab/Section';

const StyledNamePage = () => (
  <Section
    title="StyledName"
    note="A name written the way somebody chose: a typeface, one colour or a gradient through its letters, and a glow, a shadow or an outline. Anything not chosen is left to whatever the name sits in."
  >
    <Demo title="Styles" wide>
      <div className="flex flex-col items-start gap-3 text-2xl">
        <StyledName>Plain</StyledName>
        <StyledName family="'Manrope', sans-serif" weight={800} colour="#3ac2e8">
          One colour
        </StyledName>
        <StyledName family="'Pacifico', cursive" colour="#ff7a59" to="#e83a90">
          Gradient
        </StyledName>
        <StyledName colour="#f2c94c" effect="glow">
          Glow
        </StyledName>
        <StyledName colour="#ffffff" effect="shadow">
          Shadow
        </StyledName>
        <StyledName colour="#9ccc3a" to="#2ec4b6" effect="outline">
          Outline
        </StyledName>
      </div>
    </Demo>
  </Section>
);
StyledNamePage.displayName = 'StyledNamePage';

export { StyledNamePage };
