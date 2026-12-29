import { XMLParser } from 'fast-xml-parser';
import { z } from 'zod';
import { IndexerFailure } from '@ValenceRequests/indexers/IndexerFailure';
import { toMessage } from '@ValenceI18n/toMessage';

const LISTED = new Set(['category', 'subcat', 'item', 'attr']);

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@',
  removeNSPrefix: true,
  parseTagValue: false,
  parseAttributeValue: false,
  isArray: (name) => LISTED.has(name),
});

const RefusalSchema = z.object({
  error: z.union([
    z.object({ '@code': z.string().optional(), '@description': z.string().optional() }),
    z.literal('').transform(() => ({ '@code': undefined, '@description': undefined })),
  ]),
});

/**
 * Reads what a Torznab or Newznab indexer answered, turning an `<error>` it answered with into a
 * failure that says what it said.
 *
 * @param xml - What the indexer answered.
 * @returns The document, as the parser read it.
 * @throws IndexerFailure where it answered an error, or something that was not XML at all.
 */
const readIndexerXml = (xml: string): object => {
  const trimmed = xml.trim();

  if (!trimmed.startsWith('<')) {
    throw new IndexerFailure(
      toMessage('requests.indexers.readIndexerXml.theIndexerAnsweredSomethingThatWas'),
    );
  }

  const document = z.looseObject({}).parse(parser.parse(trimmed));
  const refusal = RefusalSchema.safeParse(document);

  if (refusal.success) {
    const { '@code': code, '@description': description } = refusal.data.error;

    throw new IndexerFailure(
      code === '100' || code === '101' || code === '102'
        ? toMessage('common.theIndexerRefusedTheAPIKey')
        : description !== undefined
          ? toMessage('requests.indexers.indexerSaid', { said: description })
          : code !== undefined
            ? toMessage('requests.indexers.indexerAnsweredError', { code })
            : toMessage('requests.indexers.indexerAnsweredAnError'),
    );
  }

  return document;
};

export { readIndexerXml };
