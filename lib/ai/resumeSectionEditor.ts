/**
 * Resume Section Editor Module
 * 
 * Provides targeted rewriting of individual resume sections.
 * Uses the resume-aware chat context to keep edits truthful and aligned with job requirements.
 * Supports editing: summary, skills, and experience sections.
 */

import { ResumeSection } from '../types/resumeSections';
import { resumeAwareChat } from './resumeChat';
import { ResumeChatContext } from './resumeChat';

/**
 * Rewrites a specific section of the resume.
 * 
 * Each section has tailored instructions to ensure appropriate edits:
 * - Summary: align with job, stay concise, be ATS-friendly
 * - Skills: reorder by relevance, use only existing skills
 * - Experience: reframe existing work, use strong verbs, don't invent metrics
 * 
 * @param section - The resume section to edit
 * @param context - Full resume and job context for informed editing
 * @returns Rewritten section content
 */
export async function editResumeSection(
  section: ResumeSection,
  context: ResumeChatContext
) {
  let instruction = '';

  switch (section) {
    case 'summary':
      instruction = `
Rewrite the RESUME SUMMARY.

Rules:
- Align with the job title and required skills
- Do NOT invent experience
- Keep it concise and ATS-friendly
`;
      break;

    case 'skills':
      instruction = `
Rewrite the SKILLS section.

Rules:
- Use ONLY existing skills
- Reorder by relevance to the job
- Return bullet points
`;
      break;

    case 'experience':
      instruction = `
Rewrite the EXPERIENCE section.

Rules:
- Reframe existing experience only
- Use strong action verbs
- Do NOT invent metrics or responsibilities
`;
      break;

    default:
      throw new Error(`Unsupported section: ${section}`);
  }

  return resumeAwareChat(context, instruction);
}
