# VeriGenAI

**An AI-powered fact verification and explanation platform.**

VeriGenAI helps users examine factual claims by retrieving relevant
information, evaluating evidence, and presenting an assessment with
supporting sources. It combines a Next.js frontend with a FastAPI
backend, a locally hosted language model, a local retrieval-augmented
generation (RAG) knowledge base, and web search.

> **Important:** VeriGenAI is an assistive research tool, not an
> authority on truth. Its verdicts and confidence scores are generated
> by an application-level evidence assessment process. They are not
> guarantees or statistical probabilities. Always inspect the cited
> sources and their context.

## Features

-   **Claim verification:** Extracts factual claims from submitted text
    and evaluates them against retrieved evidence.
-   **Evidence retrieval:** Retrieves relevant passages from a local
    knowledge base and can use web search for external information.
-   **Evidence stance assessment:** Classifies evidence as supporting,
    contradicting, or unclear about a claim.
-   **Claim verdicts:** Distinguishes `supported`, `contradicted`,
    `mixed`, and `insufficient` outcomes.
-   **Conversational answers:** Supports explanation-oriented questions
    as well as verification requests.
-   **Source transparency:** Returns source information and identifies
    whether retrieved material came from the local knowledge base or web
    search when that information is available.
-   **User accounts and history:** Provides authentication and saved
    query-history functionality.
-   **Heuristic confidence scoring:** Produces an evidence-strength
    score. This score is not the probability that a claim is true.

## Technology Stack

  Layer                    Technologies
  ------------------------ --------------------------------------
  Frontend                 Next.js 16, React, TypeScript, Axios
  Backend                  Python, FastAPI
  Database                 MySQL, SQLAlchemy
  Local language model     Ollama (`llama3.2:latest`)
  Local retrieval          FAISS, Sentence Transformers
  External web retrieval   Tavily Search API

The language model runs locally through Ollama. Web retrieval uses
Tavily, so the application is not entirely offline and requires a
working network connection and a configured Tavily API key for that
feature. Tavily usage may be subject to its plan limits and terms.

## Architecture Overview

``` text
┌──────────────────────────────────┐
│          Next.js Frontend        │
│       Chat · Results · History   │
└─────────────────┬────────────────┘
                  │ HTTP API
                  ▼
┌──────────────────────────────────┐
│           FastAPI Backend        │
│                                  │
│  Intent Classification           │
│  Claim Extraction                │
│  Evidence Retrieval              │
│  Claim Verification              │
│  Confidence Scoring              │
│  Answer Generation               │
└───────────┬─────────────┬────────┘
            │             │
            ▼             ▼
┌──────────────────┐  ┌──────────────────┐
│ Local RAG         │  │ Tavily Web       │
│ FAISS +           │  │ Search API       │
│ Sentence          │  └──────────────────┘
│ Transformers      │
└──────────────────┘
            │
            ▼
┌──────────────────────────────────┐
│              Ollama              │
│       Local LLM: llama3.2         │
└──────────────────────────────────┘

                  │
                  ▼
┌──────────────────────────────────┐
│          MySQL Database          │
│       Users · Query History      │
└──────────────────────────────────┘
```

This is a conceptual overview. The exact request flow depends on the
request intent and evidence retrieval path.

## Repository Structure

The repository contains separate frontend and backend applications. The
backend includes modules for routes, models, services, database access,
and utilities. The frontend contains the Next.js application,
components, and shared client-side types.

``` text
VeriGenAI/
├── backend/
│   ├── app/
│   │   ├── db/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── services/
│   │   └── utils/
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── app/
│   ├── components/
│   └── src/
├── README.md
└── .gitignore
```

The tree is a high-level overview; individual files and folders may
change during development.

## Prerequisites

Install the following:

-   Python 3.13 (or a compatible Python version supported by the backend
    dependencies)
-   Node.js and npm
-   MySQL
-   Ollama
-   Git
-   A Tavily API key for web-search functionality

## Local Setup

The commands below use PowerShell on Windows. Adapt activation and path
commands for macOS or Linux.

### 1. Clone the repository

``` powershell
git clone YOUR_GITHUB_REPOSITORY_URL
cd VeriGenAI
```

Replace the repository URL with your GitHub repository URL.

### 2. Set up Ollama

