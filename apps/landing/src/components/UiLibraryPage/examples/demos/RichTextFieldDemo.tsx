import { useState } from 'react';
import { RichTextField } from '@ValenceUI/RichTextField';

/**
 * A working message field: its formatting shown as it is written, and under it the message as it
 * is sent, in the marks every Valence app reads.
 */
const RichTextFieldDemo = () => {
  const [message, setMessage] = useState(
    'The server restarts at **midnight** for an update.\n- Playback stops for *a few minutes*\n- Downloads carry on',
  );

  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <RichTextField
        label="Announcement"
        value={message}
        onValueChange={setMessage}
        limit={500}
        description="Shown to everybody using the server."
      />
      <pre className="text-text-muted font-mono text-xs whitespace-pre-wrap" aria-label="Sent as">
        {message}
      </pre>
    </div>
  );
};

RichTextFieldDemo.displayName = 'RichTextFieldDemo';

export { RichTextFieldDemo };
