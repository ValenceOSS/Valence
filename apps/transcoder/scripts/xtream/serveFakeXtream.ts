import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { once } from "node:events";
import { createServer } from "node:http";
import type { IncomingMessage, ServerResponse } from "node:http";
import { setTimeout as wait } from "node:timers/promises";
import { channelLogoArguments } from "@ValenceTranscoder/xtream/channelLogoArguments";
import { channelPictureArguments } from "@ValenceTranscoder/xtream/channelPictureArguments";
import { fakeXtreamAnswer } from "@ValenceTranscoder/xtream/fakeXtreamAnswer";
import { fakeXtreamArguments } from "@ValenceTranscoder/xtream/fakeXtreamArguments";
import { fakeXtreamGuide } from "@ValenceTranscoder/xtream/fakeXtreamGuide";
import { fakeXtreamLineup } from "@ValenceTranscoder/xtream/fakeXtreamLineup";
import type { FakeXtreamStream } from "@ValenceTranscoder/xtream/fakeXtreamLineup";

const print = (line: string): void => {
  process.stdout.write(`${line}\n`);
};

const ffmpeg = process.env["VALENCE_FFMPEG"] ?? "ffmpeg";

const serving = fakeXtreamArguments(process.argv.slice(2));

if (serving.kind === "refused") {
  process.stderr.write(`${serving.message}\n`);
  process.exit(1);
}

const origin = `http://127.0.0.1:${serving.port.toString()}`;

const lineup = fakeXtreamLineup(serving.channels, serving.categories, origin);

const tokens = new Set<string>();

const MOST_TOKENS = 1000;

const logos = new Map<number, Buffer>();

let open = 0;

/**
 * Makes a channel's logo once, and hands back the same picture after that.
 *
 * @param stream - The channel.
 * @returns The PNG, or null where FFmpeg could not make it.
 */
const logoOf = async (stream: FakeXtreamStream): Promise<Buffer | null> => {
  const made = logos.get(stream.num);

  if (made !== undefined) {
    return made;
  }

  const child = spawn(ffmpeg, channelLogoArguments(stream.num), {
    stdio: ["ignore", "pipe", "ignore"],
  });
  const chunks: Buffer[] = [];

  child.stdout.on("data", (chunk: Buffer) => chunks.push(chunk));

  const [code] = await Promise.race([
    once(child, "close"),
    once(child, "error").then(() => [null]),
  ]);

  if (code !== 0) {
    return null;
  }

  const logo = Buffer.concat(chunks);

  logos.set(stream.num, logo);

  return logo;
};

/**
 * Sends the guide a piece at a time, waiting whenever the reader falls behind, and stopping if it
 * goes away.
 *
 * @param response - Where to send it.
 */
const sendGuide = async (response: ServerResponse): Promise<void> => {
  response.writeHead(200, { "content-type": "application/xml; charset=utf-8" });

  for (const piece of fakeXtreamGuide(lineup.streams, new Date())) {
    if (response.destroyed) {
      return;
    }

    if (!response.write(piece)) {
      await Promise.race([once(response, "drain"), once(response, "close")]);
    }
  }

  response.end();
};

/**
 * Plays a channel for as long as its reader stays, or a recording of it to its end, holding one of
 * the account's streams open while it does.
 *
 * @param stream - The channel.
 * @param response - Where to send it.
 * @param catchUp - Where a recording starts and how long it runs, or nothing for the live channel.
 */
const sendChannel = (
  stream: FakeXtreamStream,
  response: ServerResponse,
  catchUp: { from: string; minutes: number } | null,
): void => {
  const child = spawn(ffmpeg, channelPictureArguments(stream.name, catchUp), {
    stdio: ["ignore", "pipe", "ignore"],
  });
  let closed = false;

  open += 1;
  print(`  ${stream.name} opened, ${open.toString()} of ${serving.connections.toString()} open`);

  const close = () => {
    if (closed) {
      return;
    }

    closed = true;
    open -= 1;
    child.kill("SIGKILL");
    print(`  ${stream.name} closed, ${open.toString()} of ${serving.connections.toString()} open`);
  };

  child.on("error", () => {
    print(`  ${ffmpeg} could not be run. Run pnpm ffmpeg:sync, or put ffmpeg on PATH.`);
    response.destroy();
    close();
  });
  child.on("close", () => {
    response.end();
    close();
  });
  response.on("close", close);
  response.writeHead(200, { "content-type": "video/mp2t" });
  child.stdout.pipe(response);
};

/**
 * Answers one request as the provider would.
 *
 * @param request - The request.
 * @param response - Where to answer.
 */
const answer = async (request: IncomingMessage, response: ServerResponse): Promise<void> => {
  const url = new URL(request.url ?? "/", origin);
  const answered = fakeXtreamAnswer({
    url,
    serving,
    lineup,
    open,
    tokens,
    newToken: randomBytes(12).toString("hex"),
    now: new Date(),
  });

  const action = url.searchParams.get("action");

  print(
    `${request.method ?? "GET"} ${url.pathname}${action === null ? "" : ` ${action}`} → ${answered.kind === "refused" ? answered.status.toString() : answered.kind}`,
  );

  if (answered.kind === "json" || answered.kind === "guide" || answered.kind === "playlist") {
    await wait(serving.delayMs);
  }

  switch (answered.kind) {
    case "json":
      response.writeHead(200, { "content-type": "application/json" });
      response.end(answered.body);

      return;
    case "playlist":
      response.writeHead(200, { "content-type": "audio/x-mpegurl" });
      response.end(answered.body);

      return;
    case "guide":
      await sendGuide(response);

      return;
    case "redirect":
      tokens.add(answered.token);

      for (const oldest of tokens) {
        if (tokens.size <= MOST_TOKENS) {
          break;
        }

        tokens.delete(oldest);
      }

      response.writeHead(302, { location: answered.location });
      response.end();

      return;
    case "logo": {
      const logo = await logoOf(answered.stream);

      response.writeHead(logo === null ? 500 : 200, { "content-type": "image/png" });
      response.end(logo ?? undefined);

      return;
    }
    case "stream":
      if (answered.token !== null) {
        tokens.delete(answered.token);
      }

      sendChannel(answered.stream, response, answered.catchUp);

      return;
    case "refused":
      response.writeHead(answered.status);
      response.end();
  }
};

const server = createServer((request, response) => {
  answer(request, response).catch((error: Error) => {
    print(`  failed: ${error.message}`);
    response.destroy();
  });
});

server.on("error", (error: NodeJS.ErrnoException) => {
  process.stderr.write(
    error.code === "EADDRINUSE"
      ? `Something is already listening on port ${serving.port.toString()}. Stop it, or pass --port.\n`
      : `The stand-in provider could not listen: ${error.message}\n`,
  );
  process.exit(1);
});

server.listen(serving.port, "127.0.0.1", () => {
  print(`A stand-in Xtream provider is listening on ${origin}`);
  print(`  Username ${serving.username}, password ${serving.password}`);
  print(
    `  ${serving.channels.toString()} channels in ${serving.categories.toString()} categories, ${serving.connections.toString()} streams at once, account ${serving.account}${serving.redirects ? ", streams sent on first" : ""}`,
  );
  print(
    `  Account: ${origin}/player_api.php?username=${serving.username}&password=${serving.password}`,
  );
  print(
    `  As a playlist: ${origin}/get.php?username=${serving.username}&password=${serving.password}&type=m3u_plus&output=ts`,
  );
});
