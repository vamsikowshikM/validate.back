import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { requireAuth } from '@/lib/authGuard';
import { createServiceRoleClient } from '@/lib/supabaseServer';
import { validateRequestSchema } from '@/types/validation';
import { runSearch } from '@/lib/search';
import { buildUserPrompt } from '@/lib/prompts';
import { callGemini, extractVerdict } from '@/lib/gemini';
import { checkRateLimit, checkContentModeration } from '@/lib/security';
import { CORS_HEADERS } from '@/lib/constants';

// Helper for Phase B3: Generate SHA-256 Cache Key
function generateCacheKey(title: string, elevator: string, description: string): string {
  const normalized = `${title}|${elevator}|${description}`.toLowerCase().replace(/\s+/g, ' ').trim();
  return crypto.createHash('sha256').update(normalized).digest('hex');
}

const CORS_HEADERS_LOCAL = CORS_HEADERS; // For internal reference if needed, but we use the import

export async function OPTIONS() {
  return NextResponse.json({}, { headers: CORS_HEADERS });
}

export async function POST(request: Request) {
  try {
    // 1. Phase B1: Enforce strict auth & session checks
    const { user, errorResponse } = await requireAuth();
    if (errorResponse || !user) {
      console.warn('[Validation API] Auth failed or no user found');
      return errorResponse || NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: CORS_HEADERS });
    }

    // 2. Parse and Validate Input (Zod schema checking)
    const body = await request.json();
    const parseResult = validateRequestSchema.safeParse(body);
    if (!parseResult.success) {
      console.error('[Validation API] Input Validation Failed:', parseResult.error.format());
      return NextResponse.json(
        { error: 'Invalid input', details: parseResult.error.format() },
        { status: 400, headers: CORS_HEADERS }
      );
    }
    const idea = parseResult.data;

    // Phase B4: Rate Limiting
    const rateLimit = await checkRateLimit(user.id);
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: 'Rate limit exceeded. Maximum 10 validations per day.' },
        { 
          status: 429, 
          headers: { 
            ...CORS_HEADERS,
            'Retry-After': String(Math.ceil((rateLimit.resetAt - Date.now()) / 1000)) 
          } 
        }
      );
    }

    // Phase B4: Content Moderation
    const combinedText = `${idea.title} ${idea.elevator} ${idea.description}`;
    const moderation = checkContentModeration(combinedText);
    if (!moderation.isSafe) {
      console.warn('[Validation API] Content Moderation Blocked:', moderation.reason);
      return NextResponse.json(
        { error: moderation.reason || 'Input violates content policies.' },
        { status: 400, headers: CORS_HEADERS }
      );
    }

    // 3. Phase B3: Caching Check
    const inputHash = generateCacheKey(idea.title, idea.elevator, idea.description);
    const db = createServiceRoleClient(); // using admin client for secure DB operations

    const { data: cachedIdea, error: cacheLookupError } = await db
      .from('validations')
      .select('ai_response_markdown, verdict')
      .eq('input_hash', inputHash)
      .eq('user_id', user.id)
      .not('ai_response_markdown', 'is', null)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    if (cachedIdea && !cacheLookupError) {
      console.log(`[Cache HIT] Skipping Gemini for idea hash: ${inputHash}`);
      return NextResponse.json({
        success: true,
        markdown: cachedIdea.ai_response_markdown,
        verdict: cachedIdea.verdict,
      }, { 
        headers: { 
          ...CORS_HEADERS,
          'X-Cache': 'HIT' 
        } 
      });
    }

    // 4. Initial Database Insertion (Draft state)
    console.log(`[Cache MISS] Creating draft for ${inputHash}`);
    const { data: newValidation, error: insertError } = await db
      .from('validations')
      .insert({
        user_id: user.id,
        title: idea.title,
        elevator: idea.elevator,
        description: idea.description,
        tags: idea.tags,
        input_hash: inputHash,
        // others null for now
      })
      .select('id')
      .single();

    if (insertError) {
      console.error('Failed to insert draft validation:', insertError);
      return NextResponse.json({ error: 'Database transaction failed.' }, { status: 500, headers: CORS_HEADERS });
    }

    // 5. Phase B2: Market Grounding Search
    const searchResults = await runSearch(idea.title);

    // 6. Phase B2: Build Prompt & Call Gemini
    const userPrompt = buildUserPrompt(idea, searchResults);
    const markdownResponse = await callGemini(userPrompt);
    const verdict = extractVerdict(markdownResponse);

    // 7. Final Update to Database
    const { error: updateError } = await db
      .from('validations')
      .update({
        ai_response_markdown: markdownResponse,
        verdict: verdict,
        market_matches: searchResults, // Store snapshot of search context
      })
      .eq('id', newValidation.id);

    if (updateError) {
      // Return response anyway, but log warning
      console.warn('Failed to update DB with Gemini response:', updateError);
    }

    return NextResponse.json({
      success: true,
      markdown: markdownResponse,
      verdict: verdict,
    }, { 
      headers: { 
        ...CORS_HEADERS,
        'X-Cache': 'MISS' 
      } 
    });

  } catch (err: unknown) {
    console.error('Critical Error in /api/validate:', err);
    return NextResponse.json({ error: 'Internal server error occurred.' }, { status: 500, headers: CORS_HEADERS });
  }
}
