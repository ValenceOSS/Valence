import type { ChangelogEntry } from "@ValenceLanding/content/changelog/ChangelogEntry";

const podcastsKodiAndSkippedIntros: ChangelogEntry = {
  slug: "podcasts-kodi-and-skipped-intros",
  version: "v1.11.0",
  date: "2026-12-15",
  title: "Podcasts, a Kodi add-on, and intros that skip themselves",
  summary:
    "Valence 1.11 brings podcasts, internet radio and playlist import to the audio home, an add-on that puts your library in Kodi, and intros that skip themselves. Xtream providers join live TV, books know their place in a series, audiobooks can be requested, and account settings are redrawn, with each profile choosing what its home page shows.",
  sections: [
    {
      title: "Podcasts, radio and a richer audio home",
      body: "The audio home now holds podcasts and internet radio beside your music, and playlists can be imported from elsewhere. Songs can be previewed before you play them, playlists can be gathered into folders, and what you played recently is kept at hand. Albums, artists and playlists you don’t have open load in seconds, not minutes, and music can be looked up on a MusicBrainz server of your own. An artist tagged under several names is one entry, and admins can merge or match artists by hand.",
    },
    {
      title: "Valence in Kodi",
      body: "A new add-on brings your library to Kodi. It signs in with a code shown on the screen, so there is no password to type with a remote, and it keeps your place in Valence, so a film started in Kodi carries on anywhere else.",
    },
    {
      title: "Intros that skip themselves",
      body: "Intros can now be skipped automatically. Skip markers can also be set by hand or read from a file’s chapters, so shows the server can’t place on its own skip just as well.",
    },
    {
      title: "Live TV from Xtream providers",
      body: "Xtream providers can be added as a source of live TV, with their categories, catch up, adult channels kept apart and the provider’s limit on streams respected. Joining a channel no longer fails on a provider that limits its streams, and channels start sooner.",
    },
    {
      title: "Books in a series, and audiobook requests",
      body: "Books show their place in a series, and a library can be shown by series. Audiobooks can be requested, matched to a recording, and shown with fuller details, and the matcher shows file paths, full descriptions and books split across disc folders as one. Explore and the library pages are laid out as cards, with a search sheet to find things in.",
    },
    {
      title: "Requests that say where they stand",
      body: "A single song can be requested on its own, not just its album, and an episode that can’t be found by itself is fetched from its season pack. A show’s missing episodes say where a request for them stands, and the downloads page shows what each import is doing, with a button to import now. A slow download can be given up on after as little as an hour, or a wait of your own, and download clients are set up by kind, each with its own rules. Prowlarr releases reach the client, and a failing service says why, once, rather than filling the log.",
    },
    {
      title: "Your home page, your account",
      body: "Each profile can choose which libraries and genres show on its home page, and a show’s episodes can be shuffled. Account settings are redrawn, with an inbox, your requests, your downloads and Discord in one place, and editing an account in the admin area now matches them. Catalogue posters show where a title stands as an icon, with the detail on hover.",
    },
    {
      title: "The admin area",
      body: "Admin pages read at a glance, the admin dialogs share one layout, and uploads show their progress. Scans say why each file couldn’t be read, and the jobs and media pages show it. Announcements are written in an editor that shows their formatting, the addresses sign ins are accepted from can be changed on the settings page, and a password reset is only offered where the server can email the link.",
    },
  ],
  lists: [
    {
      title: "Security",
      items: [
        "Each plugin keeps to its own permissions in the sandbox, so one can no longer act with another’s (GHSA-9v83-j847-2cvx, low severity). Update to 1.11 if you run plugins.",
      ],
    },
    {
      title: "Improvements",
      items: [
        "A new palette, new fonts and a new profile page across the phone, the web and the sites.",
        "The site has a new home page, with the real app drawn inside it.",
        "On a Mac, the desktop app’s window is frosted, with the page set in below its bar.",
        "Plugins can add switches that save themselves and buttons on rows, redraw their pages, add Soulseek download clients and reach services on your network.",
        "Two servers on one machine are both found, and servers are offered by name and logo.",
        "A wide table has a scrollbar beneath it.",
      ],
    },
    {
      title: "Fixes",
      items: [
        "A file in a codec the graphics chip can’t decode is decoded by the processor.",
        "Music with a broken embedded cover, or in Dolby Atmos, is read.",
        "A series put back a few episodes at a time is said to be ready once.",
        "Only audiobooks by exactly that author are shelved under them.",
        "Background work no longer runs for kinds of media the server has no library of.",
        "Downloads from Windows clients are filed, and a download that isn’t says why.",
        "Finished downloads from Prowlarr’s public indexers are removed from the queue.",
        "Books from Anna’s Archive can be saved on MySQL and MariaDB.",
        "The front page shows radio stations only where there is a music library.",
        "On Windows, the ARM64 installer refuses to run on an x64 PC rather than installing nothing.",
        "Links straight to a page of the site or the docs load it, not a missing page or a list of files.",
        "A page pushed back by a card sits on black, not white.",
      ],
    },
  ],
};

export { podcastsKodiAndSkippedIntros };
