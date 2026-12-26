FROM --platform=$BUILDPLATFORM node:24.24.0-alpine3.25@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f AS builder

WORKDIR /usr/local/src/console

RUN corepack enable

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

COPY . .
RUN pnpm build

FROM nginxinc/nginx-unprivileged:1.30-alpine-slim@sha256:5d8bb9437d74a600ec5dbf90c035451c724dc33eac8d3a71078f6f8612c345f6 AS runtime

COPY deploy/image/nginx.conf /etc/nginx/conf.d/default.conf
COPY deploy/image/serve.sh /usr/local/bin/serve
COPY --from=builder /usr/local/src/console/dist /usr/share/nginx/html

USER 101:101

EXPOSE 8080

ENTRYPOINT ["serve"]
CMD []
