import { NextResponse } from "next/server";

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const CANDIDATE_MODELS = [
  process.env.GROQ_MODEL,
  "openai/gpt-oss-20b",
  "openai/gpt-oss-120b",
  "qwen/qwen3.8-27b",
].filter((m): m is string => Boolean(m));

function buildSystemPrompt(templateId?: string) {
  const businessLabel = templateId ? `${templateId} business` : "business";
  return `You are a copywriter generating website content for a ${businessLabel}. Given a short business description, output ONLY a valid JSON object (no markdown, no commentary) matching this shape:
{
  "navbar": { "logoText": string, "ctaText": string },
  "hero": { "headline": string, "subheadline": string, "buttonText": string, "badgeText": string },
  "services": {
    "categories": string[] (2-4 short category names),
    "services": [{ "title": string, "price": string, "description": string, "category": string }] (4-6 items, price as a plain number string like "85")
  },
  "team": {
    "sectionTitle": string,
    "members": [{ "name": string, "role": string, "bio": string }] (3 people)
  },
  "testimonials": [{ "quote": string, "customerName": string, "starRating": 5 }] (3 items),
  "footer": { "brandName": string, "tagline": string, "address": string, "phone": string, "email": string, "workingHours": string }
}
Keep copy concise, vivid, and on-brand for the business described. Invent plausible names, prices, and contact details — do not use placeholders like "N/A" or "TBD".`;
}

function parseJsonPayload(raw: string) {
  const cleaned = raw.trim().replace(/^```(?:json)?\s*/i, "").replace(/```$/i, "").trim();
  return JSON.parse(cleaned);
}

export async function POST(request: Request) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "AI drafting isn't configured (missing GROQ_API_KEY)." },
      { status: 501 }
    );
  }

  const { description, templateId } = await request.json();
  if (!description || typeof description !== "string") {
    return NextResponse.json({ error: "Missing description" }, { status: 400 });
  }

  try {
    let lastErrorMessage = "AI generation failed";

    for (const model of CANDIDATE_MODELS) {
      const res = await fetch(GROQ_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: "system", content: buildSystemPrompt(templateId) },
            { role: "user", content: description.slice(0, 500) },
          ],
          response_format: { type: "json_object" },
          temperature: 0.7,
        }),
      });

      if (!res.ok) {
        const errText = await res.text();
        console.error(`Groq API error (${model}):`, res.status, errText);
        try {
          const parsedErr = JSON.parse(errText);
          lastErrorMessage = parsedErr?.error?.message || lastErrorMessage;
        } catch {
          lastErrorMessage = `Groq API error (${res.status})`;
        }
        // Try next candidate model if this model isn't available on the account
        if (res.status === 404 || res.status === 400) continue;
        return NextResponse.json({ error: lastErrorMessage }, { status: 502 });
      }

      const data = await res.json();
      const raw = data.choices?.[0]?.message?.content;
      if (!raw) {
        lastErrorMessage = "Model returned an empty response";
        continue;
      }

      const patch = parseJsonPayload(raw);
      return NextResponse.json({ patch, model });
    }

    return NextResponse.json({ error: lastErrorMessage }, { status: 502 });
  } catch (err: any) {
    console.error("generate-content error:", err);
    return NextResponse.json(
      { error: err?.message || "AI generation failed" },
      { status: 500 }
    );
  }
}
