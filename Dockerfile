FROM node:20-slim

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci

# Copy source code
COPY . .

# Push database schema
RUN npx drizzle-kit push

# Seed student data
RUN node seed.cjs

# Build the app
RUN npm run build

# Expose port
EXPOSE 5000

# Start production server
ENV NODE_ENV=production
CMD ["node", "dist/index.cjs"]
