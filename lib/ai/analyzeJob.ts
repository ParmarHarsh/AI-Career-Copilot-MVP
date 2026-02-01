/**
 * Job Analysis Module
 * 
 * Uses Azure OpenAI (GPT) to extract structured information from job descriptions.
 * Produces a JobAnalysis object with title, skills, seniority, and responsibilities.
 * Mirrors the resume analysis pattern for consistent data models.
 */

import { azureOpenAIChat } from './azureClient';

/**
 * Represents structured information extracted from a job description.
 */
export type JobAnalysis = {
  /** Job title */
  title: string;
  
  /** Brief summary of the role */
  summary: string;
  
  /** Required or preferred technical and professional skills */
  skills: string[];
  
  /** Key responsibilities and accountabilities */
  responsibilities: string[];
  
  /** Inferred seniority level required for the role */
  seniority: 'junior' | 'mid' | 'senior' | 'lead' | 'unknown';
  
  /** Minimum years of experience requested */
  experience_years: number | null;
  
  /** Education requirements (degree, field, etc.) */
  education: string | null;
};

/**
 * Analyzes raw job description text and extracts structured information.
 * 
 * Uses GPT with JSON mode for consistent output.
 * Low temperature (0.2) ensures factual extraction.
 * 
 * @param rawText - Plain text of a job description
 * @returns Structured JobAnalysis object
 * @throws Error if OpenAI API fails or response cannot be parsed as JSON
 */
export async function analyzeJob(
  rawText: string
): Promise<JobAnalysis> {
  const systemPrompt = `
You are an expert technical recruiter and job description analyst.
Extract structured information from job descriptions.
Return ONLY valid JSON that matches the schema.
`;

  const userPrompt = `
Analyze the job description below and return JSON using this schema:

{
  "title": string,
  "summary": string,
  "skills": string[],
  "responsibilities": string[],
  "seniority": "junior" | "mid" | "senior" | "lead" | "unknown",
  "experience_years": number | null,
  "education": string | null
}

Rules:
- Normalize skills (e.g., JS → JavaScript)
- Infer seniority from responsibilities and experience
- Use null or "unknown" if missing
- Return ONLY JSON

Job description text:
"""
${rawText}
"""
`;

  const response = await azureOpenAIChat.chat.completions.create({
    model: process.env.AZURE_OPENAI_DEPLOYMENT!,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
    temperature: 0.2,
    response_format: { type: 'json_object' },
  });

  const content = response.choices[0].message.content;

  if (!content) {
    throw new Error('Empty response from OpenAI');
  }

  try {
    return JSON.parse(content);
  } catch {
    throw new Error('Failed to parse OpenAI JSON response');
  }
}
