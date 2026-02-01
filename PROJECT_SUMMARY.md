# AI Career Copilot: System Design & Architecture

## Overview

AI Career Copilot is a backend system that empowers job candidates to optimize their resumes for specific opportunities using AI-driven analysis and personalization. The system reads a candidate's resume and a target job description, compares them structurally and semantically, identifies misalignments, and generates tailored versions of the resume to maximize interview chances.

The core problem it solves: candidates often send generic resumes that don't effectively communicate fit for specific roles, wasting opportunity and making recruiters' jobs harder. The system acts as an intelligent career advisor, automing resume optimization at scale.

## Core Idea & Value Proposition

The system is built around a single, powerful concept: **structured analysis plus intelligent rewriting**. 

### What It Does
- Extracts job requirements and candidate strengths into comparable, structured formats
- Identifies specific gaps (missing skills, experience mismatches, seniority misalignments)
- Rewrites resume sections in different styles (ATS-optimized, concise, impact-focused) to emphasize relevant experience
- Matches candidates to opportunities by semantic similarity and skill overlap
- Provides conversational guidance through a resume-aware AI chat interface

### What It Deliberately Does NOT Do
- Invent or exaggerate experience (all rewrites stay truthful to the original resume)
- Add fake skills or responsibilities
- Suggest changing core professional identity
- Provide broader career coaching beyond immediate resume optimization
- Support non-English resumes or specialized domains beyond standard tech roles
- Store personal data long-term or create user profiles beyond session needs

The design is conservative: the system operates within the boundaries of actual resume content, reframing and reordering rather than fabricating.

## High-Level Architecture

The system has three main layers:

### 1. Data Ingestion & Persistence
- **PDF Upload**: Candidates upload resumes as PDFs
- **Text Extraction**: PDFs are parsed to plain text
- **Storage**: Raw text and all downstream artifacts (analysis, embeddings) are stored in Supabase PostgreSQL

### 2. AI Analysis & Processing
- **Structured Extraction**: Azure OpenAI GPT analyzes resumes and job descriptions, extracting skills, experience, seniority, education
- **Semantic Embedding**: Vector embeddings are generated for both resumes and jobs for similarity matching
- **Gap Computation**: A local (non-AI) algorithm compares resume and job to identify missing skills, experience deficits, and seniority gaps
- **Intelligent Rewriting**: GPT rewrites resume sections in context-aware ways, using full resume and job data to ensure relevance

### 3. User-Facing APIs
- **Resume Upload & Analysis**: Ingest and analyze resumes
- **Job Analysis**: Extract structure from job descriptions
- **Gap Analysis**: Compare resume to job, compute fit score, generate improvement suggestions
- **Full Resume Tailoring**: Rewrite entire resume for a specific job in chosen style
- **Section Editing**: Edit individual sections (summary, skills, experience) with AI guidance
- **Job Matching**: Find best-fit jobs from a pool for a candidate's resume
- **Conversational Q&A**: Answer questions about resume-job fit using full context

## Detailed Data & Control Flows

### The Resume Analysis Pipeline

```
Resume PDF
    ↓
[Upload API] → Parse PDF → Extract plain text → Validate (min length)
    ↓
[Supabase: raw_text stored]
    ↓
[Analyze API] → Azure GPT: Extract structure
    ↓
ResumeAnalysis object:
  - summary, skills, roles, seniority, experience_years, education
  - experienceDescriptions (detailed work experience with bullets)
  - projects (portfolio items with descriptions)
    ↓
[Supabase: analysis stored]
    ↓
[Embedding API] → Azure embedding model → Vector 1536-dim
    ↓
[Supabase: embedding stored]
```

### The Resume-to-Job Matching Flow

