# Multi-stage Dockerfile for RBG Institute React Frontend
# Stage 1: Build static assets
FROM node:20-alpine AS builder
WORKDIR /app

# Install dependencies using package-lock.json for reproducible builds
COPY package*.json ./
RUN npm ci

# Copy source code
COPY . .

# Set default API base URL for staging reverse proxy
ENV VITE_API_BASE_URL=/api

# Build production distribution
RUN npm run build

# Stage 2: Serve static files with Nginx
FROM nginx:1.25-alpine AS runner

# Remove default Nginx HTML files and configuration
RUN rm -rf /usr/share/nginx/html/* /etc/nginx/conf.d/default.conf

# Copy custom Nginx configuration
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copy compiled SPA bundle from builder stage
COPY --from=builder /app/dist /usr/share/nginx/html

# Expose HTTP and HTTPS ports
EXPOSE 80 443

CMD ["nginx", "-g", "daemon off;"]
