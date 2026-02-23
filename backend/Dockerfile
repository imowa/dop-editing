FROM node:20-alpine

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --only=production

COPY . .

# Create data directory for volume mount
RUN mkdir -p /data

EXPOSE 3000

CMD ["node", "server.js"]
