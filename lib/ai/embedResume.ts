/**
 * Resume Embedding Module
 * 
 * Generates vector embeddings from resume and job text using Azure OpenAI's embedding model.
 * Embeddings are stored in the database and used for semantic similarity matching.
 */

import { azureOpenAIEmbedding } from './azureClient';

/**
 * Generates a vector embedding for resume or job description text.
 * 
 * Creates a high-dimensional semantic representation suitable for similarity calculations.
 * The same embedding model is used for both resumes and jobs to ensure compatibility.
 * 
 * @param text - Plain text to embed (resume or job description)
 * @returns Array of numbers representing the semantic vector
 * @throws Error if Azure OpenAI embedding API fails
 */
export async function getResumeEmbedding(text: string): Promise<number[]> {
  const response = await azureOpenAIEmbedding.embeddings.create({
    model: process.env.AZURE_OPENAI_EMBEDDING_DEPLOYMENT!,
    input: text,
  });

  if (!response.data || !response.data[0].embedding) {
    throw new Error('No embedding returned from Azure OpenAI');
  }

  return response.data[0].embedding;
}
