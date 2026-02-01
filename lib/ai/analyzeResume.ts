/**
 * Resume Analysis Module
 * 
 * Uses Azure OpenAI (GPT) to extract structured information from raw resume text.
 * Produces a ResumeAnalysis object with skills, experience, seniority, and projects.
 * This is a core pipeline step that enables all downstream features.
 */

import { azureOpenAIChat } from './azureClient';
import { ResumeAnalysis } from '../types/resumeAnalysis';

/**
 * Analyzes raw resume text and extracts structured information.
 * 
 * Uses GPT with JSON mode to ensure consistent, valid output.
 * Low temperature (0.2) ensures factual extraction rather than creative rewriting.
 * 
 * @param rawText - Plain text extracted from a resume PDF
 * @returns Structured ResumeAnalysis object with skills, experience, and metadata
 * @throws Error if OpenAI API fails or response cannot be parsed as JSON
 */
export async function analyzeResume(
  rawText: string
): Promise<ResumeAnalysis> {
  const systemPrompt = `
You are an expert technical recruiter and resume analyst.
Extract structured information from resumes.
Return ONLY valid JSON that matches the schema.
`;

  const userPrompt = `
Analyze the resume text below and return JSON using this schema:

{
  "summary": string,
  "skills": string[],
  "roles": string[],
  "seniority": "junior" | "mid" | "senior" | "lead" | "unknown",
  "experience_years": number | null,
  "education": string | null,
  "experienceDescriptions": [
    {
      "role": string,
      "company": string | null,
      "startDate": string | null,
      "endDate": string | null,
      "description": string[]
    }
  ],
  "projects": [
    {
      "name": string,
      "description": string[],
      "link": string | null
    }
  ]
}

Rules:
- Normalize skills (e.g., JS → JavaScript)
- Infer seniority from roles and experience
- Extract full experience and project descriptions as arrays of bullet points
- Use null or "unknown" if missing
- Return ONLY JSON

Resume text:
"""
${rawText}
"""
`;

  const response = await azureOpenAIChat.chat.completions.create({
    model: process.env.AZURE_OPENAI_DEPLOYMENT!, // GPT chat deployment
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
    return JSON.parse(content) as ResumeAnalysis;
  } catch (err) {
    console.error('Failed to parse JSON:', err);
    throw new Error('Failed to parse OpenAI JSON response');
  }
}
