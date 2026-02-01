/**
 * Resume Analysis Type Definition
 * 
 * Represents the structured output from AI analysis of a resume.
 * Contains extracted metadata, skills, experience, and projects.
 */

export type ResumeAnalysis = {
  /** Brief professional summary extracted from the resume */
  summary: string;
  
  /** List of technical and professional skills */
  skills: string[];
  
  /** Job roles/titles held */
  roles: string[];
  
  /** Inferred seniority level based on experience and titles */
  seniority: 'junior' | 'mid' | 'senior' | 'lead' | 'unknown';
  
  /** Total years of professional experience */
  experience_years: number | null;
  
  /** Education details (degree, school, field) */
  education: string | null;

  /** Detailed work experiences broken down by role and company */
  experienceDescriptions: {
    role: string;
    company?: string | null;
    startDate?: string | null;
    endDate?: string | null;
    /** Bullet points describing responsibilities and achievements */
    description: string[];
  }[];

  /** Projects section highlighting relevant work */
  projects: {
    name: string;
    /** Bullet points describing project details */
    description: string[];
    link?: string | null;
  }[];
};
