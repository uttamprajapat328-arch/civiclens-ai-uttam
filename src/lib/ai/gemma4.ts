import { ApiError, GoogleGenAI } from "@google/genai";
import { z } from "zod";
import {
  DAMAGE_CATEGORIES,
  SEVERITY_LEVELS,
  type DamageAnalysisResult,
  type Language,
} from "@/lib/types";

const DEFAULT_GEMMA_MODEL = "gemma-4-31b-it";
const ALLOWED_GEMMA_MODELS = ["gemma-4-31b-it", "gemma-4-26b-a4b-it"] as const;
const MAX_TRANSIENT_RETRIES = 2; // 1 initial attempt + up to 2 retries = 3 max attempts
const INITIAL_BACKOFF_MS = 1000;
const MAX_JITTER_MS = 250;

export class GemmaNotConfiguredError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GemmaNotConfiguredError";
  }
}

export class GemmaInvalidModelError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GemmaInvalidModelError";
  }
}

export class GemmaRequestError extends Error {
  status: number;
  upstreamStatus: number | null;
  retryable: boolean;
  attempts: number;

  constructor(options: {
    message: string;
    status: number;
    upstreamStatus?: number | null;
    retryable?: boolean;
    attempts?: number;
  }) {
    super(options.message);
    this.name = "GemmaRequestError";
    this.status = options.status;
    this.upstreamStatus = options.upstreamStatus ?? null;
    this.retryable = Boolean(options.retryable);
    this.attempts = options.attempts ?? 1;
  }
}

const gemmaJsonSchema = z.object({
  title: z.string().trim().min(5).max(120),
  description: z.string().trim().min(15).max(1800),
  category: z.enum(DAMAGE_CATEGORIES),
  severity: z.enum(SEVERITY_LEVELS),
  observations: z.array(z.string().trim().min(2).max(200)).max(6).default([]),
});

export function getGemmaModel(): string {
  const configured = (process.env.GEMMA_MODEL || DEFAULT_GEMMA_MODEL).trim();
  return configured;
}

export function isGemma4Model(model: string): boolean {
  const normalized = model.toLowerCase();
  return normalized.startsWith("gemma-4-") && !normalized.includes("gemini");
}

function getHttpStatus(error: unknown): number | null {
  if (error instanceof ApiError && typeof error.status === "number") {
    return error.status;
  }
  if (
    typeof error === "object" &&
    error !== null &&
    "status" in error &&
    typeof (error as { status?: unknown }).status === "number"
  ) {
    return (error as { status: number }).status;
  }
  return null;
}

