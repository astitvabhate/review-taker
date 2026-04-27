import Groq from "groq-sdk";

import type { ReviewGenerationResponse } from "@/types/review";

const DEFAULT_GROQ_MODEL = "llama-3.1-8b-instant";

const fallbackPhrases = {
  1: ["disappointing", "frustrating", "not up to expectations"],
  2: ["below average", "inconsistent", "could be improved"],
  3: ["decent", "okay overall", "fair for the visit"],
  4: ["really good", "pleasant", "worth recommending"],
  5: ["excellent", "outstanding", "top-notch"]
} as const;

function buildFallbackSuggestions(rating: number, restaurantName: string, userNotes?: string) {
  const mood = fallbackPhrases[rating as keyof typeof fallbackPhrases] ?? fallbackPhrases[5];
  const notes = userNotes?.trim();
  const noteSentence = notes ? ` I especially noticed ${notes}.` : "";

  return [
    `My visit to ${restaurantName} was ${mood[0]}.${noteSentence}`.trim(),
    `I would rate ${restaurantName} ${rating} out of 5 stars. The experience felt ${mood[1]}.${noteSentence}`.trim(),
    `${restaurantName} was ${mood[2]} during my visit.${noteSentence}`.trim()
  ].slice(0, 3);
}

function cleanSuggestionList(input: unknown) {
  if (!Array.isArray(input)) {
    return [];
  }

  return input
    .map((value) => (typeof value === "string" ? value.trim() : ""))
    .filter(Boolean)
    .slice(0, 3);
}

function parseSuggestions(text: string) {
  try {
    const parsed = JSON.parse(text);
    return cleanSuggestionList(parsed?.suggestions);
  } catch {
    const match = text.match(/\{[\s\S]*\}/);
    if (!match) {
      return [];
    }

    const parsed = JSON.parse(match[0]);
    return cleanSuggestionList(parsed?.suggestions);
  }
}

function getGroqModel() {
  return process.env.GROQ_MODEL?.trim() || DEFAULT_GROQ_MODEL;
}

export async function generateReviewSuggestions(params: {
  restaurantName: string;
  rating: number;
  userNotes?: string;
}): Promise<ReviewGenerationResponse> {
  const { restaurantName, rating, userNotes } = params;
  const apiKey = process.env.GROQ_API_KEY;

  if (!apiKey) {
    return {
      suggestions: buildFallbackSuggestions(rating, restaurantName, userNotes),
      disclaimer: "Groq API key is not configured, so fallback suggestions were used.",
      source: "fallback"
    };
  }

  const groq = new Groq({
    apiKey
  });

  const prompt = `
You are helping a restaurant guest write a Google review.
Return strict JSON only in this shape: {"suggestions":["...", "...", "..."]}.
Rules:
- Provide exactly 3 suggestions.
- Each suggestion should be 1 to 2 sentences.
- Match the sentiment naturally to the star rating.
- Do not sound fake or overly promotional.
- If the notes are negative, preserve that tone.
- Do not use emojis or quotation marks.
- Do not invent menu items, dishes, staff names, events, or facts that were not provided.
- If the notes are empty, keep the review general and believable.
- Restaurant name: ${restaurantName}
- Rating: ${rating}/5
- Optional notes: ${userNotes?.trim() || "None"}
`;

  try {
    const response = await groq.chat.completions.create({
      model: getGroqModel(),
      messages: [{ role: "user", content: prompt }],
      temperature: 0.7,
      response_format: { type: "json_object" }
    });

    const text = response.choices[0]?.message?.content?.trim() || "";
    const suggestions = parseSuggestions(text);

    if (suggestions.length >= 2) {
      return {
        suggestions,
        source: "groq"
      };
    }

    return {
      suggestions: buildFallbackSuggestions(rating, restaurantName, userNotes),
      disclaimer: "Groq returned no usable suggestions, so fallback suggestions were used.",
      source: "fallback"
    };
  } catch (error) {
    console.error("Groq failed:", error);

    const message = error instanceof Error ? error.message : "Groq was unavailable.";
    let disclaimer = "Groq was unavailable, so fallback suggestions were used.";

    if (message.includes("model_decommissioned")) {
      disclaimer =
        "The configured Groq model is no longer available, so fallback suggestions were used.";
    } else if (message.includes("401") || message.includes("invalid_api_key")) {
      disclaimer = "Groq rejected the API key, so fallback suggestions were used.";
    } else if (message.includes("429")) {
      disclaimer = "Groq rate-limited this request, so fallback suggestions were used.";
    }

    return {
      suggestions: buildFallbackSuggestions(rating, restaurantName, userNotes),
      disclaimer,
      source: "fallback"
    };
  }
}
