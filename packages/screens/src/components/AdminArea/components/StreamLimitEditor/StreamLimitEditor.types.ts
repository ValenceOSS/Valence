import type { StreamLimit } from '@ValenceContracts/schemas/StreamLimit';

type StreamLimitEditorProps = {
  own: StreamLimit | undefined;
  onSave: (limit: StreamLimit) => Promise<boolean>;
};

export type { StreamLimitEditorProps };
