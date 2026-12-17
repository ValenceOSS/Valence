import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Section } from '@ValenceLabsSite/lab/Section';
import { CodeBlock } from '@ValenceLabs/core/components/CodeBlock/CodeBlock';

const ROUTE = `import { streamText } from "ai"

export async function POST(request: Request) {
  const { messages } = await request.json()

  const result = streamText({
    model: "anthropic/claude-sonnet-4.5",
    system: "You are a helpful assistant. Answer in one sentence.",
    messages,
  })

  return result.toUIMessageStreamResponse()
}`;

const PLUGIN = `import { definePlugin } from "@valence/plugin-sdk"

export const plugin = definePlugin({
  id: "trakt-sync",
  name: "Trakt sync",
  onWatched: async ({ title, user }) => {
    await trakt.history.add(user.token, title.ids)
  },
})`;

const LOG = `21:04:11 scan: /media/films
21:04:12 found 14 new files
21:04:19 matched 12 of 14
21:04:19 unmatched: home-video-2019.mkv
21:04:19 unmatched: clip.mp4
21:04:31 done in 20s`;

const CodeBlockPage = () => (
  <Section
    title="CodeBlock"
    note="It shows a block of code, coloured by what each piece is, with its lines numbered and chosen lines marked with a band. The copy button shows when you point at the block or tab to it. Long lines scroll sideways unless it's told to wrap, and the block scrolls with the arrow keys once focused. It can fold down to its first few lines, as the code under every example on this site does. Plain text, such as a log, keeps the numbers and bands without colour."
  >
    <Demo title="Numbered, with lines marked" wide>
      <div style={{ width: '100%' }}>
        <CodeBlock code={ROUTE} marked={[[6, 10]]} label="A chat route" />
      </div>
    </Demo>
    <Demo title="A plugin, wrapping its lines" wide>
      <div style={{ width: '100%' }}>
        <CodeBlock code={PLUGIN} wrap marked={[5]} label="A Valence plugin" />
      </div>
    </Demo>
    <Demo title="A log, as plain text" wide>
      <div style={{ width: '100%' }}>
        <CodeBlock code={LOG} language="text" marked={[[4, 5]]} label="Scan log" />
      </div>
    </Demo>
  </Section>
);
CodeBlockPage.displayName = 'CodeBlockPage';

export { CodeBlockPage };
