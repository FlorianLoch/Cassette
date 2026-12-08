# Version of golang image should be the same as used in Github CI
# We cannot use the alpine image anymore because we need to invoke `git` to fill the build args
FROM golang:1.27.4@sha256:6c84d962396dfb090cedb41e7ec9e9f979888641bb159a317a2bcb11c4f99bd5 AS gobuilder
WORKDIR /src/github.com/florianloch/cassette
# We run the next three lines before copying the workspace in order to avoid having Go download all modules everytime somethings changes
COPY go.mod .
COPY go.sum .
RUN go mod download
COPY . .
# Build the binary statically so that we can use it in Alpine
RUN CGO_ENABLED=0 go build -ldflags="-w -s -X main.gitVersion=$(git describe --always) -X main.gitAuthorDate=$(git log -1 --format=%aI) -X main.buildDate=$(date +%Y-%m-%dT%H:%M:%S%z)"


FROM node:22.23.5-alpine@sha256:4e5e4d771c83a7427bf92fa7706b43a3bb0e0374ff2583319a4af2e46e05e694 AS webbuilder
RUN apk --no-cache add git
RUN corepack enable
RUN corepack prepare yarn@3.4.1 --activate
WORKDIR /build
COPY ./web/package.json .
COPY ./web/yarn.lock .
COPY ./web .
RUN yarn install

COPY .git/ .git/
RUN GIT_VERSION=$(git describe --always) GIT_AUTHOR_DATE=$(git log -1 --format=%aI) BUILD_DATE=$(date +%Y-%m-%dT%H:%M:%S%z) yarn build

FROM alpine:3.25.0@sha256:69447917796609cfd4bc55d0e4989e311549510ca3c5ee4eb768e25dce5f78bc
RUN apk --no-cache add ca-certificates
WORKDIR /app
COPY --from=gobuilder /src/github.com/florianloch/cassette/cassette .
COPY --from=webbuilder /build/dist ./web/dist
CMD ["./cassette"]
