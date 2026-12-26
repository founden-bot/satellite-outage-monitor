FROM node:22-alpine
WORKDIR /app
COPY package.json ./
COPY bin ./bin
RUN chmod +x /app/bin/starport-mcp.mjs /app/bin/satmon.mjs
ENV NODE_ENV=production
ENTRYPOINT ["node", "/app/bin/starport-mcp.mjs"]
