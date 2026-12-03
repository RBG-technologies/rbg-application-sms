# Multi-stage Dockerfile for RBG Institute Spring Boot Backend
# Stage 1: Build Application JAR
FROM maven:3.9.6-eclipse-temurin-21-alpine AS builder
WORKDIR /build

# Copy dependency configuration first to leverage Docker layer caching
COPY pom.xml .
RUN mvn dependency:go-offline -B || true

# Copy source tree and compile/package executable jar
COPY src ./src
RUN mvn clean package -DskipTests -B

# Stage 2: Lightweight Production Runtime Image
FROM eclipse-temurin:21-jre-alpine AS runner
WORKDIR /app

# Install curl for container health checking
RUN apk add --no-cache curl

# Create unprivileged application user and group
RUN addgroup -S appgroup && adduser -S appuser -G appgroup

# Create persistent storage directory for file uploads
RUN mkdir -p /app/uploads && chown -R appuser:appgroup /app

# Copy executable jar from builder stage
COPY --from=builder --chown=appuser:appgroup /build/target/rbg-institute-backend-*.jar /app/app.jar

# Run as non-root user
USER appuser

# Expose backend service port
EXPOSE 8080

# Configure JVM container resource awareness (tuned for 512MB+ free-tier containers)
ENV JAVA_OPTS="-XX:+UseContainerSupport -XX:MaxRAMPercentage=65.0 -Xss512k"

ENTRYPOINT ["sh", "-c", "java $JAVA_OPTS -jar /app/app.jar"]