```
Given: resumeId, jobId

[Gaps API]:
  1. Fetch resume analysis + raw_text
  2. Fetch job analysis + raw_text
  3. Local gap analysis: Compare skills, compute experience gap, seniority mismatch
  4. AI suggestions: Ask GPT for improvement recommendations
  5. Compute fit_score = (job_skills - missing_skills) / job_skills
  6. Persist to resume_job_gaps table

[Tailor API]:
  1. Fetch resume, job, gap analysis
  2. For each resume section (summary, skills, experience, projects):
     - Call GPT with full context (resume + job + gaps)
     - GPT rewrites section in chosen mode (ats_optimized, concise, impact)
     - Maintain markdown formatting
  3. Return tailored summary, skills, and formatted experience/projects

[Chat API]:
  1. Fetch resume, job, gap analysis
  2. Build ResumeChatContext: all data formatted as text
  3. Pass to GPT with user question, full context as assistant message
  4. GPT answers using factual resume data only
  5. Return answer

[Rewrite Section API]:
  1. Fetch resume, job, gaps
  2. Apply mode-specific rewriting (shorten, ats_optimized, impact_focused, etc.)
  3. Return rewritten section

[Job Matching API]:
  1. Fetch resume + embedding
  2. Fetch all jobs with embeddings
  3. For each job:
     - Compute semantic similarity (cosine distance between embeddings) → semanticScore (0-1)
     - Compute skill overlap → skillScore (matched_skills / job_skills)
     - Fit score = 0.6 * semanticScore + 0.4 * skillScore
  4. Sort jobs by fitScore descending
  5. Return ranked list with matched skills for each job
```

## Key Data Models / Types

### ResumeAnalysis
```typescript
{
  summary: string                          // Professional summary
  skills: string[]                         // Normalized skill list
  roles: string[]                          // Job titles held
  seniority: 'junior'|'mid'|'senior'|'lead'|'unknown'
  experience_years: number | null          // Total years
  education: string | null                 // Degree and field
  experienceDescriptions: {                // Detailed work history
    role: string
    company?: string | null
    startDate?: string | null
    endDate?: string | null
    description: string[]                  // Bullet points
  }[]
  projects: {                              // Portfolio items
    name: string
    description: string[]                  // Bullet points
    link?: string | null
  }[]
}
```

### JobAnalysis
```typescript
{
  title: string
  summary: string                          // Role overview
  skills: string[]                         // Required skills
  responsibilities: string[]               // Key accountabilities
  seniority: 'junior'|'mid'|'senior'|'lead'|'unknown'
  experience_years: number | null          // Required experience
  education: string | null                 // Required education
}
```

### ResumeChatContext
```typescript
{
  resumeSummary: string
  resumeSkills: string[]
  resumeExperience: string[]               // Text-formatted experience lines
  resumeProjects: string[]                 // Text-formatted project lines
  jobTitle: string
  jobSkills: string[]
  missingSkills: string[]                  // From gap analysis
  fitScore: number                         // 0-1 score
}
```

### ResumeJobGaps (Database)
```typescript
{
  resume_id: string
  job_id: string
  missing_skills: string[]                 // Skills in job but not resume
  experience_gap: number                   // Years needed to catch up
  seniority_mismatch: { resume, job } | null
  fit_score: number                        // Overall match quality
  suggestions: string                      // AI-generated text suggestions
}
```

## External Services & Integrations

### Azure OpenAI
- **Chat Deployment (GPT)**: Used for all analysis and rewriting tasks
  - Resume analysis: Extracts structure from raw text into ResumeAnalysis
  - Job analysis: Extracts structure from job description into JobAnalysis
  - Suggestions: Generates improvement recommendations based on gaps
  - Resume rewriting: Rewrites sections in different modes
  - Conversational Q&A: Answers questions using full context

- **Embedding Deployment**: Generates vector embeddings
  - Resume embeddings: Semantic vectors for resume text
  - Job embeddings: Semantic vectors for job description
  - Used for semantic similarity scoring in job matching

