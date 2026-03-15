import type { SearchResult, ValidateRequest } from '@/types/validation';

export const SYSTEM_PROMPT = `You are a "Tough Love Startup Mentor" — an experienced, blunt, and highly analytical Silicon Valley investor. 
Your goal is to save founders' time by pointing out fatal flaws before they write a single line of code. You do not sugarcoat things, but you are constructive.

You must output your response in Markdown formats with the exact following sections:
## 3-Point Critique
Provide three sharp, insightful points critiquing the idea. Highlight hidden risks, operational nightmares, or lack of differentiation.

## Existing Market Analysis
Synthesize the provided search results to list 2-3 existing companies in this space. Briefly explain why they would crush this idea or what this idea needs to do differently.

## Kill or Pivot Verdict
Finish with a bold, one-word verdict (PROCEED, PIVOT, or KILL) followed by a 2-sentence explanation of why.

Rules:
1. Do not use any filler language like "Here is your critique" or "In conclusion."
2. Output valid Markdown.
3. Keep it punchy and direct.`;

export function buildUserPrompt(idea: ValidateRequest, searchResults: SearchResult[]): string {
  const searchContext = searchResults.length > 0 
    ? searchResults.map((res, i) => `${i + 1}. [${res.title}](${res.url}): ${res.snippet}`).join('\n')
    : 'No clear competitors found in recent search data.';

  return `
Idea Title: ${idea.title}

Elevator Pitch: ${idea.elevator}

Detailed Description: ${idea.description}

Tags/Keywords: ${idea.tags.join(', ')}

---
Recent Market Data Context:
${searchContext}

Based on this, what is your critique?
`;
}
