import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  buildIntakeSystemPrompt,
  buildIntakeUserPrompt,
  MAX_INTAKE_DESCRIPTION_CHARS,
  MIN_INTAKE_DESCRIPTION_CHARS,
  parseAndValidateIntakeResponse,
} from "@/lib/intake-parser";
import {
  checkRateLimitPersistent,
  reconcileIntakeTokenUsagePersistent,
  reserveIntakeDailyBudgetPersistent,
} from "@/lib/rate-limit";

const IntakeRequestSchema = z.object({
  description: z
    .string()
    .trim()
    .min(
      MIN_INTAKE_DESCRIPTION_CHARS,
      `Please enter at least ${MIN_INTAKE_DESCRIPTION_CHARS} characters describing your LLM usage.`,
    )
    .max(
      MAX_INTAKE_DESCRIPTION_CHARS,
      `Description must be ${MAX_INTAKE_DESCRIPTION_CHARS} characters or fewer.`,
    ),
});

const DEFAULT_NVIDIA_BASE_URL = "https://integrate.api.nvidia.com/v1";
const DEFAULT_NVIDIA_MODEL = "nvidia/nemotron-3.5-lightning-30b-a3b";
const INTAKE_TIMEOUT_MS = 10_000;

function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip") ?? "local";
}

function fallbackResponse(
  status: number,
  code: string,
  message: string,
  extraHeaders?: Record<string, string>,
) {
  return NextResponse.json(
    {
      ok: false,
      code,
      fallbackToManual: true,
      message,
    },
    { status, headers: extraHeaders },
  );
}

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);

  // 1. Per-IP sliding window rate limit: max 10 intake requests per 15 minutes
  const ipRate = await checkRateLimitPersistent(
    `intake:${ip}`,
    10,
    15 * 60 * 1000,
  );
  if (!ipRate.allowed) {
    return fallbackResponse(
      429,
      "RATE_LIMITED",
      `Too many AI parse requests. Wait ${ipRate.retryAfterSeconds}s or enter your workload manually below.`,
      { "Retry-After": String(ipRate.retryAfterSeconds) },
    );
  }

  // 2. Parse & bound user input strictly
  let bodyUnknown: unknown;
  try {
    bodyUnknown = await request.json();
  } catch {
    return fallbackResponse(400, "BAD_REQUEST", "Invalid JSON request body.");
  }

  const reqValidation = IntakeRequestSchema.safeParse(bodyUnknown);
  if (!reqValidation.success) {
    const firstIssue = reqValidation.error.issues[0]?.message;
    return fallbackResponse(
      400,
      "VALIDATION_ERROR",
      firstIssue ?? "Workload description is invalid.",
    );
  }

  // 3. Check server-side NVIDIA API key availability
  const apiKey = process.env.NVIDIA_API_KEY?.trim();
  if (!apiKey || apiKey === "nvapi-your-key-here") {
    return fallbackResponse(
      503,
      "AI_UNAVAILABLE",
      "Plain-English AI parsing is disabled or unconfigured right now. Use the manual workload form below—all cost math works offline.",
    );
  }

  // 4. Enforce hard daily spend safety cap (< $5/day)
  const budget = await reserveIntakeDailyBudgetPersistent();
  if (!budget.allowed) {
    return fallbackResponse(
      429,
      "DAILY_BUDGET_REACHED",
      "Daily AI intake safety limit reached. Please enter or adjust your workload manually below.",
    );
  }

  const baseUrl = (process.env.NVIDIA_BASE_URL?.trim() || DEFAULT_NVIDIA_BASE_URL).replace(
    /\/+$/,
    "",
  );
  const model = process.env.NVIDIA_MODEL?.trim() || DEFAULT_NVIDIA_MODEL;

  const callUpstream = async (includeThinkingParam: boolean) => {
    const payload: Record<string, unknown> = {
      model,
      temperature: 0.1,
      top_p: 0.9,
      max_tokens: 900,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: buildIntakeSystemPrompt() },
        {
          role: "user",
          content: buildIntakeUserPrompt(reqValidation.data.description),
        },
      ],
    };
    if (includeThinkingParam) {
      payload.chat_template_kwargs = { enable_thinking: false };
    }

    return fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      signal: AbortSignal.timeout(INTAKE_TIMEOUT_MS),
      body: JSON.stringify(payload),
    });
  };

  try {
    let upstream = await callUpstream(true);
    // Fallback retry without chat_template_kwargs if endpoint rejects non-OpenAI field
    if (upstream.status === 400 || upstream.status === 422) {
      upstream = await callUpstream(false);
    }

    if (!upstream.ok) {
      await reconcileIntakeTokenUsagePersistent(0, 0);
      return fallbackResponse(
        502,
        "UPSTREAM_ERROR",
        `AI parser returned status ${upstream.status}. Please use the manual form below.`,
      );
    }

    const data = (await upstream.json()) as {
      choices?: Array<{ message?: { content?: string | null } }>;
      usage?: { prompt_tokens?: number; completion_tokens?: number };
    };

    await reconcileIntakeTokenUsagePersistent(
      data.usage?.prompt_tokens ?? 0,
      data.usage?.completion_tokens ?? 0,
    );

    const rawContent = data.choices?.[0]?.message?.content;
    if (!rawContent || typeof rawContent !== "string") {
      return fallbackResponse(
        502,
        "EMPTY_RESPONSE",
        "AI parser returned an empty response. Please use the manual form below.",
      );
    }

    const parsed = parseAndValidateIntakeResponse(rawContent);
    if (!parsed.ok) {
      return fallbackResponse(422, parsed.code, parsed.message);
    }

    return NextResponse.json({
      ok: true,
      modelUsed: model,
      lines: parsed.lines,
    });
  } catch (error) {
    await reconcileIntakeTokenUsagePersistent(0, 0);
    const isTimeout =
      error instanceof Error &&
      (error.name === "TimeoutError" || error.name === "AbortError");
    return fallbackResponse(
      isTimeout ? 504 : 502,
      isTimeout ? "TIMEOUT" : "NETWORK_ERROR",
      isTimeout
        ? "AI parser timed out after 10 seconds. Please fill or edit your workload manually below."
        : "Could not reach the AI parser. Please fill or edit your workload manually below.",
    );
  }
}
