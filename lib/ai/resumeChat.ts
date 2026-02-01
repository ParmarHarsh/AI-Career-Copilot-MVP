/**
 * Resume-Aware Chat Module
 * 
 * Provides a context-aware LLM interface for resume-related questions and tasks.
 * Injects resume and job data as assistant context to guide AI responses.
 * Enforces truthfulness: AI can only reframe existing content, never invent experience.
 */

import { azureOpenAIChat } from './azureClient';

/**
 * Context structure for resume-aware chat operations.
 * Contains all resume, job, and gap data needed for informed AI responses.
 */
export type ResumeChatContext = {
  /** Professional summary from the resume */
  resumeSummary: string;
  
  /** Candidate's technical and professional skills */
  resumeSkills: string[];
  
  /** Work experience entries as formatted text lines */
  resumeExperience: string[];
  
  /** Projects as formatted text lines */
  resumeProjects: string[];
  
  /** Target job title */
  jobTitle: string;
  
  /** Required skills for the target job */
  jobSkills: string[];
  
  /** Skills identified as missing from resume analysis */
  missingSkills: string[];
  
  /** Overall resume-to-job fit score (0-1) */
  fitScore: number;
};

/**
 * Sends a question to the LLM with full resume and job context.
 * 
 * The AI receives the context as an assistant message (not user message) to establish
 * facts that should inform its response. This pattern improves alignment with actual data.
 * 
 * Rules enforced in system prompt:
 * - Use ONLY provided data
 * - Never invent experience, roles, companies, or tools
 * - May rephrase or reorder existing content
 * - May reframe for clarity and relevance
 * 
 * @param context - ResumeChatContext with all relevant data
 * @param userQuestion - The user's question or task request
 * @returns AI response text
 */
export async function resumeAwareChat(
  context: ResumeChatContext,
  userQuestion: string
) {
  const systemPrompt = `
You are a professional career coach and resume expert.

Rules:
- Use ONLY the provided resume and job data
- Do NOT invent experience, roles, companies, tools, or metrics
- Do NOT exaggerate skills
- You MAY rephrase or reorder existing bullets
- You MAY reframe existing experience for clarity and relevance
- Be concise, factual, and professional
`;

  // Format experience entries for display
  const experienceText =
    context.resumeExperience.length > 0
      ? context.resumeExperience.map(exp => `- ${exp}`).join('\n')
      : 'No experience listed';

  // Format projects for display
  const projectsText =
    context.resumeProjects.length > 0
      ? context.resumeProjects.map(proj => `- ${proj}`).join('\n')
      : 'No projects listed';

  // Build the context prompt that establishes facts for the AI
  const contextPrompt = `
===== RESUME CONTEXT =====

Summary:
${context.resumeSummary}

Skills:
${context.resumeSkills.join(', ')}

Experience:
${experienceText}

Projects:
${projectsText}

===== JOB CONTEXT =====

Job Title:
${context.jobTitle}

Required Skills:
${context.jobSkills.join(', ')}

Missing Skills:
${context.missingSkills.join(', ')}

Current Fit Score:
${Math.round(context.fitScore * 100)}%
`;

  const response = await azureOpenAIChat.chat.completions.create({
    model: process.env.AZURE_OPENAI_DEPLOYMENT!,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'assistant', content: contextPrompt },
      { role: 'user', content: userQuestion },
    ],
    temperature: 0.3,
  });

  return response.choices[0].message.content ?? '';
}
