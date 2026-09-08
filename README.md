# RBG Institute Student Management System

A multi-user enterprise student management web application designed for educational and professional training institutes.

---

## 1. Project Structure

```
Application/
├── .gitignore
├── .env.example
├── README.md
├── backend/
│   ├── pom.xml
│   └── src/
│       ├── main/
│       │   ├── java/com/rbg/institute/
│       │   │   └── RbgInstituteApplication.java
│       │   └── resources/
│       │       ├── application.yml
│       │       ├── application-dev.yml
│       │       └── application-prod.yml
│       └── test/
├── frontend/
│   ├── package.json
│   ├── tsconfig.json
│   ├── tsconfig.node.json
│   ├── vite.config.ts
│   ├── index.html
│   ├── .env.example
│   ├── .env
│   └── src/
│       ├── App.tsx
│       ├── main.tsx
│       └── index.css
├── database/
│   ├── schema.sql
│   └── seed.sql
├── documentation/
│   ├── architecture.md
│   └── database-design.md
├── testing/
└── deployment/
```

---

## 2. Prerequisites & Installed Tooling

- **Java Development Kit (JDK)**: 21 LTS (Verified: `jdk-21.0.11`)
- **Build Tool**: Apache Maven 3.8+ (Verified: `3.8.6`)
- **Runtime Environment**: Node.js v20+ (Verified: `v24.13.0` / npm `11.8.0`)
- **Database**: MySQL Server 5.7+ / 8.0+ (Verified: Running service `MySQL57`)
- **Version Control**: Git (Verified: `2.43.0`)

---

## 3. Getting Started & Running the Project

### Step 1: Database Initialization
Open MySQL client / MySQL Workbench / PowerShell:
```bash
mysql -u root -p < database/schema.sql
mysql -u root -p < database/seed.sql
```
*(Or execute `database/schema.sql` and `database/seed.sql` in MySQL Workbench connected to `localhost:3306`).*

### Step 2: Running the Spring Boot Backend
Navigate to the `backend/` directory:
```bash
cd backend
mvn clean compile
mvn spring-boot:run
```
The REST API will be available at: `http://localhost:8080/`

### Step 3: Running the React Frontend
Navigate to the `frontend/` directory in another terminal:
```bash
cd frontend
npm install
npm run dev
```
The frontend application will be running at: `http://localhost:3000/`

---

## 4. Default Seed Accounts

All seed users have default password: `Admin@123`

| Username | Role | Primary Responsibility |
| :--- | :--- | :--- |
| `admin` | `SUPER_ADMIN` | Institute configuration, system settings, staff management |
| `john` | `TRAINER` | Batch schedules, daily attendance, exams, assessments |
| `priya` | `ACCOUNTS` | Fee collections, concessions, receipts, dues |
| `rahul` | `PLACEMENT` | Hiring companies, drives, interview tracking, offers |
