/**
 * Azure OpenAI Client Configuration
 * 
 * Initializes two Azure OpenAI instances:
 * 1. Chat deployment (GPT) for analysis, tailoring, and resume editing
 * 2. Embedding deployment for semantic matching and job-resume alignment
 * 
 * All API calls use Azure's authentication and endpoint configuration.
 */

import OpenAI from 'openai';

/**
 * Chat completion client for language generation tasks.
 * Used for resume analysis, job analysis, gap suggestions, and resume tailoring.
 */
export const azureOpenAIChat = new OpenAI({
  apiKey: process.env.AZURE_OPENAI_API_KEY!,
  baseURL: `${process.env.AZURE_OPENAI_ENDPOINT}openai/deployments/${process.env.AZURE_OPENAI_DEPLOYMENT}`,
  defaultQuery: { 'api-version': process.env.AZURE_OPENAI_API_VERSION! },
  defaultHeaders: { 'api-key': process.env.AZURE_OPENAI_API_KEY! },
});

/**
 * Embedding client for generating vector embeddings.
 * Used to create semantic vectors from resume and job descriptions for similarity matching.
 */
export const azureOpenAIEmbedding = new OpenAI({
  apiKey: process.env.AZURE_OPENAI_API_KEY!,
  baseURL: `${process.env.AZURE_OPENAI_ENDPOINT}openai/deployments/${process.env.AZURE_OPENAI_EMBEDDING_DEPLOYMENT}`,
  defaultQuery: { 'api-version': process.env.AZURE_OPENAI_API_VERSION! },
  defaultHeaders: { 'api-key': process.env.AZURE_OPENAI_API_KEY! },
});
