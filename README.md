# AI Career Copilot

## Project Overview

AI Career Copilot is a backend system designed to help job candidates optimize their resumes for specific opportunities through AI-driven analysis and personalization. The system processes candidate resumes and target job descriptions, compares them structurally and semantically, identifies gaps, and generates tailored resume versions to improve interview chances.

The core problem it addresses is that candidates often submit generic resumes that fail to effectively communicate fit for specific roles, reducing their competitiveness. The system acts as an intelligent career advisor, automating resume optimization at scale while maintaining truthfulness to the original content.

## Features

- **Resume Upload & Analysis**: Accepts PDF resumes, extracts text, and analyzes them to identify skills, experience, seniority, education, and projects.
- **Job Description Analysis**: Processes job postings to extract required skills, responsibilities, seniority, and experience requirements.
- **Gap Analysis**: Compares resumes against job requirements to identify missing skills, experience deficits, and seniority mismatches, providing a fit score.
- **Resume Tailoring**: Rewrites entire resume sections (summary, skills, experience, projects) in different styles: ATS-optimized, concise, or impact-focused.
- **Section Editing**: Allows targeted editing of individual resume sections with AI guidance.
- **Job Matching**: Finds best-fit job opportunities from a pool based on semantic similarity and skill overlap.
- **Conversational Q&A**: Provides AI-powered chat functionality to answer questions about resume-job fit using full context.

## Tech Stack

### Languages
- TypeScript

### Frameworks / Libraries
- Next.js 16 (React framework for API routes and basic UI)
- React 19 (for minimal frontend components)
- Tailwind CSS (for styling)

### Tools / Platforms
- Azure OpenAI (GPT for text analysis and generation, embeddings for semantic matching)
- Supabase (PostgreSQL database with admin client for data persistence)

### Databases / APIs
- Supabase PostgreSQL (stores resumes, jobs, analysis results, and gap computations)
- Azure OpenAI API (for AI analysis and embeddings)

## Project Architecture / Workflow

The system operates through three main layers:

### 1. Data Ingestion & Persistence
- Candidates upload PDF resumes via a simple web interface
- PDFs are parsed to plain text using pdf-parse
- Raw text and all downstream artifacts (analysis, embeddings) are stored in Supabase PostgreSQL

### 2. AI Analysis & Processing
- **Structured Extraction**: Azure OpenAI GPT analyzes resumes and job descriptions to extract skills, experience, seniority, education, and responsibilities
- **Semantic Embedding**: Vector embeddings are generated for both resumes and jobs using Azure OpenAI's embedding model for similarity scoring
- **Gap Computation**: A local algorithm compares resume and job data to identify missing skills, experience gaps, and seniority mismatches
- **Intelligent Rewriting**: GPT rewrites resume sections in context-aware ways, using full resume and job data to ensure relevance

### 3. User-Facing APIs
- **Resume Upload & Analysis**: Ingests and analyzes resumes
- **Job Analysis**: Extracts structure from job descriptions
- **Gap Analysis**: Compares resume to job, computes fit score, generates improvement suggestions
- **Full Resume Tailoring**: Rewrites entire resume for a specific job in chosen style
- **Section Editing**: Edits individual sections with AI guidance
- **Job Matching**: Finds best-fit jobs for a resume using semantic and skill-based scoring
- **Conversational Q&A**: Answers questions about resume-job fit using contextual AI

## Setup & Installation

### Prerequisites
- Node.js (version compatible with Next.js 16)
- npm or yarn
- Azure OpenAI account with deployed GPT and embedding models
- Supabase project with PostgreSQL database

### Installation Steps
1. Clone the repository
2. Install dependencies: `npm install`
3. Set up environment variables in a `.env.local` file:
   - `NEXT_PUBLIC_SUPABASE_URL`: Your Supabase project URL
   - `SUPABASE_SERVICE_ROLE_KEY`: Supabase service role key
   - `AZURE_OPENAI_ENDPOINT`: Azure OpenAI endpoint URL
   - `AZURE_OPENAI_API_KEY`: Azure OpenAI API key
   - `AZURE_OPENAI_DEPLOYMENT`: GPT deployment name
   - `AZURE_OPENAI_EMBEDDING_DEPLOYMENT`: Embedding deployment name
   - `AZURE_OPENAI_API_VERSION`: API version (e.g., "2024-02-15-preview")
4. Run the development server: `npm run dev`

### How to Run the Project Locally
- Start the development server: `npm run dev`
- Access the basic UI at `http://localhost:3000` for resume upload
- Use API endpoints directly (e.g., via curl or Postman) for full functionality:
  - `POST /api/resume/upload` - Upload PDF resume
  - `POST /api/resume/analyze` - Analyze uploaded resume
  - `POST /api/job/analyze` - Analyze job description
  - `POST /api/resume/gaps` - Compute resume-job gaps
  - `POST /api/resume/tailor` - Tailor resume for job

## Usage

1. **Upload Resume**: Send a POST request to `/api/resume/upload` with a PDF file and user ID
2. **Analyze Resume**: Call `/api/resume/analyze` with the resume ID to extract structured data
3. **Analyze Job**: Submit job description text to `/api/job/analyze` to extract requirements
4. **Gap Analysis**: Compare resume and job via `/api/resume/gaps` to get missing skills and fit score
5. **Tailor Resume**: Use `/api/resume/tailor` with resume ID, job ID, and mode to get rewritten sections
6. **Job Matching**: Call `/api/match/resume-to-jobs` to find best-fit jobs for a resume
7. **Chat**: Use `/api/chat/resume` for conversational Q&A about resume-job fit

## Key Learnings / Concepts Demonstrated

- **AI-Powered Text Analysis**: Integration of large language models for structured data extraction from unstructured text
- **Semantic Similarity**: Use of vector embeddings for measuring document similarity beyond keyword matching
- **API-First Architecture**: Building comprehensive REST APIs with clear data flows and error handling
- **Database Design**: Structuring relational data for complex many-to-many relationships (resumes to jobs)
- **Resume Optimization**: Understanding ATS systems, keyword optimization, and impact-focused writing
- **Type-Safe Development**: Extensive use of TypeScript for API contracts and data validation
- **External API Integration**: Managing authentication and error handling for cloud AI services