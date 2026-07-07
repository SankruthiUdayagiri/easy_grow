# Multi-stage Dockerfile for Next.js App Router Frontend
FROM node:20-alpine AS builder

WORKDIR /usr/src/app

COPY package*.json ./
RUN npm ci

COPY . .

# Set environment variables for production compile
ENV NEXT_PUBLIC_API_URL=http://localhost:5000
RUN npm run build

# Production stage
FROM node:20-alpine AS runner

WORKDIR /usr/src/app

COPY package*.json ./
RUN npm ci --only=production

COPY --from=builder /usr/src/app/public ./public
COPY --from=builder /usr/src/app/.next ./.next
COPY --from=builder /usr/src/app/node_modules ./node_modules

ENV PORT=3000
EXPOSE 3000

CMD ["node_modules/.bin/next", "start"]
