# HerbSafe – AI-Powered Herb-Drug Interaction Checker

## Project Overview

HerbSafe is a web-based application that helps users identify possible interactions between herbal medicines and conventional pharmaceutical drugs. The system uses a PostgreSQL database, a rule-based decision engine, and an AI assistant to explain verified interaction results in simple language.

> **Important:** The AI assistant **does not determine** whether a herb and drug are safe to combine. All interaction decisions come from the PostgreSQL database and the rule engine. The AI only interprets user questions and explains stored results.


# Technology Stack

| Layer     | Technology                      |
| --------- | ------------------------------- |
| Frontend  | React + Vite                    |
| Backend   | Node.js + Express               |
| Database  | PostgreSQL                      |
| AI        | Google Gemini / Groq (optional) |
| API Style | REST API                        |


# Project Structure

herbsafe/
│
├── backend/
│   ├── server.js              # Starts the Express server
│   ├── package.json
│   ├── .env                   # Local configuration (create from .env.example)
│   │
│   ├── routes/                # API endpoints
│   │     herbs.js
│   │     drugs.js
│   │     interactions.js
│   │     chat.js
│   │     auth.js
│   │
│   └── src/
│         db.js                # PostgreSQL connection
│         schema.sql           # Main database schema
│         schemaAuth.sql       # Authentication tables
│         seed.js              # Inserts starter data
│         importXlsx.js        # Imports Excel dataset
│         setupDb.js           # Creates database tables
│         setupAuthDb.js       # Creates authentication tables
│         ruleEngine.js        # Core interaction logic
│         aiAssistant.js       # AI assistant
│
├── frontend/
│      React application
│
└── README.md


# First-Time Installation

Follow these steps **only once** when setting up the project on a new computer.


## Step 1 – Install Software

Install:

* Node.js (v20 or newer)
* PostgreSQL (v14 or newer)
* Git
* VS Code (recommended)


## Step 2 – Create PostgreSQL Database

Open **pgAdmin** and create a database named:

herbsafe


## Step 3 – Create Environment File

Inside the backend folder:

```
backend/
```

Copy

```
.env.example
```

Rename it to

```
.env
```

Update the PostgreSQL connection string.

Example:

```env
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/herbsafe
```

> If your password contains special characters like `#`, URL-encode them.
>
> Example:
>
> ```
> nyUmU#5U
> ```
>
> becomes
>
> ```
> nyUmU%235U
> ```


## Step 4 – Install Backend Packages
```
cd backend (into the backend folder)
npm install
```

## Step 5 – Create Database Tables

You have two options.

### Option A (Recommended)
npm run db:setup

This automatically executes `schema.sql`.

### Option B
Run `schema.sql` manually inside pgAdmin.

## Step 6 – Insert Initial Data
Populate the database.

npm run db:seed

This inserts:
* 20 Herbs
* 30 Drugs
* 5 Severity Levels
* 10 References
* 46 Herb–Drug Interactions

## Step 7 – Create Authentication Tables
Run:
npm run db:auth

This creates the login/signup tables such as:
app_user
Without this step, user registration will fail.

## Step 8 – Import Additional Dataset (Optional)
npm run db:import

Imports the Excel spreadsheet into PostgreSQL.

## Step 9 – Start Backend
npm start

Backend URL:
http://localhost:4000

Health Check:
http://localhost:4000/api/health

## Step 10 – Start Frontend
Open another terminal.

cd frontend(into the frontend folder)
npm install
npm run dev

Frontend URL:
http://localhost:5173

# Database Scripts
| Command              | Purpose                            |
| -------------------- | ---------------------------------- |
| `npm run db:setup`   | Creates database tables            |
| `npm run db:seed`    | Inserts sample data                |
| `npm run db:auth`    | Creates authentication tables      |
| `npm run db:import`  | Imports Excel dataset              |
| `npm run db:rebuild` | Rebuilds the database from scratch |


# Backend API
| Method | Endpoint                  | Description                 |
| ------ | ------------------------- | --------------------------- |
| GET    | `/api/herbs`              | List all herbs              |
| GET    | `/api/drugs`              | List all drugs              |
| GET    | `/api/interactions/check` | Check herb-drug interaction |
| POST   | `/api/chat`               | AI assistant                |
| POST   | `/api/auth/register`      | Register user               |
| POST   | `/api/auth/login`         | User login                  |

# Development Workflow
Whenever you clone the project or move it to another computer:

### First Time
Create PostgreSQL database
↓
Configure .env
↓
npm install (backend)
↓
npm run db:setup
↓
npm run db:seed
↓
npm run db:auth
↓
npm install (frontend)
↓
npm start
↓
npm run dev


### Everyday Development
Only run:

Backend
npm start

and

Frontend
npm run dev

The database only needs rebuilding if you intentionally change the schema or want to reset the data.


# How the System Works
React Frontend
       │
       ▼
Express API
       │
       ▼
Rule Engine
       │
       ▼
PostgreSQL Database
       │
       ▼
Interaction Result
       │
       ▼
AI Assistant (Explains Result)

The rule engine determines the interaction by querying the database. The AI assistant only converts the verified result into natural language and handles conversational input.


# Troubleshooting

| Problem                              | Solution                                                                       |
| ------------------------------------ | ------------------------------------------------------------------------------ |
| `Cannot find module 'express'`       | Run `npm install` in the backend folder                                        |
| `ECONNREFUSED 5432`                  | Ensure PostgreSQL is installed and running                                     |
| `relation "app_user" does not exist` | Run `npm run db:auth`                                                          |
| `Failed to fetch herb`               | Check that the backend is running and the database has been seeded             |
| `password authentication failed`     | Verify the `DATABASE_URL` in `.env`                                            |
| AI replies fall back to stored text  | Configure a valid Gemini or Groq API key if you want AI-generated explanations |

