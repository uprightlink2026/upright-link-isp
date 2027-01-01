FROM node:22-alpine

WORKDIR /app

COPY package.json ./
RUN npm install --include=dev --no-audit --no-fund

COPY index.html vite.config.ts tsconfig.json tailwind.config.js postcss.config.js ./
COPY public ./public
COPY src ./src
COPY server ./server
RUN mkdir -p data

RUN npm run build

ENV NODE_ENV=production
ENV PORT=3000
EXPOSE 3000

CMD ["node", "server/index.mjs"]
