FROM node:22-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY bot.js data.js words.js srs.js webapp.js ./
COPY web ./web
EXPOSE 8080
ENV NODE_ENV=production
CMD ["node", "bot.js"]
