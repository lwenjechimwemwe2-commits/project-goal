FROM node:18-alpine
WORKDIR /workspace
COPY . .
WORKDIR /workspace/server
RUN npm install --production
ENV NODE_ENV=production
EXPOSE 4000
CMD ["npm","start"]
