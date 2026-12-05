import { hostname } from 'node:os';
import { Bonjour } from 'bonjour-service';
import { VALENCE_SERVICE_TYPE } from '@ValenceContracts/constants/VALENCE_SERVICE_TYPE';
import { say } from '@ValenceI18n/say';

const USUAL_PORT = 8420;

type Announcement = {
  on: (event: 'error', listener: (error: Error) => void) => void;
};

type Announcer = {
  publish: (config: { name: string; type: string; port: number }) => Announcement;
  unpublishAll: (done?: () => void) => void;
  destroy: (done?: () => void) => void;
};

/**
 * What this server is called on the network, for a client to show somebody choosing between two.
 *
 * Only the machine's own label is used. A host name often carries whatever domain the network gave
 * it — `.local`, `.localdomain`, a router's own — which says nothing to somebody picking a server,
 * and a dot inside an announced name is turned into something stranger still.
 *
 * A server given a brand name announces that in place of Valence, such as "Home Cinema on studio",
 * which is how its own people know it. A server on any port but the usual one says its port too,
 * such as "Valence on studio (8431)".
 * Two on one machine would otherwise share a name, which the network refuses to the second, and
 * the library announcing it only writes that refusal to the console, so the second would never be
 * offered at all.
 *
 * @param host - The machine's own name.
 * @param port - Where the server listens.
 * @param brand - The name the server was given in place of Valence, where it was given one.
 * @returns The name to announce.
 */
const nameOnTheNetwork = (host: string, port = USUAL_PORT, brand: string | null = null): string => {
  const machine = host.split('.')[0] ?? host;
  const named =
    brand === null
      ? say('server.discovery.valenceOnHost', { host: machine })
      : say('server.discovery.brandOnHost', { brand, host: machine });

  return port === USUAL_PORT
    ? named
    : say('server.discovery.nameWithItsPort', { name: named, port: port.toString() });
};

/**
 * Tells machines on the same network that there is a Valence here, and on which port, so a client
 * opened on another of them can offer it rather than asking for an address.
 *
 * This is an announcement rather than something found: the server says where it is, the way a
 * printer or a speaker does, and a client listens for it. Nobody's machine is knocked on to find it.
 * A server that should not be seen — one reached through a proxy, or run somewhere a household does
 * not share a network with — is started with the announcement turned off.
 *
 * Failing to announce is not failing to start. A container with no route to the network, or a
 * network that drops multicast, leaves somebody typing the address, which is what they did before;
 * so what goes wrong is told and the server carries on.
 *
 * Stopping says goodbye rather than going quiet. A client that only noticed the silence would go on
 * offering a server that had gone for as long as the last announcement said to trust it, which is
 * minutes; told goodbye, it can take the server off the list at once.
 *
 * @param port - Where the server listens.
 * @param warn - Told what went wrong, where something did.
 * @param makeAnnouncer - What does the announcing, which a test replaces.
 * @param brand - The name the server was given in place of Valence, where it was given one.
 * @returns How to stop announcing, told once the goodbye has been said.
 */
const announceOnTheNetwork = (
  port: number,
  warn: (message: string) => void,
  makeAnnouncer: (onError: (error: Error) => void) => Announcer = (onError) =>
    new Bonjour({}, onError),
  brand: string | null = null,
): ((done?: () => void) => void) => {
  const failed = (error: Error) => {
    warn(
      say('server.discovery.announceOnTheNetwork.couldNotAnnounceThisServerOn', {
        message: error.message,
      }),
    );
  };

  const announcer = makeAnnouncer(failed);

  announcer
    .publish({ name: nameOnTheNetwork(hostname(), port, brand), type: VALENCE_SERVICE_TYPE, port })
    .on('error', failed);

  return (done) => {
    announcer.unpublishAll(() => {
      announcer.destroy(done);
    });
  };
};

export type { Announcer };

export { announceOnTheNetwork, nameOnTheNetwork };
