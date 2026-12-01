FROM node:22-bookworm-slim AS dependencies

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM dependencies AS development
COPY --chown=node:node . .
RUN mkdir -p /app/uploads /app/public/menu/uploads && chown node:node /app && chown -R node:node /app/uploads /app/public/menu/uploads
USER node
EXPOSE 3000
CMD ["./node_modules/.bin/next", "dev", "-H", "0.0.0.0", "-p", "3000"]

FROM dependencies AS build
COPY . .
RUN npm run build

FROM node:22-bookworm-slim

ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1
WORKDIR /app
COPY --from=build --chown=node:node /app /app
RUN mkdir -p /app/uploads /app/public/menu/uploads && chown -R node:node /app/uploads /app/public/menu/uploads
USER node
EXPOSE 3000
CMD ["./node_modules/.bin/next", "start", "-H", "0.0.0.0", "-p", "3000"]
