FROM node:22-alpine AS source
WORKDIR /app
ENV HUSKY=0
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm fetch
COPY . .

FROM source AS build
RUN pnpm install --offline --frozen-lockfile
RUN pnpm build

FROM source AS dependencies
RUN pnpm install --offline --frozen-lockfile --prod --ignore-scripts --filter @dartsapp/api

FROM node:22-alpine
LABEL app=dartsapp
WORKDIR /app/apps/api
ENV NODE_ENV=production WEB_DIR=/app/web
COPY --from=dependencies /app/node_modules /app/node_modules
COPY --from=dependencies /app/apps/api/node_modules ./node_modules
COPY --from=build /app/apps/api/package.json ./
COPY --from=build /app/apps/api/dist ./dist
COPY --from=build /app/apps/web/dist /app/web
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s CMD wget -qO- http://127.0.0.1:3000/health || exit 1
CMD ["node", "dist/server.js"]
