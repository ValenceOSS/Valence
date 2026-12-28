# syntax=docker/dockerfile:1

# Flux ships its own FFmpeg rather than relying on the host's.
#
# A build without libzimg cannot tone map HDR to SDR, and one without libass
# cannot draw text subtitles. Both failures are silent: the picture appears,
# looking washed out or missing its subtitles. Pinning the build is why
# FFmpeg is driven as a child process rather than linked.

FROM rust:1-bookworm AS transcoder-build
WORKDIR /build
COPY Cargo.toml Cargo.lock rustfmt.toml ./
COPY apps/transcoder ./apps/transcoder
COPY apps/desktop/native ./apps/desktop/native
COPY packages/browser-decoders ./packages/browser-decoders
RUN cargo build --release --bin valence-transcoder

# The decoders the browser's own player uses for codecs no browser has — TrueHD and MPEG-2 —
# built to WebAssembly and served beside the web app. A server built without them still plays
# those films, by transcoding them as before.
#
# They are built in a stage of their own, from only the files they need, so that a change to the
# transcoder does not build them again: compiling them takes minutes and most of a runner's memory,
# and they change far less often. The workspace's other members are here only as their manifests
# and empty sources, which is all cargo needs to read the workspace.
FROM rust:1-bookworm AS decoders-build
WORKDIR /build
COPY Cargo.toml Cargo.lock rustfmt.toml ./
COPY apps/transcoder/Cargo.toml ./apps/transcoder/Cargo.toml
COPY apps/desktop/native/Cargo.toml ./apps/desktop/native/Cargo.toml
RUN mkdir -p apps/transcoder/src apps/desktop/native/src \
  && touch apps/transcoder/src/lib.rs apps/transcoder/src/main.rs apps/desktop/native/src/lib.rs
COPY packages/browser-decoders ./packages/browser-decoders
RUN rustup target add wasm32-unknown-unknown \
  && cargo build --release -p valence-browser-decoders --target wasm32-unknown-unknown

