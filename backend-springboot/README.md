# THE FABRI — Spring Boot 3 Enterprise API

This is the Spring Boot 3 enterprise REST API backend for **THE FABRI** digital creative agency.

## Features
- **RESTful Endpoints**:
  - `POST /api/inquiries`: Submit project briefs and inquiries.
  - `GET /api/inquiries`: Fetch inquiries (admin).
  - `GET /api/portfolio`: Query portfolio case studies and categories.
  - `POST /api/chat`: Studio AI Assistant query processing.
  - `GET /api/health`: Health monitoring endpoint.
- **Resilient Data Layer**: Supports Spring Data MongoDB with in-memory thread-safe fallback if MongoDB is not present.
- **Cross-Origin Resource Sharing (CORS)** enabled for frontend integration.

## Run with Maven
```bash
mvn clean spring-boot:run
```

## Build Jar
```bash
mvn clean package -DskipTests
java -jar target/the-fabri-backend-1.0.0.jar
```

## Docker Build
```bash
docker build -t the-fabri-springboot .
docker run -p 8080:8080 the-fabri-springboot
```
