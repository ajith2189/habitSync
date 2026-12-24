# Stage 1: build the React frontend
FROM node:22-slim AS frontend
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# Stage 2: CAP server that also serves the built frontend
FROM node:22-slim
ENV NODE_ENV=production CDS_ENV=production PORT=4004 \
    CDS_REQUIRES_DB_CREDENTIALS_DATABASE=/data/db.sqlite
WORKDIR /app
COPY package.json package-lock.json ./
# cds-dk provides `cds deploy`, used to create the database on first start
RUN npm ci --omit=dev && npm i -g @sap/cds-dk@^10
COPY db ./db
COPY srv ./srv
COPY server.js ./
COPY --from=frontend /app/frontend/dist ./frontend/dist
VOLUME /data
EXPOSE 4004
# `cds deploy` recreates the database, so it runs only when none exists yet.
# Never run it against a database holding data; see docs/DEPLOYMENT.md for schema changes.
CMD ["sh", "-c", "[ -f \"$CDS_REQUIRES_DB_CREDENTIALS_DATABASE\" ] || cds deploy --to sqlite:$CDS_REQUIRES_DB_CREDENTIALS_DATABASE; exec npx cds-serve"]
