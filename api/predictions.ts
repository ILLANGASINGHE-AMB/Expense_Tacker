// Vercel Serverless Function: POST /api/predictions
// Integrates Google Gemini AI (gemini-2.5-flash) for structured financial predictions & Q&A.

export const config = {
  runtime: 'edge',
};

const RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    headline: { type: 'STRING' },
    summary: { type: 'STRING' },
    predictedMonthSpend: { type: 'NUMBER' },
    predictedMonthIncome: { type: 'NUMBER' },
    predictedNetSavings: { type: 'NUMBER' },
    confidenceScore: { type: 'NUMBER' },
    goalForecastNote: { type: 'STRING' },
    recommendations: {
      type: 'ARRAY',
      items: { type: 'STRING' },
    },
    categoryForecasts: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          category: { type: 'STRING' },
          currentSpend: { type: 'NUMBER' },
          projectedSpend: { type: 'NUMBER' },
          status: { type: 'STRING', enum: ['safe', 'watch', 'over_budget'] },
          note: { type: 'STRING' },
        },
        required: ['category', 'currentSpend', 'projectedSpend', 'status', 'note'],
      },
    },
  },
  required: [
    'headline',
    'summary',
    'predictedMonthSpend',
    'predictedMonthIncome',
    'predictedNetSavings',
    'confidenceScore',
    'goalForecastNote',
    'recommendations',
    'categoryForecasts',
  ],
};

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

  if (!apiKey) {
    return new Response(
      JSON.stringify({ error: 'GEMINI_API_KEY is not configured on the server.' }),
      { status: 503, headers: { 'Content-Type': 'application/json' } }
    );
  }

  try {
    const body = await req.json();
    const { financialContext, userQuestion } = body ?? {};

    const systemPrompt = [
      'You are PocketFlow Gemini AI, a friendly, precise personal finance forecasting assistant.',
      'Analyze the user transactions, category totals, goals, and budgets.',
      'Return realistic end-of-month spending and income predictions, identify categories trending above last month, predict goal completion pace, and give 3 concrete saving actions.',
      userQuestion
        ? `Also directly address the user question in the summary: "${userQuestion}"`
        : 'Keep tone warm, motivating, and numbers-first.',
    ].join(' ');

    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: JSON.stringify({
                    financialContext,
                    userQuestion: userQuestion || null,
                  }),
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.25,
            responseMimeType: 'application/json',
            responseSchema: RESPONSE_SCHEMA,
          },
        }),
      }
    );

    if (!geminiRes.ok) {
      const errText = await geminiRes.text();
      return new Response(
        JSON.stringify({ error: 'Gemini API request failed', details: errText }),
        { status: geminiRes.status, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const data = await geminiRes.json();
    const rawJson = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    const parsed = JSON.parse(rawJson);

    return new Response(
      JSON.stringify({
        ...parsed,
        source: 'gemini-api',
        generatedAt: new Date().toISOString(),
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({
        error: 'Failed to generate prediction',
        message: err instanceof Error ? err.message : 'Unknown error',
      }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}
