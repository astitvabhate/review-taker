"use client";

import { useMemo, useState, useTransition } from "react";

import type { ReviewGenerationResponse } from "@/types/review";

type ReviewAssistantProps = {
  restaurant: {
    name: string;
    slug: string;
    googleReviewUrl: string;
    placeId?: string;
  };
};

type FeedbackState =
  | { kind: "idle"; message: string }
  | { kind: "info"; message: string }
  | { kind: "success"; message: string }
  | { kind: "error"; message: string };

function buildDestinationUrl(googleReviewUrl: string, placeId?: string) {
  if (placeId?.trim()) {
    return `https://search.google.com/local/writereview?placeid=${encodeURIComponent(placeId)}`;
  }

  return googleReviewUrl;
}

export function ReviewAssistant({ restaurant }: ReviewAssistantProps) {
  const [rating, setRating] = useState<number | null>(null);
  const [userNotes, setUserNotes] = useState("");
  const [selectedReview, setSelectedReview] = useState("");
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [disclaimer, setDisclaimer] = useState("");
  const [feedback, setFeedback] = useState<FeedbackState>({
    kind: "idle",
    message: "Pick a star rating to generate review suggestions."
  });
  const [isGenerating, startGenerating] = useTransition();
  const canGenerate = rating !== null;
  const destinationUrl = useMemo(
    () => buildDestinationUrl(restaurant.googleReviewUrl, restaurant.placeId),
    [restaurant.googleReviewUrl, restaurant.placeId]
  );

  async function generateSuggestions() {
    if (!rating) {
      setFeedback({
        kind: "error",
        message: "Select a rating from 1 to 5 stars before generating suggestions."
      });
      return;
    }

    setFeedback({
      kind: "info",
      message: "Generating polished review suggestions for this rating..."
    });

    startGenerating(async () => {
      try {
        const response = await fetch("/api/review-suggestions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            slug: restaurant.slug,
            rating,
            userNotes
          })
        });

        const data = (await response.json()) as ReviewGenerationResponse & {
          error?: string;
        };

        if (!response.ok || data.error) {
          throw new Error(data.error || "Failed to generate suggestions.");
        }

        const nextSuggestions = data.suggestions.slice(0, 3);
        setSuggestions(nextSuggestions);
        setSelectedReview(nextSuggestions[0] || "");
        setDisclaimer(data.disclaimer || "");
        setFeedback({
          kind: "success",
          message: "Suggestions are ready. Pick one, tweak it if you want, then continue."
        });
      } catch (error) {
        setFeedback({
          kind: "error",
          message:
            error instanceof Error
              ? error.message
              : "Something went wrong while generating suggestions."
        });
      }
    });
  }

  async function handlePostReview() {
    if (!selectedReview.trim()) {
      setFeedback({
        kind: "error",
        message: "Choose or write a review before continuing to Google."
      });
      return;
    }

    try {
      window.localStorage.setItem(
        "review-taker:last-review-draft",
        JSON.stringify({
          restaurantSlug: restaurant.slug,
          review: selectedReview.trim(),
          rating,
          savedAt: Date.now()
        })
      );

      await navigator.clipboard.writeText(selectedReview.trim());
      setFeedback({
        kind: "success",
        message:
          "Review text copied. Google will open next, and you can paste it there with one tap."
      });
    } catch {
      setFeedback({
        kind: "info",
        message:
          "Clipboard access was blocked. Google will still open, and your review text stays here so you can copy it manually."
      });
    } finally {
      window.location.href = destinationUrl;
    }
  }

  return (
    <section className="card stack">
      <div>
        <div className="eyebrow">Now reviewing</div>
        <h1 className="section-heading" style={{ marginTop: 14 }}>
          {restaurant.name}
        </h1>
        <p className="muted">
          Share your experience, get a polished suggestion, and head to Google with one
          tap.
        </p>
      </div>

      <div className="field">
        <label>Your rating</label>
        <div className="stars">
          {[1, 2, 3, 4, 5].map((value) => (
            <button
              key={value}
              className={`button star-button ${rating === value ? "active" : ""}`}
              type="button"
              onClick={() => setRating(value)}
              aria-label={`${value} star${value === 1 ? "" : "s"}`}
            >
              {value <= (rating ?? 0) ? "★" : "☆"}
            </button>
          ))}
        </div>
      </div>

      <div className="field">
        <label htmlFor="notes">Anything specific you want mentioned? Optional.</label>
        <textarea
          id="notes"
          className="textarea"
          placeholder="Examples: quick service, tasty pasta, music was too loud..."
          value={userNotes}
          onChange={(event) => setUserNotes(event.target.value)}
        />
      </div>

      <div
        className={`status ${
          feedback.kind === "error"
            ? "status-error"
            : feedback.kind === "success"
              ? "status-success"
              : "status-info"
        }`}
      >
        {feedback.message}
      </div>

      <div className="row">
        <button
          className="button button-primary"
          type="button"
          disabled={!canGenerate || isGenerating}
          onClick={generateSuggestions}
        >
          {isGenerating ? "Generating..." : "Generate review ideas"}
        </button>
      </div>

      {suggestions.length > 0 ? (
        <>
          <div className="field">
            <label>Suggested reviews</label>
            <div className="suggestion-list">
              {suggestions.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  className={`suggestion ${selectedReview === suggestion ? "active" : ""}`}
                  onClick={() => setSelectedReview(suggestion)}
                >
                  {suggestion}
                </button>
              ))}
            </div>
            {disclaimer ? <p className="micro muted">{disclaimer}</p> : null}
          </div>

          <div className="field">
            <label htmlFor="final-review">Final review text</label>
            <textarea
              id="final-review"
              className="textarea"
              value={selectedReview}
              onChange={(event) => setSelectedReview(event.target.value)}
            />
          </div>

          <div className="row">
            <button className="button button-primary" type="button" onClick={handlePostReview}>
              Copy &amp; Continue to Google
            </button>
            <a className="button button-secondary" href={destinationUrl} target="_blank" rel="noreferrer">
              Open Google review page
            </a>
          </div>
          <p className="micro muted">
            Google does not allow external sites to auto-fill the review box, so this
            flow copies your review first and then sends you straight to the Google review
            screen.
          </p>
        </>
      ) : null}
    </section>
  );
}
