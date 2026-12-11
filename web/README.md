# Cassette web app

Run these commands from this directory with the Bun version in [package.json](package.json).

## Development

```sh
bun install --frozen-lockfile
bun run dev
```

The development server proxies API requests to the Go app on port 8082.

## Production build

```sh
bun run build
```
