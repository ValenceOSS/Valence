# syntax=docker/dockerfile:1

# The requests service, as an image of its own. It is optional: a server that never runs it never
# pulls it, and Valence shows nothing about requesting until REQUESTS_URL and REQUESTS_SECRET are
# both set. Built from the repository root, since it shares the contracts with the server.

FROM node:24.21.0-bookworm-slim AS build
WORKDIR /build
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml turbo.json ./
COPY patches ./patches
COPY tsconfig.base.json tsconfig.json tsconfig.paths.json ./
COPY packages/contracts ./packages/contracts
COPY packages/core ./packages/core
COPY packages/i18n ./packages/i18n
COPY packages/database ./packages/database
COPY packages/plugin-sdk ./packages/plugin-sdk
COPY apps/requests ./apps/requests
RUN pnpm install --frozen-lockfile --filter @valence/requests...

# Bundled for the same reason the server is: the imports are path aliases Node cannot resolve.
RUN pnpm --filter @valence/requests bundle

# An alias whose package was not copied in above does not fail the bundle: esbuild cannot resolve
# it, takes it for a package from npm, and leaves the import for Node to find at start-up. So the
# build refuses one here instead, where it is a failed build rather than a service that will not start.
RUN if grep -Eo "from ?[\"']@Valence[A-Za-z]+/[^\"']+" apps/requests/dist/*.js; then \
      echo "unbundled path alias in apps/requests/dist; copy its package into the build stage" >&2; exit 1; \
    fi

# The browser that gets indexers past Cloudflare's check, Camoucat, at the release the camoucat package
# in package.json is paired with: a test fails when the two differ. It brings its own uBlock Origin,
# covered by the same checksum. It always passes for Firefox on Linux, which is what the traffic
# underneath it shows anyway, so only the fonts Linux alone uses are kept: every other folder also holds
# fonts of Windows or a Mac, and together they are most of the download.
FROM node:24.21.0-bookworm-slim AS browser
ARG TARGETARCH
ARG CAMOUCAT_VERSION=159.0
ARG CAMOUCAT_RELEASE=beta.48
RUN apt-get update \
 && apt-get install -y --no-install-recommends ca-certificates curl unzip \
 && rm -rf /var/lib/apt/lists/*
RUN case "$TARGETARCH" in \
      amd64) arch=x86_64; sum=712e6b1c7485e040ac12b37444730c59623b79276260b99bb7c77295ac6d170b ;; \
      arm64) arch=arm64; sum=c3e1fb4aa9106180140fdda723c061e6f193aee0ad8a07e5f27000ede421955a ;; \
      *) echo "Camoucat has no Linux build for $TARGETARCH" >&2; exit 1 ;; \
    esac \
 && curl -fsSL -o /tmp/camoucat.zip \
      "https://github.com/daijro/camoucat/releases/download/v$CAMOUCAT_VERSION-$CAMOUCAT_RELEASE/camoucat-$CAMOUCAT_VERSION-$CAMOUCAT_RELEASE-lin.$arch.zip" \
 && echo "$sum  /tmp/camoucat.zip" | sha256sum -c - \
 && unzip -q /tmp/camoucat.zip -d /opt/camoucat -x 'fonts/LM/*' 'fonts/LMW/*' 'fonts/LW/*' 'fonts/M/*' 'fonts/MW/*' 'fonts/W/*' \
 && rm /tmp/camoucat.zip \
 && test -d /opt/camoucat/fonts/L \
 && printf '{"version":"%s","build":"%s"}' "$CAMOUCAT_VERSION" "$CAMOUCAT_RELEASE" > /opt/camoucat/version.json \
 && chmod -R 755 /opt/camoucat

FROM node:24.21.0-bookworm-slim AS runtime

# What Firefox needs, and Xvfb, the virtual screen it draws on: Cloudflare's check turns away a
# browser running without one. The browser lives in this service rather than in a container of its
# own. And tini, to stand first in the container: every time the browser closes, Firefox's helper
# processes outlive it, pass to whatever runs first, and wait there to be reaped. Node never reaps
# them, so they piled up four per browser, over three hundred a day on a busy server, each holding a
# process id the container would one day run out of.
RUN apt-get update \
 && apt-get install -y --no-install-recommends \
      ca-certificates libgtk-3-0 libx11-xcb1 libasound2 libdbus-glib-1-2 libxt6 libxtst6 libpci3 \
      tini xvfb \
 && rm -rf /var/lib/apt/lists/*

WORKDIR /app
RUN corepack enable

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY patches ./patches
COPY packages/contracts ./packages/contracts
COPY packages/core ./packages/core
COPY packages/i18n ./packages/i18n
COPY packages/database ./packages/database
COPY packages/plugin-sdk ./packages/plugin-sdk
COPY apps/requests/package.json ./apps/requests/package.json
RUN pnpm install --frozen-lockfile --prod --ignore-scripts --filter @valence/requests...

# The browser, in the image so that nothing waits on a download, and named outright so that camoucat
# never looks for another one or fetches it. What camoucat writes as it starts the browser goes under
# /tmp: it settles on a folder when it is loaded, before the service stops being root, and would
# otherwise pick one in root's home that the user it becomes cannot write to. DO_NOT_TRACK keeps off
# the telemetry the package carries.
ENV CAMOUCAT_EXECUTABLE_PATH=/opt/camoucat/camoucat-bin \
    CAMOUCAT_FPGEN_DATA=/opt/camoucat-fingerprints \
    XDG_CACHE_HOME=/tmp/.cache \
    DO_NOT_TRACK=1
COPY --from=browser /opt/camoucat /opt/camoucat

# The model camoucat draws the browser's fingerprint from. It downloads this the first time a browser
# starts, checked against a checksum of its own, so it is fetched here, with the same code, instead.
RUN node -e "const { createRequire } = require('node:module'); const camoucat = require('node:fs').realpathSync('/app/apps/requests/node_modules/camoucat/package.json'); const core = createRequire(camoucat).resolve('camoucore'); import(createRequire(core).resolve('fpgen-js')).then(({ ensureModel }) => ensureModel({ dir: process.env.CAMOUCAT_FPGEN_DATA }))" \
 && chmod -R a+rX "$CAMOUCAT_FPGEN_DATA"

COPY apps/requests/drizzle/postgres ./apps/requests/drizzle/postgres
COPY apps/requests/drizzle/mysql ./apps/requests/drizzle/mysql
COPY --from=build /build/apps/requests/dist ./apps/requests/dist

# Declared just before it is used: a build argument is part of the cache key of every RUN after it,
# and this one changes with every build, so declared earlier it rebuilt every install above.
ARG VALENCE_VERSION=0.0.0

ENV NODE_ENV=production \
    REQUESTS_PORT=8421 \
    VALENCE_VERSION=${VALENCE_VERSION}

EXPOSE 8421

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s \
  CMD node -e "fetch('http://127.0.0.1:8421/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

ENTRYPOINT ["/usr/bin/tini", "--"]
CMD ["node", "apps/requests/dist/Main.js"]
