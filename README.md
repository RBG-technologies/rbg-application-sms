# RBG Institute Student Management System

A multi-user enterprise student management web application designed for educational and professional training institutes.

---

## 1. Project Structure

```
Application/
├── .gitignore
├── .env.example
├── README.md
├── backend/                                # Spring Boot 3.3 Backend (Java 21)
│   ├── pom.xml
│   └── src/
│       ├── main/
│       │   ├── java/com/rbg/institute/
│       │   │   ├── entity/                # 22 JPA Entities with 3NF mappings
│       │   │   ├── enums/                 # Java status & mode enums
│       │   │   ├── repository/            # 22 Spring Data JPA repositories
│       │   │   └── RbgInstituteApplication.java
│       │   └── resources/
│       │       ├── application.yml        # Base configuration & Flyway settings
│       │       ├── application-dev.yml    # Development profile (rbg_technologies DB)
│       │       ├── application-prod.yml   # Production profile (env-driven secrets)
│       │       └── db/migration/          # Flyway migration scripts (V1 through V14)
│       └── test/                          # Database connection & constraint integration tests
├── frontend/                               # React 18 + TypeScript + Material UI (Vite)
│   ├── package.json
│   ├── tsconfig.json
│   ├── vite.config.ts
│   └── src/
├── database/
│   ├── schema.sql                         # Standalone relational schema script
│   └── seed.sql                           # Seed reference data
├── documentation/
│   ├── architecture.md                    # System architecture blueprint
│   └── database-design.md                 # ER model, indexing strategy, constraint rules
└── deployment/
    └── docker-compose.yml                 # Local MySQL 8 Docker setup
```

---

## 2. Environment Variables

Configure environment variables in `.env` or system environment:

| Variable | Default Value | Description |
| :--- | :--- | :--- |
| `DB_HOST` | `localhost` | MySQL host |
| `DB_PORT` | `3306` | MySQL port |
| `DB_NAME` | `rbg_technologies` | Database name |
| `DB_USERNAME` | `root` | Database username |
| `DB_PASSWORD` | `root` | Database password |
| `SPRING_PROFILES_ACTIVE` | `dev` | Active Spring profile (`dev` or `prod`) |
| `SERVER_PORT` | `8080` | Spring Boot backend port |

---

## 3. Getting Started & Running the Project

### Option A: Local MySQL Service
Ensure MySQL is running on port `3306`:
```sql
CREATE DATABASE IF NOT EXISTS rbg_technologies CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### Option B: Docker Compose (Alternative Local Setup)
```bash
docker-compose -f deployment/docker-compose.yml up -d
```

### Running Backend with Flyway Migrations:
```bash
cd backend
mvn clean test        # Executes Flyway migrations & validates schema constraints
mvn spring-boot:run   # Starts API on http://localhost:8080/
```
*When Spring Boot starts, Flyway automatically applies pending migrations (`V1__` through `V14__`) and validates JPA entity mappings.*

### Running Frontend:
```bash
cd frontend
npm install
npm run dev
```
*Frontend runs on:* `http://localhost:3000/`

---

## 4. Verification & Testing

Execute backend integration tests:
```bash
cd backend
mvn test
```
**Tests verify:**
1. Database connectivity to `rbg_technologies`
2. Flyway migrations execution (24 application tables created)
3. Seeded roles (`SUPER_ADMIN`, `TRAINER`, `ACCOUNTS`, `PLACEMENT`, etc.) and permissions
4. Configurable system settings (`attendance.minimum_percentage = 75`, `exam.minimum_percentage = 70`)
5. Rejection of duplicate usernames, duplicate batch numbers, duplicate student codes (`RBG760001`), and duplicate attendance entries.
