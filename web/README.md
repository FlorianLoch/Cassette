# Cassette web app

Run these commands from this directory with the Bun version in [package.json](package.json).

## Development

```sh
bun install --frozen-lockfile
bun run dev
```

The development server proxies API requests to the Go app on port 8082.

## Build and verification

```sh
bun run lint
bun run build
PLAYWRIGHT_SKIP_BROWSER_GC=1 bun --bun playwright install chromium
bun run test
```

On Linux, add `--with-deps` after `install` to install the browser's system libraries too.
The tests serve the production build and intercept API requests, so they run without Spotify or MongoDB credentials.
