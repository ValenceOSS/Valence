import type { ChangelogEntry } from "@ValenceLanding/content/changelog/ChangelogEntry";

const aNewPlayerAndANewLook: ChangelogEntry = {
  slug: "a-new-player-and-a-new-look",
  version: "v1.10.0",
  date: "2026-11-25",
  title: "A new player, a new look, and a home page that knows you",
  summary:
    "Valence 1.10 speaks 28 languages besides English, and lays itself out right to left in Arabic and Hebrew. Jellyfin’s own apps can sign in to a Valence server, and Valence’s phone and TV apps can sign in to a Jellyfin one. The web player is redrawn, the television app is polished, watch parties hold together better, the home page learns from what you watch, and Valence has a new mark on every app, site and icon.",
  picture: {
    src: "/changelog/a-new-player-and-a-new-look.webp",
    alt: "The new web player over a blurred film: the title top left, a timeline split into its chapters with the one under the pointer swollen and a blurred preview of that moment above it with the time and the chapter’s name, and round buttons along the foot",
  },
  sections: [
    {
      title: "Valence in your language",
      body: "The interface is translated into 28 languages, among them French, German, Spanish, Japanese, Korean, both Chinese scripts, both Portuguese and Ukrainian, and every app reads the language you choose. Arabic and Hebrew lay the whole interface out right to left, and every language counts things the way it should, with as many plural forms as it has.",
    },
    {
      title: "Jellyfin’s apps on Valence, and Valence’s apps on Jellyfin",
      body: "Valence now also answers as a Jellyfin server, so Findroid, Swiftfin, Jellyfin Media Player, Infuse and Streamyfin can add your server at its address followed by /jellyfin. Each profile signs in as its own user, sees only what it may see in Valence, and leaves its place where Valence’s own apps pick it up. Films and programmes play through it; music and live TV stay in Valence’s apps. It works the other way too: type a Jellyfin server’s address into Valence’s phone or TV app, and it browses and plays from that server.",
    },
    {
      title: "A new player on the web",
      body: "The controls sit on the picture over a dark fade rather than in a box, with round buttons and ten second skips. A film with chapters draws each one as its own segment of the timeline, and the one under the pointer swells to meet it, with the frame, the time and the chapter floating above. Every menu opens at the same height, Skip intro is a pill at the end of the bar, and the paused screen asks whether anybody is still watching. Stats for nerds show your connection’s speed beside the bitrate, with graphs of the network and the buffer over the last minute.",
    },
    {
      title: "The television app, polished",
      body: "The Apple TV app, which Android TV and TV browsers share, is drawn more like the web: white controls in place of blue, the web’s buttons and spacing, a Rotten Tomatoes mark beside the score, and a figure for cast without a picture. A focused card left alone for a few seconds grows a little. A History tab lists each film or show once, to resume, start again or remove, and the music home has shelves of mixes, stations, top artists and albums you might like, with a choice of quality. Stats for nerds are laid out like the web’s, sized to read across a room. On the phone, Play on TV sends a title to the television with your soundtrack and subtitles and turns the phone into its remote, and the phone’s volume buttons turn the television up and down.",
    },
    {
      title: "Steadier watch parties",
      body: "A party moves on to the next episode together, waits at the end of a title rather than drifting off it, and pauses when a film ends. Only its hosts can move it on, on the web, the phone and the television alike. The invite list shows faces, with each linked server’s people grouped under their server, and a linked server’s people can be left out of it altogether. A party starts paused if the film was paused, everybody’s face stays on the timeline, and the panel says who is watching, who has paused and who has wandered off.",
    },
    {
      title: "A home page that knows you",
      body: "Picked for you is now learnt from what each profile has watched: how much of it, how lately, how it was rated and what was kept as a favourite, weighed against what others with the same taste went on to watch. Every film, show and episode has a row of more like this. Christmas films come to the home page from 1 November to Boxing Day, and Halloween films through October, with a profile setting to turn them off. The films page can be filtered by holiday, from Valentine’s Day to New Year’s Eve, and on the web a genre, decade or holiday row’s title opens the page it comes from.",
    },
    {
      title: "A new mark, and pictures placed by hand",
      body: "Valence’s mark is now three stacked layers, each notched with a V, on every app, site, icon and splash screen. Motion on the web and the phone is quicker, and on the phone a swipe carries your finger’s speed when you let go, with a light tap of haptics as it lands. Uploaded pictures are placed by dragging and zooming, with a pinch on the phone, and the server cuts and cleans the copy it hands out instead of sending the whole photo. The face editor is redrawn, with thirteen photo filters, drawn faces that can sit on the profile’s colour, and previews of the face wherever Valence shows it.",
    },
    {
      title: "The admin area",
      body: "Session cards are drawn around what each one is playing, its backdrop and logo or its cover, with one row per person. The roles page is rebuilt around a hierarchy you drag into order, its permissions are grouped and reworded, and a role can set the highest quality its members stream and download at. The overview shows network use beside the processor, memory, graphics and storage, with what is streaming to viewers set apart, and what needs you sits in the top bar. Any job, or the whole queue, can be paused, resumed or cancelled, the file manager says where each file came from and whether it is still linked to a download, and the server’s log says why each stream started.",
    },
  ],
  lists: [
    {
      title: "Improvements",
      items: [
        "Bookmarks are kept on the server and listed in the reader on the web, the desktop app and the phone.",
        "Surround sound a device can’t play is converted to Dolby Digital Plus for the iPhone, the iPad, the Apple TV, Android TVs that take it, Safari and the desktop app.",
        "The subtitle finder scores every match on its source, edition, release group and frame rate, picks the best one for you, and searches a linked server’s titles from the server that holds the file.",
        "The library menus choose by server, and a title held on more than one server carries a mark for each.",
        "Fast thumbnails, under Encoding, draws seek bar thumbnails from keyframes in a fraction of the time.",
        "The phone fits both screens of a folding phone, and its person page lists everything the web’s does.",
        "The phone’s home, lists and pages are faster, and the home page’s background is drawn from the artwork’s colours.",
        "On Windows, the desktop app’s taskbar icon is round, light or dark to suit, with a red unread badge.",
        "OPDS catalogues can be added as a source of books, and book sources are asked only about books.",
        "Plugins can like, rate and count plays of songs for a person, and read their music and playlists.",
        "A song liked on one device fills its heart on every other straight away.",
      ],
    },
    {
      title: "Fixes",
      items: [
        "First run setup asks for a one time code the server prints in its log, a password reset signs out every session, and an API key can no longer change its own account.",
        "A film that hits trouble in Firefox or Zen carries on from where it was instead of starting again from the beginning.",
        "With Play more films in the browser on, a film the browser hands to the server no longer sends every film after it to the server too.",
        "A film the server can’t copy is encoded at the bitrate its new codec needs, and Intel encodes give dark scenes the bits they need.",
        "Intel graphics tone map HDR through OpenCL and encode H.264 at low power where they can.",
        "Resume keeps the copy you were watching, a linked copy is named 4K rather than by its height, and a linked stream the network blocks plays through this server.",
        "A linked server’s titles no longer show twice, and its libraries no longer appear in the file manager.",
        "The chosen soundtrack language is kept from one episode to the next.",
        "Styled subtitles show on every play, not just some.",
        "On the phone, subtitles stay on the picture and the window stays open in picture in picture.",
        "A season pack counts once towards a request’s size, not once for every episode.",
        "A show’s chosen backdrop no longer turns up on other shows.",
        "Home rows count programmes, not files.",
        "Continue watching lists what you watched most recently first, so a show watched tonight no longer falls off the end.",
        "On the television, a watch party no longer freezes the remote, and drawn profile faces show instead of a blank.",
        "A ZFS pool counts as one drive on the disk usage card.",
        "The sessions page follows the phone and TV apps’ place every second, and stopping someone who is reading works.",
        "A new account on a slow server no longer ends up with two owner profiles.",
        "Artwork tints follow a change of theme, and a page opened from a link starts at the top.",
      ],
    },
  ],
};

export { aNewPlayerAndANewLook };
