FROM node:22-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY bot.js data.js ./
ENV NODE_ENV=production
CMD ["node", "bot.js"]