# whisper.cpp, which writes subtitles for a film that has none by listening to it. Built for the
# processor alone and for any of them, rather than this builder's: a GPU build needs the vendor's
# toolkit in the image, and VALENCE_WHISPER can point at one for a machine that has it.
FROM debian:bookworm-slim AS whisper-build
ARG WHISPER_VERSION=1.8.2
RUN apt-get update \
  && apt-get install -y --no-install-recommends ca-certificates curl cmake g++ make \
  && rm -rf /var/lib/apt/lists/*
RUN curl -fsSL https://github.com/ggml-org/whisper.cpp/archive/refs/tags/v${WHISPER_VERSION}.tar.gz | tar xz -C /tmp \
  && cmake -S /tmp/whisper.cpp-${WHISPER_VERSION} -B /tmp/whisper-build -DCMAKE_BUILD_TYPE=Release \
    -DBUILD_SHARED_LIBS=OFF -DGGML_NATIVE=OFF -DWHISPER_BUILD_TESTS=OFF -DWHISPER_BUILD_SERVER=OFF \
  && cmake --build /tmp/whisper-build --target whisper-cli -j 4 \
  && install -m 0755 /tmp/whisper-build/bin/whisper-cli /usr/local/bin/whisper-cli

# yt-dlp, for the trailer a title somebody may ask for plays behind its page, where an administrator
# has turned that on. The standalone build carries its own Python, so the image needs none; it is
# checked against the release's own list of SHA-256 sums before it is kept. YouTube changes often
# enough that an old yt-dlp stops finding trailers, so this is bumped with each yt-dlp release.
FROM debian:bookworm-slim AS yt-dlp
ARG TARGETARCH
ARG YT_DLP_VERSION=2026.10.26
RUN apt-get update \
  && apt-get install -y --no-install-recommends ca-certificates curl \
  && rm -rf /var/lib/apt/lists/*
RUN name=$([ "$TARGETARCH" = "arm64" ] && echo yt-dlp_linux_aarch64 || echo yt-dlp_linux) \
  && cd /tmp \
  && curl -fsSLO https://github.com/yt-dlp/yt-dlp/releases/download/${YT_DLP_VERSION}/${name} \
  && curl -fsSL https://github.com/yt-dlp/yt-dlp/releases/download/${YT_DLP_VERSION}/SHA2-256SUMS \
    | grep " ${name}$" | sha256sum -c - \
  && install -m 0755 /tmp/${name} /usr/local/bin/yt-dlp

FROM node:24.21.0-bookworm-slim AS web-build
WORKDIR /build
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml turbo.json ./
COPY patches ./patches
COPY tsconfig.base.json tsconfig.json tsconfig.paths.json ./
COPY packages ./packages
COPY apps/web ./apps/web
COPY apps/tv ./apps/tv
COPY apps/server ./apps/server
RUN pnpm install --frozen-lockfile
COPY --from=decoders-build /build/target/wasm32-unknown-unknown/release/valence_browser_decoders.wasm ./apps/web/public/decoders/valence-browser-decoders.wasm
RUN pnpm --filter @valence/web build
RUN pnpm --filter @valence/tv build:web

# Bundled rather than compiled. `tsc` emits the import specifiers it was given,
# and this repository's are TypeScript path aliases pointing at other packages'
# sources — `@ValenceServer/...`, `@ValenceContracts/...` — which Node cannot
# resolve and which nothing rewrites. The emitted relative imports carry no file
# extension either, which ESM requires. Bundling settles both at build time and
# leaves node_modules external, so native dependencies are still loaded the
# ordinary way.
RUN pnpm --filter @valence/server bundle

FROM node:24.21.0-bookworm-slim AS runtime

# Flux's own FFmpeg, at a version Flux chose, rather than whatever the base
# image happens to ship. Debian has no 8.x at all, and packages none of Intel's
# media stack — no libvpl, no vpl-gpu-rt, no iHD driver, in any release or
# component. It also drops QuickSync silently between bookworm and trixie, so a
# base image bump would have removed hardware encoding on Intel with nothing
# anywhere saying why.
#
# The package brings the drivers with it: iHD and i965 for Intel, radeonsi for
# AMD, all inside its own prefix. libva is patched at build time to look there
# first, so mesa-va-drivers is no longer installed — it only ever supplied
# radeonsi, and Debian's ffmpeg that needed it is gone.
#
# Downloaded with ADD rather than curl so the image needs no download tool of
# its own. Worth pinning `--checksum` here once the version settles.
# The build itself is published from a repository of its own and is still named for what it was
# called when it was set up. The name in these URLs and paths is that artefact's, not ours, and
# renaming it here would ask this image to fetch something that does not exist.
ARG VALENCE_FFMPEG_VERSION=8.1.3-2.1
ARG TARGETARCH

# Matches the postgres major the compose file runs, since pg_dump refuses a server newer than itself.
# What takes the snapshot before a migration, and puts one back on a rollback.
ARG POSTGRES_MAJOR=18

RUN apt-get update \
  && apt-get install -y --no-install-recommends ca-certificates curl gnupg \
  && install -d /usr/share/keyrings \
  && curl -fsSL --retry 5 --retry-all-errors --retry-delay 5 https://www.postgresql.org/media/keys/ACCC4CF8.asc | gpg --dearmor -o /usr/share/keyrings/pgdg.gpg \
  && echo "deb [signed-by=/usr/share/keyrings/pgdg.gpg] https://apt.postgresql.org/pub/repos/apt bookworm-pgdg main" > /etc/apt/sources.list.d/pgdg.list \
  && apt-get update \
  && apt-get install -y --no-install-recommends postgresql-client-${POSTGRES_MAJOR} mariadb-client \
  && apt-get purge -y curl gnupg \
  && apt-get autoremove -y \
  && rm -rf /var/lib/apt/lists/*

# The same snapshots on MySQL and MariaDB. MariaDB's client comes from Debian above and dumps
# MariaDB; MySQL needs its own, since mariadb-dump writes out the values of MySQL's generated
# columns and MySQL then refuses to load them back. Oracle packages no MySQL client for Debian on
# arm64, so the two tools are taken from the official image, which is built for both and whose
# binaries need nothing bookworm does not already have.
COPY --from=mysql:8.4.11 /usr/bin/mysqldump /usr/bin/mysql /usr/local/bin/

ADD https://github.com/ValenceOSS/valence-ffmpeg/releases/download/v${VALENCE_FFMPEG_VERSION}/valence-ffmpeg_${VALENCE_FFMPEG_VERSION}-bookworm_${TARGETARCH}.deb /tmp/valence-ffmpeg.deb

RUN apt-get update \
  && apt-get install -y --no-install-recommends ca-certificates /tmp/valence-ffmpeg.deb \
  && rm /tmp/valence-ffmpeg.deb \
  && rm -rf /var/lib/apt/lists/*

# Intel's OpenCL runtime, for what Intel's own tone mapper will not convert: Dolby Vision with no
# HDR10 layer beneath it, and HLG. With it the transcoder shares the decoder's surfaces with
# tonemap_opencl rather than bringing every frame down to the processor — measured on a UHD 770,
# 2160p Dolby Vision to 1440p went from 0.8 times real time to 3.2, in the same colours. It is what
# Jellyfin ships for the same job. The transcoder proves it at start-up and falls back where it does
# not run, so a machine without an Intel GPU is unaffected. amd64 only, since that is where Intel's
# GPUs are.
RUN if [ "$TARGETARCH" = "amd64" ]; then \
    apt-get update \
    && apt-get install -y --no-install-recommends intel-opencl-icd \
    && rm -rf /var/lib/apt/lists/*; \
  fi

# Both, and not just the first: the transcoder reads them independently, so
# setting only VALENCE_FFMPEG would transcode with our own build while still probing
# with whatever ffprobe the base image had — which here is none at all.
#
# No LD_LIBRARY_PATH: the binaries carry an rpath into their own lib directory.
ENV VALENCE_FFMPEG=/usr/lib/valence-ffmpeg/ffmpeg
ENV VALENCE_FFPROBE=/usr/lib/valence-ffmpeg/ffprobe

# Blu-ray subtitles are pictures. The transcoder reads them into text once, with
# Tesseract, so they play as ordinary subtitles rather than being burned into the
# video. A track in a language with no data here keeps its picture version only.
RUN apt-get update \
  && apt-get install -y --no-install-recommends tesseract-ocr \
    tesseract-ocr-eng tesseract-ocr-fra tesseract-ocr-deu tesseract-ocr-spa \
    tesseract-ocr-ita tesseract-ocr-por tesseract-ocr-nld tesseract-ocr-swe \
    tesseract-ocr-dan tesseract-ocr-nor tesseract-ocr-fin tesseract-ocr-pol \
    tesseract-ocr-ces tesseract-ocr-rus tesseract-ocr-ukr tesseract-ocr-tur \
    tesseract-ocr-ell tesseract-ocr-heb tesseract-ocr-ara tesseract-ocr-jpn \
    tesseract-ocr-kor tesseract-ocr-chi-sim tesseract-ocr-chi-tra \
  && rm -rf /var/lib/apt/lists/*

# whisper.cpp's OpenMP, which it shares its work across the processor's cores with. The models are
# not baked in: the transcoder fetches the one chosen the first time it is used, into the cache.
RUN apt-get update \
  && apt-get install -y --no-install-recommends libgomp1 \
  && rm -rf /var/lib/apt/lists/*
COPY --from=whisper-build /usr/local/bin/whisper-cli /usr/local/bin/whisper-cli
COPY --from=yt-dlp /usr/local/bin/yt-dlp /usr/local/bin/yt-dlp
ENV VALENCE_WHISPER=/usr/local/bin/whisper-cli

# Buckets in S3-compatible storage are mounted as folders with rclone, through FUSE, so a library
# reads and writes one like any folder on disk. The container needs /dev/fuse for that, which
# compose.buckets.yaml gives it; without it buckets are simply not offered.
RUN apt-get update \
  && apt-get install -y --no-install-recommends fuse3 \
  && rm -rf /var/lib/apt/lists/*
COPY --from=rclone/rclone:1.71.2 /usr/local/bin/rclone /usr/local/bin/rclone

# `pci.ids` is the table that turns 8086:4680 into "UHD Graphics 770". Only amdgpu writes its own
# name into sysfs, so without this an Intel card can be measured and not named, and the admin page
# would report a figure against a pair of hex numbers. About a megabyte and a half, and it is the
# same table lspci reads, at the path lspci reads it from.
#
# Taken from the table's own repository rather than from Debian. Bookworm's copy is from April 2023
# and still calls 8086:4680 "AlderLake-S GT1" with no product name, so every UHD 770 of that kind
# reported a codename while the same GPU elsewhere reported "UHD Graphics 770". Pinned to a commit
# with its checksum; moving it means updating both. After every apt install, so that nothing a
# package brings can put Debian's copy back over it.
ARG PCI_IDS_COMMIT=da5f125daee69ad443c16d07dc0472a5ac523bb2
ADD --chmod=644 --checksum=sha256:496f33fdbd012bf69917488221ef71e785294a523ac1409b8fde314d076dd872 \
  https://raw.githubusercontent.com/pciutils/pciids/${PCI_IDS_COMMIT}/pci.ids /usr/share/misc/pci.ids

WORKDIR /app
RUN corepack enable

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY patches ./patches
COPY packages ./packages
COPY apps/server ./apps/server
RUN pnpm install --frozen-lockfile --prod --ignore-scripts

COPY --from=transcoder-build /build/target/release/valence-transcoder /usr/local/bin/valence-transcoder
COPY --from=web-build /build/apps/web/dist ./apps/web/dist
COPY --from=web-build /build/apps/tv/web-dist ./apps/tv/web-dist
COPY --from=web-build /build/apps/server/dist ./apps/server/dist

# `docker compose exec valence setup-code`, for whoever runs the server.
RUN chmod +x apps/server/dist/SetupCode.js \
  && ln -s /app/apps/server/dist/SetupCode.js /usr/local/bin/setup-code

# /media is mounted read-only by compose. Flux never writes to a user's
# library: no sidecars, no renames, nothing.
RUN mkdir -p /config /config/profiles /cache/artefacts /cache/buckets /transcodes /media /buckets

# The release this image was built from. Left at its default for a local build, so a version
# nobody set reads as the development build it is rather than as a release that does not exist.
ARG VALENCE_VERSION=0.0.0

# The commit this image was built from. An image carries no .git to read it from, so without this the
# server could only ever say its commit is unknown. Left empty for a local build, which falls back to
# asking git.
#
# Both are declared here, just before they are used, rather than with the others above: a build
# argument is part of the cache key of every RUN after it, and these change with every build, so
# declared earlier they rebuilt every package install above on every build.
ARG VALENCE_COMMIT=

ENV NODE_ENV=production \
    PORT=8420 \
    VALENCE_VERSION=${VALENCE_VERSION} \
    VALENCE_COMMIT=${VALENCE_COMMIT} \
    TRANSCODER_URL=unix:/run/valence-transcoder.sock \
    VALENCE_VAAPI_DEVICE=/dev/dri/renderD128 \
    VALENCE_TRANSCODE_DIR=/transcodes \
    VALENCE_ARTEFACT_DIR=/cache/artefacts \
    PROFILE_IMAGE_DIR=/config/profiles \
    VALENCE_WRITE_ROOTS=/media:/buckets \
    VALENCE_BUCKET_ROOT=/buckets \
    VALENCE_BUCKET_CACHE=/cache/buckets \
    VALENCE_RCLONE=/usr/local/bin/rclone

EXPOSE 8420

COPY --chmod=755 docker/server-entrypoint.sh /usr/local/bin/docker-entrypoint.sh

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s \
  CMD node -e "fetch('http://127.0.0.1:8420/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

ENTRYPOINT ["docker-entrypoint.sh"]
