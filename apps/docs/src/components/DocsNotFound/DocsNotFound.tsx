import { useNavigate } from "@tanstack/react-router";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { DocsHero } from "@ValenceDocs/components/DocsHero/DocsHero";

/**
 * What an address that is not a page shows: the opening card saying where it landed, and the way
 * back to the start.
 */
const DocsNotFound = () => {
  const navigate = useNavigate();

  return (
    <DocsHero
      eyebrow="Not found"
      title="That page is not here"
      description="It may have moved, or the address may be mistyped. Search for it above, or start from the beginning."
      actions={
        <Button
          variant="primary"
          onClick={() => {
            void navigate({ to: "/" });
          }}
        >
          Back to the documentation home
        </Button>
      }
    />
  );
};

DocsNotFound.displayName = "DocsNotFound";

export { DocsNotFound };