Install Ollama from [ollama.com](https://ollama.com), then pull the
model configured for the application:

``` powershell
ollama pull llama3.2:latest
```

Ensure Ollama is running before using backend features that call the
local model. Ollama commonly exposes its local service at:

``` text
http://localhost:11434
```

### 3. Set up MySQL

1.  Install and start MySQL.
2.  Create the database configured for your backend.
3.  Configure the database connection using the backend's environment
    configuration.
4.  Ensure the database schema is initialized and current.

The application uses SQLAlchemy models, but changes to an existing MySQL
schema may require a database migration. Follow the migration
instructions for the current project version rather than assuming that
editing a model automatically changes an existing database.

### 4. Set up the backend

Open a terminal in the repository root:

``` powershell
cd backend
```

Create a virtual environment:

``` powershell
python -m venv venv
```

Activate it:

``` powershell
.\venv\Scripts\Activate.ps1
```

Install the backend dependencies:

``` powershell
pip install -r requirements.txt
```

Configure the backend environment variables. If the project includes an
`.env.example`, use it as a reference and create the required local
`.env` file:

``` powershell
Copy-Item .env.example .env
```

Edit `.env` with your local MySQL connection settings, Tavily API key,
and any Ollama settings required by the current application
configuration. Do not commit this file.

Start the FastAPI development server from the `backend` directory:

``` powershell
uvicorn app.main:app --reload
```

The API is expected to be available at:

``` text
http://localhost:8000
```

Interactive API documentation is available at:

``` text
http://localhost:8000/docs
```

### 5. Set up the frontend

Open a second terminal in the repository root:

``` powershell
cd frontend
```

Install dependencies:

``` powershell
npm install
```

Configure the frontend environment using the variable names expected by
the current frontend code and its example environment file, if provided.
Set the API base URL to the address of the running FastAPI backend.

Start the Next.js development server:

``` powershell
npm run dev
```

Open the local URL printed in the terminal. The default Next.js
development URL is usually:

``` text
http://localhost:3000
```

## API

The backend uses the `/api/v1` route prefix.

### Submit a question or claim

``` http
POST /api/v1/ask
Content-Type: application/json
```

Example request:

``` json
{
  "question": "What is photosynthesis?"
}
```

The response model includes the generated answer, detected intent,
confidence score, explanation of the score, extracted claims, sources,
and an overall verdict. Exact response values depend on the retrieved
evidence and current application logic.

Other backend routes support authentication, history, and dashboard
functionality. Refer to the route modules and the interactive API
documentation at `/docs` for the current endpoints and request
requirements.

## Understanding the Results

VeriGenAI uses separate fields for evidence stance, claim verdict, and
confidence.

  -----------------------------------------------------------------------
  Field                               Meaning
  ----------------------------------- -----------------------------------
  Evidence stance                     Whether an individual evidence
                                      passage `supports`, `contradicts`,
                                      or is `unclear` about a claim

  Claim verdict                       The overall assessment:
                                      `supported`, `contradicted`,
                                      `mixed`, or `insufficient`

  Confidence                          A heuristic evidence-strength
                                      score, not a probability

  Source relevance                    How relevant a retrieved result
                                      appears to the query; it is not a
                                      source-credibility score

  Source type                         Identifies local knowledge-base or
                                      web evidence when origin metadata
                                      is available
  -----------------------------------------------------------------------

A claim with insufficient evidence should not be treated as false.
Conflicting evidence should not be presented as a definitive conclusion.
Search relevance alone does not establish source reliability or factual
accuracy.

## Configuration and External Services

-   **Ollama:** Runs the configured language model locally. The model
    must be downloaded and the Ollama service must be running.
-   **Tavily:** Provides external web-search results. This feature
    requires network access and a valid API key.
-   **MySQL:** Stores application data, including user and query-history
    information.
-   **Local RAG:** Uses a local vector index and embedding model for
    knowledge-base retrieval. Initial model downloads or setup may
    require network access depending on the local cache and
    configuration.

Actual environment variable names and defaults are defined by the
current backend and frontend configuration files. Check those files and
`.env.example` rather than assuming variable names from this README.

## Security and Git Hygiene

Before committing or pushing:

-   Do not commit `.env` files or API keys.
-   Do not commit database passwords, access tokens, or private
    connection strings.
-   Keep Python virtual environments and `node_modules` out of Git.
-   Avoid committing local database dumps, model caches, generated
    indexes, logs, and private user data unless they are intentionally
    part of the project.
-   Review staged files with `git status` before committing.

## Limitations

-   Model-generated text can contain errors.
-   Claim extraction and evidence interpretation can be imperfect.
-   Web search may return incomplete, outdated, low-quality, or
    conflicting material.
-   Local knowledge-base coverage is limited to the documents included
    in that knowledge base.
-   Confidence scores are heuristic and should not be interpreted as
    calibrated probabilities.
-   VeriGenAI does not replace primary-source research or expert
    judgment.

## Project Status

VeriGenAI is an actively developed project. Its verification logic, API
contracts, frontend features, and database schema may evolve. This
README describes the current high-level design and local development
workflow; check the source configuration and route definitions for exact
implementation details.

## License

No license is specified in this repository yet. Unless a license is
added, all rights remain with the copyright holder and standard
copyright restrictions apply.
