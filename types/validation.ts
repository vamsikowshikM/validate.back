import { z } from 'zod';

// This Zod schema ensures the API validates inputs strictly
export const validateRequestSchema = z.object({
  title: z.string().min(1, 'Title is required').max(100, 'Title is too long'),
  elevator: z.string().min(10, 'Elevator pitch must be at least 10 characters').max(500, 'Elevator pitch is too long'),
  description: z.string().min(20, 'Description must be at least 20 characters').max(5000, 'Description is too long'),
  tags: z.array(z.string()).max(10, 'Maximum of 10 tags allowed').default([]),
});

// TypeScript type inference from the schema
export type ValidateRequest = z.infer<typeof validateRequestSchema>;

export interface SearchResult {
  title: string;
  url: string;
  snippet: string;
}

export type Verdict = 'proceed' | 'pivot' | 'kill';

// Expected structured output from Gemini
export interface ValidationResponse {
  success: boolean;
  markdown: string;
  verdict?: Verdict;
}
