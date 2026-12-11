import { useEffect, useState } from 'react';
import { Prompt } from '@ValenceTv/components/Prompt/Prompt';
import { putThePromptAway, whenPrompted } from '@ValenceTv/navigation/prompts';
import type { Prompt as Asked } from '@ValenceTv/navigation/prompts';

/**
 * Draws whatever question has been put on the screen, over everything else, for a choice longer
 * than a television's own alert holds; Back answers it with the choice that changes nothing.
 */
const PromptHost = () => {
  const [asked, setAsked] = useState<Asked | null>(null);

  useEffect(() => whenPrompted(setAsked), []);

  if (asked === null) {
    return null;
  }

  return <Prompt prompt={asked} onAnswered={putThePromptAway} />;
};

PromptHost.displayName = 'PromptHost';

export { PromptHost };
