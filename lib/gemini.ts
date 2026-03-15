import { GoogleGenerativeAI } from '@google/generative-ai';
import { SYSTEM_PROMPT } from './prompts';

const MAX_PROMPT_LENGTH = 15000; // rough character limit before hitting context bounds

export async function callGemini(userPrompt: string): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is missing from environment variables.');
  }

  // Pre-flight truncation logic (Phase B3 guard)
  let safePrompt = userPrompt;
  if (safePrompt.length > MAX_PROMPT_LENGTH) {
    console.warn(`[Gemini API] Truncating prompt from ${safePrompt.length} chars to ${MAX_PROMPT_LENGTH} chars.`);
    safePrompt = safePrompt.substring(0, MAX_PROMPT_LENGTH) + '\n...[Truncated due to length]';
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({
    model: 'gemini-2.0-flash',
    systemInstruction: SYSTEM_PROMPT,
  });

  try {
    const result = await model.generateContent(safePrompt);
    const text = result.response.text();
    return text;
  } catch (error: any) {
    console.error('[Gemini API Error]:', error);
    if (error?.status === 429) {
      throw new Error('Gemini API quota exceeded (Rate Limited). Please try again in 1 minute.');
    }
    throw new Error(error?.message || 'Failed to generate validation from Gemini API');
  }
}

/**
 * Parses the raw markdown from Gemini to extract the one-word verdict.
 */
export function extractVerdict(markdown: string): 'proceed' | 'pivot' | 'kill' {
  const lower = markdown.toLowerCase();
  if (lower.includes('verdict: kill') || lower.includes('## kill or pivot verdict\n\nkill')) return 'kill';
  if (lower.includes('verdict: pivot') || lower.includes('## kill or pivot verdict\n\npivot')) return 'pivot';
  if (lower.includes('verdict: proceed') || lower.includes('## kill or pivot verdict\n\nproceed')) return 'proceed';
  
  // Fallback heuristic: check last 200 characters for the bold words
  const ending = lower.slice(-200);
  if (ending.includes('kill')) return 'kill';
  if (ending.includes('proceed')) return 'proceed';
  return 'pivot'; // Default safe fallback
}
