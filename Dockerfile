FROM node:20-alpine
WORKDIR /app
COPY package.json server.js logo.svg ./
COPY src ./src
ENV PORT=7010
EXPOSE 7010
CMD ["node", "server.js"]
