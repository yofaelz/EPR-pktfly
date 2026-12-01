FROM node:22-alpine AS runner
WORKDIR /app
COPY package.json package-lock.json ./
COPY backend/package.json ./backend/package.json
RUN npm install --workspace backend --include-workspace-root
COPY backend ./backend
WORKDIR /app/backend
RUN npm run build
EXPOSE 3000
CMD ["node", "dist/server.js"]