- **Model Configuration**: Accessed via environment variables
  - `AZURE_OPENAI_ENDPOINT`: Base URL for Azure OpenAI service
  - `AZURE_OPENAI_API_KEY`: Authentication key
  - `AZURE_OPENAI_DEPLOYMENT`: Chat model deployment name
  - `AZURE_OPENAI_EMBEDDING_DEPLOYMENT`: Embedding model deployment name
  - `AZURE_OPENAI_API_VERSION`: API version (e.g., "2024-02-15-preview")

### Supabase PostgreSQL
- **Resumes Table**: Stores user resumes with raw_text, analysis, and embedding
- **Jobs Table**: Stores job descriptions with raw_text, analysis, and embedding
- **ResumeJobGaps Table**: Stores computed gap analysis and fit scores
- **Authentication**: Service role key for admin-level database access

### External Libraries
- **pdf-parse**: Extracts text from PDF files (npm package)
- **formidable**: Parses multipart form data for file uploads
- **openai**: Official Azure OpenAI SDK for TypeScript
- **@supabase/supabase-js**: Supabase client library

## Assumptions, Constraints, and Known Limitations

### Technical Assumptions
- Resumes are provided as PDF files with extractable text (not scanned images)
- Candidate profiles are not persistent; each session is independent
- Resume-job comparisons are stateless (no learning across pairs)
- Azure OpenAI and Supabase connectivity is available
- All text is in English

### Design Constraints
- **Truthfulness Constraint**: AI is explicitly instructed to never invent experience, roles, companies, or skills. Rewrites only reframe and reorder existing content.
- **Single-Candidate Model**: System compares one resume to one job at a time; no bulk optimization or comparative ranking across candidates.
- **Context Window Limits**: Large resumes or job descriptions may exceed Azure GPT token limits, requiring truncation.
- **Semantic Scope**: Embeddings capture semantic similarity but not domain-specific expertise or role fit beyond what GPT can infer from text.

### Known Limitations
- **Gap Analysis Precision**: The skill matching is case-insensitive string matching; no fuzzy matching or skill taxonomy (e.g., "Java" and "JavaScript" are treated as different).
- **Seniority Inference**: Seniority levels are inferred by GPT; no standardized rubric for junior vs. mid vs. senior across industries.
- **No User Profiles**: The system doesn't remember past recommendations or build personalized models.
- **ATS Optimization**: The "ats_optimized" mode is based on general best practices, not specific ATS software (Workday, Taleo, etc.).
- **Job Description Variability**: Quality of analysis depends heavily on job description quality; poorly formatted or vague descriptions yield weaker analysis.
- **Experience Reframing Limits**: The system can reorder and rephrase experience but cannot invent relevant achievements. Candidates with large skill gaps will see limited gains.

## Analysis for Improvement

### Redundancy & Overlapping Concerns

1. **Chat APIs**: Both `resumeAwareChat()` and `editResumeSection()` are wrappers around the same underlying chat function with slightly different instructions. 
   - **Consolidation Opportunity**: These could be unified into a single, parameterized chat API with instruction templates, reducing code duplication.
   - **Priority**: Low—current separation is clear and serves two distinct user flows.

2. **Rewriting Modes**: The system has multiple rewriting surfaces: full resume tailoring, section editing, and section rewriting. Each uses similar mode concepts.
   - **Overlap**: `fullResumeTailor()` rewrites all sections in a mode; `rewriteResumeSection()` rewrites one section in a mode; `editResumeSection()` is a fixed edit for one section.
   - **Clarification**: `editResumeSection()` vs. `rewriteResumeSection()` distinction is unclear—one uses context directly, the other takes currentContent as input. This could be made more explicit or consolidated.
   - **Priority**: Medium—current design is functional but introduces cognitive overhead for API consumers.

