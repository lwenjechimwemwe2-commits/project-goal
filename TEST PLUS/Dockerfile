FROM node:20-bullseye-slim

# Create app directory
WORKDIR /usr/src/app

# Install app dependencies for server
COPY server/package.json server/package-lock.json* ./server/
RUN cd server && npm ci --no-audit --no-fund

# Copy full project
COPY . .

WORKDIR /usr/src/app/server

ENV NODE_ENV=production
ENV PORT=4000

EXPOSE 4000

CMD ["node", "index.js"]
