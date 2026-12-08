# Built from projects/nx-workspace after `nx run docs-md:build-editable`. The
# notes never enter the image: they arrive through the /notes bind mount, and
# the server writes edits straight back to it.
FROM node:24-bookworm-slim

ENV NODE_ENV=production \
    PORT=3000 \
    HOST=0.0.0.0 \
    NOTES_DIR=/notes \
    CLIENT_DIR=/app/client \
    SNAPSHOT_SCRIPT=/app/build-docs-snapshot.mjs

WORKDIR /app
COPY dist/docs-md-local ./client
COPY scripts/build-docs-snapshot.mjs ./build-docs-snapshot.mjs
COPY apps/ui/docs-md/local/server.mjs ./server.mjs

RUN mkdir -p /notes && chown node:node /notes

USER node

EXPOSE 3000

CMD ["node", "server.mjs"]