function isRetryableStatus(status: number | null): boolean {
  if (status === null) return false;
  return status === 429 || status === 503 || (status >= 500 && status <= 599);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getBackoffDelayMs(retryIndex: number): number {
  const baseDelay = INITIAL_BACKOFF_MS * 2 ** retryIndex;
  const jitter = Math.floor(Math.random() * MAX_JITTER_MS);
  return baseDelay + jitter;
}

function getSafeUpstreamMessage(error: unknown): string | null {
  if (!(error instanceof Error) || !error.message) return null;
  return error.message.replace(/AIza[0-9A-Za-z_-]{20,}/g, "[REDACTED]").slice(0, 300);
}

function toFriendlyGemmaError(
  error: unknown,
  model: string,
  attempts: number
): GemmaRequestError {
  const status = getHttpStatus(error);
  const upstreamMessage = getSafeUpstreamMessage(error);

  if (status === 429) {
    return new GemmaRequestError({
      message:
        "Google Gemma 4 is temporarily rate-limited (HTTP 429). Please wait a moment and try again, or enter the complaint details manually.",
      status: 429,
      upstreamStatus: status,
      retryable: true,
      attempts,
    });
  }

  if (status === 503 || (status !== null && status >= 500 && status <= 599)) {
    return new GemmaRequestError({
      message: `Google Gemma 4 is temporarily unavailable (HTTP ${status}) after ${attempts} attempt(s). Please try again shortly, or enter the complaint details manually.`,
      status: 503,
      upstreamStatus: status,
      retryable: true,
      attempts,
    });
  }

  if (status === 401 || status === 403) {
    return new GemmaRequestError({
      message: `Google Gemma 4 rejected the server API credentials (HTTP ${status}). Please check GEMMA_API_KEY configuration on the server, or enter the complaint details manually.`,
      status: 502,
      upstreamStatus: status,
      retryable: false,
      attempts,
    });
  }

  if (status === 404) {
    return new GemmaRequestError({
      message: `The configured Gemma 4 model ("${model}") was not found or is unavailable for this API key (HTTP 404). Please check GEMMA_MODEL on the server, or enter the complaint details manually.`,
      status: 502,
      upstreamStatus: status,
      retryable: false,
      attempts,
    });
  }

  if (status === 400 || status === 422) {
    return new GemmaRequestError({
      message: `Google Gemma 4 could not process this request or image format (HTTP ${status})${upstreamMessage ? `: ${upstreamMessage}` : ""}. Try another JPG, PNG, or WebP photo, or enter the complaint details manually.`,
      status: 400,
      upstreamStatus: status,
      retryable: false,
      attempts,
    });
  }

  return new GemmaRequestError({
    message: `Unable to reach Google Gemma 4 right now${status !== null ? ` (HTTP ${status})` : ""}${upstreamMessage ? `: ${upstreamMessage}` : ""}. Please try again shortly, or enter the complaint details manually.`,
    status: 502,
    upstreamStatus: status,
    retryable: false,
    attempts,
  });
}

export function isGemmaConfigured(): boolean {
  const apiKey = process.env.GEMMA_API_KEY?.trim();
  const model = getGemmaModel();
  return Boolean(apiKey && isGemma4Model(model));
}

function getLanguageName(lang: Language): string {
  switch (lang) {
    case "hi":
      return "Hindi (Devanagari script)";
    case "gu":
      return "Gujarati (Gujarati script)";
    default:
      return "English";
  }
}

function extractJsonObject(raw: string): unknown {
  const trimmed = raw.trim();
  const withoutFence = trimmed
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  try {
    return JSON.parse(withoutFence);
  } catch {
    const start = withoutFence.indexOf("{");
    const end = withoutFence.lastIndexOf("}");
    if (start !== -1 && end !== -1 && end > start) {
      return JSON.parse(withoutFence.slice(start, end + 1));
    }
    throw new Error("Gemma 4 returned non-JSON output that could not be parsed.");
  }
}

export interface AnalyzeDamageInput {
  images: Array<{
    buffer: Buffer;
    mimeType: string;
  }>;
  language: Language;
  latitude?: number | null;
  longitude?: number | null;
  addressHint?: string | null;
}

/**
 * Analyzes up to 3 road damage images using Google Gemma 4 strictly on the server.
 * Never falls back to Gemini models and never fabricates mock results.
 */
export async function analyzeRoadDamageWithGemma4(
  input: AnalyzeDamageInput
): Promise<DamageAnalysisResult> {
  const apiKey = process.env.GEMMA_API_KEY?.trim();
  const model = getGemmaModel();

  if (!apiKey) {
    throw new GemmaNotConfiguredError(
      "GEMMA_API_KEY is not configured on the server. Add it to .env.local to enable real Gemma 4 image analysis."
    );
  }

  if (!isGemma4Model(model)) {
    throw new GemmaInvalidModelError(
      `Invalid GEMMA_MODEL "${model}". CivicLens AI strictly requires a Google Gemma 4 model (e.g., ${ALLOWED_GEMMA_MODELS.join(", ")}). Gemini models are not allowed.`
    );
  }

  const locationContext = [
    input.latitude != null && input.longitude != null
      ? `GPS coordinates: ${input.latitude.toFixed(6)}, ${input.longitude.toFixed(6)}.`
      : "GPS coordinates: not provided.",
    input.addressHint ? `Citizen landmark hint: ${input.addressHint}` : null,
  ]
    .filter(Boolean)
    .join(" ");

  const prompt = [
    "You are an objective civic infrastructure inspector drafting a citizen road damage complaint from the attached image(s).",
    "Analyze ONLY what is visibly present in the photos. Do not invent measurements you cannot confirm.",
    `Write the title, description, and observations in ${getLanguageName(input.language)}.`,
    "Return ONLY valid JSON (no markdown, no code fences) matching this exact schema:",
    JSON.stringify({
      title: "Short clear complaint title (5-120 chars)",
      description:
        "Clear factual civic complaint describing visible damage, likely hazard to vehicles/pedestrians, and urgency (2-4 sentences)",
      category:
        "One of: pothole | road_crack | waterlogging | cave_in | broken_edge | debris_obstruction | other",
      severity: "One of: low | medium | high | critical",
      observations: ["Concise visual observation 1", "Concise visual observation 2"],
    }),
    `Additional context: ${locationContext}`,
  ].join("\n\n");

  // IMPORTANT: Do NOT set `httpOptions.retryOptions` on @google/genai v1.52.0.
  // Passing retryOptions wraps fetch() in p-retry, which strips the real HTTP
  // status and body into a plain Error("Retryable HTTP Error: ..."). Omitting
  // retryOptions calls fetch() directly with 0 SDK retries and throws ApiError
  // with the real HTTP status code and upstream message.
  const ai = new GoogleGenAI({ apiKey });

  const imageParts = input.images.map((img) => ({
    inlineData: {
      mimeType: img.mimeType,
      data: img.buffer.toString("base64"),
    },
  }));

  let response: Awaited<ReturnType<typeof ai.models.generateContent>> | null =
    null;

  for (let attempt = 0; attempt <= MAX_TRANSIENT_RETRIES; attempt += 1) {
    try {
      response = await ai.models.generateContent({
        model,
        contents: [
          {
            role: "user",
            parts: [...imageParts, { text: prompt }],
          },
        ],
      });
      break;
    } catch (error) {
      const upstreamStatus = getHttpStatus(error);
      const safeMessage = getSafeUpstreamMessage(error);
      const canRetry =
        isRetryableStatus(upstreamStatus) && attempt < MAX_TRANSIENT_RETRIES;

      console.error(
        `[Gemma4] model=${model} attempt=${attempt + 1}/${MAX_TRANSIENT_RETRIES + 1} status=${upstreamStatus ?? "none"} retry=${canRetry} message=${safeMessage ?? "unknown"}`
      );

      if (!canRetry) {
        throw toFriendlyGemmaError(error, model, attempt + 1);
      }

      await sleep(getBackoffDelayMs(attempt));
    }
  }

  if (!response) {
    throw new GemmaRequestError({
      message:
        "Google Gemma 4 is temporarily unavailable. Please try again shortly, or enter the complaint details manually.",
      status: 503,
      retryable: true,
      attempts: MAX_TRANSIENT_RETRIES + 1,
    });
  }

  const text = response.text;
  if (!text || !text.trim()) {
    throw new Error("Gemma 4 returned an empty response.");
  }

  const parsedJson = extractJsonObject(text);
  const validated = gemmaJsonSchema.safeParse(parsedJson);

  if (!validated.success) {
    throw new Error(
      `Gemma 4 output did not match expected schema: ${validated.error.issues[0]?.message || "invalid structure"}`
    );
  }

  return {
    title: validated.data.title,
    description: validated.data.description,
    category: validated.data.category,
    severity: validated.data.severity,
    observations: validated.data.observations,
    model,
  };
}
