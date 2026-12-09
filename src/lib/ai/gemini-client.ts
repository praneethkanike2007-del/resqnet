import { GoogleGenAI } from '@google/genai';

if (typeof window !== 'undefined') {
  throw new Error(
    'SECURITY VIOLATION: src/lib/ai/gemini-client.ts must only run on the server.'
  );
}

export function isGeminiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY?.trim());
}

export function getGeminiModelName(): string {
  const configured = process.env.GEMINI_MODEL?.trim();
  return configured && configured.length > 0 ? configured : 'gemini-3.5-flash-lite';
}

function getGeminiClient(): GoogleGenAI {
  if (typeof window !== 'undefined') {
    throw new Error('Gemini client is strictly server-only.');
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Add GEMINI_API_KEY and GEMINI_MODEL to resqnet-ai/.env.local.'
    );
  }

  return new GoogleGenAI({ apiKey });
}

export async function generateStructuredJson<T>(params: {
  agentName: string;
  systemInstruction: string;
  prompt: string;
  responseJsonSchema: Record<string, unknown>;
  timeoutMs?: number;
}): Promise<T> {
  const ai = getGeminiClient();
  const model = getGeminiModelName();
  const timeoutMs = params.timeoutMs ?? 30_000;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await ai.models.generateContent({
      model,
      contents: params.prompt,
      config: {
        systemInstruction: params.systemInstruction,
        temperature: 0.2,
        responseMimeType: 'application/json',
        responseJsonSchema: params.responseJsonSchema,
        abortSignal: controller.signal,
      },
    });

    const rawText = response.text?.trim();
    if (!rawText) {
      throw new Error(`${params.agentName} returned an empty response.`);
    }

    try {
      return JSON.parse(rawText) as T;
    } catch {
      const cleaned = rawText
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/```$/i, '')
        .trim();
      return JSON.parse(cleaned) as T;
    }
  } catch (err) {
    if (err instanceof Error) {
      if (err.name === 'AbortError') {
        throw new Error(`${params.agentName} timed out after ${Math.round(timeoutMs / 1000)}s.`);
      }
      const msg = err.message;
      if (msg.includes('429') || msg.toLowerCase().includes('rate limit') || msg.toLowerCase().includes('quota')) {
        throw new Error(
          `${params.agentName} hit the Gemini API rate limit or quota. Please retry shortly.`
        );
      }
      if (msg.includes('401') || msg.includes('403') || msg.toLowerCase().includes('api key')) {
        throw new Error(
          `${params.agentName} failed authentication with Gemini API. Verify GEMINI_API_KEY and GEMINI_MODEL.`
        );
      }
      throw new Error(`${params.agentName} failed: ${msg}`);
    }
    throw new Error(`${params.agentName} failed due to an unknown error.`);
  } finally {
    clearTimeout(timer);
  }
}
