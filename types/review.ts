export type ReviewGenerationRequest = {
  slug: string;
  rating: number;
  userNotes?: string;
};

export type ReviewGenerationResponse = {
  suggestions: string[];
  disclaimer?: string;
  source?: "groq" | "fallback";
};
