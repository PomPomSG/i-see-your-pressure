const GEMINI_MODEL = 'gemini-2.5-flash';

function sanitizeNumber(value, min, max) {
  const num = Number(value);
  if (!Number.isFinite(num)) return null;
  const rounded = Math.round(num);
  if (rounded < min || rounded > max) return null;
  return rounded;
}

export async function handler(event) {
  if (event.httpMethod === 'OPTIONS') {
    return {
      statusCode: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
      },
      body: '',
    };
  }

  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Method not allowed' }),
    };
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return {
      statusCode: 503,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        error: 'GEMINI_API_KEY is not configured in Netlify environment variables.',
        fallback: true,
      }),
    };
  }

  try {
    const body = JSON.parse(event.body || '{}');
    const dataUrl = typeof body.imageDataUrl === 'string' ? body.imageDataUrl : '';
    const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
    if (!match) {
      return {
        statusCode: 400,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'Invalid image data URL' }),
      };
    }

    const mimeType = match[1];
    const base64Data = match[2];

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(
      apiKey
    )}`;

    const prompt = [
      'Read the numbers shown on the digital blood pressure monitor LCD screen in this photo.',
      'Return JSON with integer fields: systolic (top SYS mmHg number), diastolic (middle DIA mmHg number), and pulse (bottom PULSE /min bpm number).',
      'If a number is missing or unreadable, return null for that field. Do not guess numbers that are not clearly visible on the LCD screen.',
    ].join(' ');

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: prompt },
              {
                inlineData: {
                  mimeType,
                  data: base64Data,
                },
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0,
          responseMimeType: 'application/json',
          responseSchema: {
            type: 'OBJECT',
            properties: {
              systolic: { type: 'INTEGER', nullable: true },
              diastolic: { type: 'INTEGER', nullable: true },
              pulse: { type: 'INTEGER', nullable: true },
            },
            required: ['systolic', 'diastolic', 'pulse'],
          },
        },
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error('Gemini API error:', response.status, errText);
      return {
        statusCode: 502,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          error: 'Vision service unavailable',
          fallback: true,
        }),
      };
    }

    const result = await response.json();
    const rawText =
      result?.candidates?.[0]?.content?.parts?.[0]?.text ?? '{}';
    const parsed = JSON.parse(rawText);

    const systolic = sanitizeNumber(parsed.systolic, 50, 260);
    const diastolic = sanitizeNumber(parsed.diastolic, 30, 180);
    const pulse = sanitizeNumber(parsed.pulse, 30, 220);

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systolic,
        diastolic,
        pulse,
        engine: 'gemini-vision',
      }),
    };
  } catch (err) {
    console.error('read-bp function error:', err);
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Failed to analyze image', fallback: true }),
    };
  }
}
