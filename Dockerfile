FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production PORT=4173 HOST=0.0.0.0 TRUTHLAYER_DB=/app/data/truthlayer.sqlite
COPY --from=build /app/package*.json ./
RUN npm ci --omit=dev
COPY --from=build /app/dist ./dist
COPY --from=build /app/server ./server
RUN mkdir -p /app/data && chown -R node:node /app/data
USER node
EXPOSE 4173
CMD ["node","server/start.mjs"]
