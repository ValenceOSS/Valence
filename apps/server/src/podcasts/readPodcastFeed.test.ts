import { describe, expect, it } from "vitest";
import { aWebThatAnswers } from "@ValenceServer/testing/aWebThatAnswers";
import { readPodcastFeed } from "@ValenceServer/podcasts/readPodcastFeed";

const FEED_URL = "https://example.test/feed.xml";

const FEED = `<?xml version="1.0"?>
<rss version="2.0" xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd">
<channel>
  <title>The News &amp; Views</title>
  <itunes:author>Global</itunes:author>
  <description>Talk about &lt;i&gt;the news&lt;/i&gt;.</description>
  <itunes:image href="https://example.test/show.jpg"/>
  <item>
    <title><![CDATA[Episode <b>Two</b>]]></title>
    <guid isPermaLink="false">ep-2</guid>
    <pubDate>02 Dec 2026 06:00:00 GMT</pubDate>
    <itunes:duration>1:02:03</itunes:duration>
    <enclosure url="https://example.test/2.mp3?a=1&amp;b=2" type="audio/mpeg"/>
    <itunes:image href='https://example.test/2.jpg'/>
    <description>It&#39;s &#x41; summary&lt;p&gt;Warnings:&amp;nbsp;strong&lt;/p&gt;</description>
  </item>
  <item>
    <title>Episode One</title>
    <pubDate>not a date</pubDate>
    <itunes:duration>754</itunes:duration>
    <enclosure url="https://example.test/1.mp3" type="audio/mpeg"/>
  </item>
  <item>
    <title>No audio</title>
    <itunes:duration>soon</itunes:duration>
  </item>
</channel>
</rss>`;

describe("readPodcastFeed", () => {
  it("reads a show and its episodes from its feed", async () => {
    const read = await readPodcastFeed(aWebThatAnswers({}, { "feed.xml": FEED }), FEED_URL);

    expect(read).toMatchObject({
      title: "The News & Views",
      author: "Global",
      description: "Talk about the news.",
      artworkUrl: "https://example.test/show.jpg",
    });
    expect(read?.episodes).toHaveLength(2);
    expect(read?.episodes[0]).toMatchObject({
      title: "Episode Two",
      publishedAt: "2026-12-02T06:00:00.000Z",
      durationSeconds: 3723,
      audioUrl: "https://example.test/2.mp3?a=1&b=2",
      artworkUrl: "https://example.test/2.jpg",
      summary: "It's A summary Warnings: strong",
    });
    expect(read?.episodes[1]).toMatchObject({
      title: "Episode One",
      publishedAt: null,
      durationSeconds: 754,
      artworkUrl: "https://example.test/show.jpg",
      summary: null,
    });
  });

  it("keeps words that only look like markup, and the spacing a language puts before its marks", async () => {
    const feed = FEED.replace(
      "<description>Talk about &lt;i&gt;the news&lt;/i&gt;.</description>",
      "<description>I &lt;3 this &amp;amp; that &gt; more. Bonjour !</description>",
    );
    const read = await readPodcastFeed(aWebThatAnswers({}, { "feed.xml": feed }), FEED_URL);

    expect(read?.description).toBe("I <3 this & that > more. Bonjour !");
  });

  it("keys each episode by the feed and its guid, or its audio where it has none", async () => {
    const once = await readPodcastFeed(aWebThatAnswers({}, { "feed.xml": FEED }), FEED_URL);
    const again = await readPodcastFeed(aWebThatAnswers({}, { "feed.xml": FEED }), FEED_URL);

    expect(once?.episodes.map((one) => one.key)).toEqual(again?.episodes.map((one) => one.key));
    expect(once?.episodes[0]?.key).toMatch(/^[0-9a-f]{40}$/u);
    expect(once?.episodes[0]?.key).not.toBe(once?.episodes[1]?.key);
  });

  it("keeps at most three hundred episodes", async () => {
    const many = `<rss><channel><title>Long</title>${Array.from(
      { length: 320 },
      (_, at) =>
        `<item><title>${at.toString()}</title><enclosure url="https://example.test/${at.toString()}.mp3"/></item>`,
    ).join("")}</channel></rss>`;

    const read = await readPodcastFeed(aWebThatAnswers({}, { "feed.xml": many }), FEED_URL);

    expect(read?.episodes).toHaveLength(300);
  });

  it("names a show with no title by its feed, and reads nothing from what is not a feed", async () => {
    const bare = await readPodcastFeed(
      aWebThatAnswers({}, { "feed.xml": "<rss><channel></channel></rss>" }),
      FEED_URL,
    );

    expect(bare).toEqual({
      title: FEED_URL,
      author: null,
      description: null,
      artworkUrl: null,
      episodes: [],
    });
    await expect(
      readPodcastFeed(aWebThatAnswers({}, { "feed.xml": "<html></html>" }), FEED_URL),
    ).resolves.toBeNull();
    await expect(readPodcastFeed(aWebThatAnswers({}), FEED_URL)).resolves.toBeNull();
  });
});
