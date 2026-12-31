import { SharingCard } from "@ValenceScreens/components/AdminArea/components/LinkedServersPanel/components/LinkedServerDetail/components/SharingCard/SharingCard";
import { TheirLibrariesCard } from "@ValenceScreens/components/AdminArea/components/LinkedServersPanel/components/LinkedServerDetail/components/TheirLibrariesCard/TheirLibrariesCard";
import { RemotePeopleCard } from "@ValenceScreens/components/AdminArea/components/LinkedServersPanel/components/LinkedServerDetail/components/RemotePeopleCard/RemotePeopleCard";
import { LinkActivityCard } from "@ValenceScreens/components/AdminArea/components/LinkedServersPanel/components/LinkedServerDetail/components/LinkActivityCard/LinkActivityCard";
import type { LinkedServerDetailProps } from "@ValenceScreens/components/AdminArea/components/LinkedServersPanel/components/LinkedServerDetail/LinkedServerDetail.types";

/**
 * Everything between this server and one it is linked with: what each shares with the other, the
 * people from there and a way to block them, and the record of what each asked the other for.
 *
 * @param server - The linked server.
 * @param thisServer - What this server is called, as the other one shows it.
 */
const LinkedServerDetail = ({ server, thisServer }: LinkedServerDetailProps) => (
  <div className="flex flex-col gap-4">
    <TheirLibrariesCard server={server} />
    <SharingCard server={server} thisServer={thisServer} />
    <RemotePeopleCard server={server} />
    <LinkActivityCard server={server} thisServer={thisServer} />
  </div>
);

LinkedServerDetail.displayName = "LinkedServerDetail";

export { LinkedServerDetail };
