# Stage 1: Build
FROM node:20-alpine AS builder

WORKDIR /app

# Copy dependency configs
COPY package*.json ./
COPY prisma ./prisma/

# Install dependencies
RUN npm ci

# Copy application source code
COPY . .

# Generate Prisma client and build application
RUN npx prisma generate
RUN npm run build

# Stage 2: Runner
FROM node:20-alpine AS runner

WORKDIR /app

# Copy dependency configs
COPY package*.json ./
COPY prisma ./prisma/

# Install only production dependencies
RUN npm ci --only=production

# Re-generate Prisma Client inside runner context to ensure compatibility
RUN npx prisma generate

# Copy built resources from builder
COPY --from=builder /app/dist ./dist

# Set env variables
ENV NODE_ENV=production

EXPOSE 3001

CMD ["node", "dist/main"]