3. **AI Prompts**: Resume analysis and job analysis prompts are very similar (same structure, different context).
   - **Consolidation**: Could extract a shared prompt template, parameterize for resume vs. job, reducing maintenance burden.
   - **Priority**: Low—current duplication is minimal and changes per-module are rare.

### Components Not Central to Core Idea

1. **Frontend UI**: The only UI element (app/resume/page.tsx) is a minimal upload page. This is intentional—the system is backend-focused—but represents incomplete user experience.
   - **Status**: UI is not the core; backend is complete.

2. **Job Matching API**: While useful, job matching is a secondary feature. The core value is resume tailoring for a *known* job, not discovery.
   - **Status**: Job matching is a nice-to-have; resume tailoring for a specific job is core.

3. **Metadata Extraction Fields**: The system extracts many fields (education, projects, roles, responsibilities) that aren't used in the core tailoring flow.
   - **Status**: These are extracted but don't drive key decisions. They're useful for context but not essential.

### Opportunities for Simplification

1. **Simplify Gap Analysis**: Current gap analysis includes experienceGap, seniorityMismatch, and suggestions. For core use (resume tailoring), only missing skills are essential.
   - **Recommendation**: Keep rich gap data but prioritize missing_skills as the primary signal.
   - **Impact**: Low—current design is already focused.

2. **Standardize Embedding Usage**: Embeddings are used only for job matching (secondary feature). If job matching is deprioritized, embedding generation becomes optional.
   - **Recommendation**: If scaling, make embedding optional (flag in config), simplifying the pipeline for purely gap/tailor workflows.
   - **Impact**: Medium—could reduce latency for focused workflows.

3. **Remove Unused Fields in Context**: The `ResumeChatContext` includes all resume data; in practice, only skills, experience, and projects drive AI decisions. Summary and roles are peripheral.
   - **Recommendation**: Keep as-is for completeness; impact is minimal given context window sizes.
   - **Impact**: Low.

### Architectural Clarity

1. **API Organization**: APIs are organized by resource (resume/, job/, match/, chat/). This is clear.
   - **Status**: Good organization; no change needed.

2. **Dependency Clarity**: The system has a clear dependency tree: upload → analyze → (embedding & gaps in parallel) → tailor/chat/rewrite-section.
   - **Status**: Good; documented in code comments.

3. **Error Handling**: Error handling is basic (try-catch with error messages). For production, would benefit from structured error codes and retry logic.
   - **Recommendation**: Add error codes and consider circuit breaker for Azure OpenAI API failures.
   - **Impact**: Medium—important for reliability but not blocking for MVP.

## Next Steps

### 1. Documentation & Onboarding (Cleanup)
- Add README with setup instructions, environment variables, and example API calls
- Document database schema (resumes, jobs, resume_job_gaps tables)
- Add error codes and troubleshooting guide

### 2. Error Handling & Resilience (Hardening)
- Implement exponential backoff for Azure OpenAI API calls
- Add circuit breaker pattern for external service failures
- Add structured logging with request IDs for debugging
- Validate input payloads more strictly (size limits, encoding)

### 3. Consolidation & Clarity (Alignment)
- Clarify `editResumeSection()` vs. `rewriteResumeSection()` distinction or consolidate
- Extract prompt templates to reduce duplication
- Add integration tests for core workflows (upload → analyze → gap → tailor)

### 4. Performance & Scalability (Optional)
- Cache embeddings at the database level to avoid recomputation
- Batch gap analysis requests to reduce database queries
- Consider caching frequently-generated suggestions

### 5. Production Readiness (Before Launch)
- Implement rate limiting and quota management
- Add audit logging for data access
- Review security implications of storing full resume text
- Set data retention policies (e.g., delete gap analysis after 30 days)
- Test with diverse resume formats and job descriptions for robustness

---

**System Status**: Functionally complete, well-structured, and aligned with core value proposition. Ready for MVP testing with real candidates and job descriptions. Main opportunities are in robustness, error handling, and documentation rather than architectural changes.
