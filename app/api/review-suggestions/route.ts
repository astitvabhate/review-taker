import { NextResponse } from "next/server";

import { connectToDatabase, isDatabaseConnectionError } from "@/lib/db";
import { Restaurant, type RestaurantRecord } from "@/lib/models/Restaurant";
import { generateReviewSuggestions } from "@/lib/review-generator";
import { reviewRequestSchema } from "@/lib/validators";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = reviewRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message || "Invalid review request."
        },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const restaurant = (await Restaurant.findOne({
      slug: parsed.data.slug,
      isActive: true
    }).lean()) as unknown as RestaurantRecord | null;

    if (!restaurant) {
      return NextResponse.json(
        { error: "Restaurant not found or inactive." },
        { status: 404 }
      );
    }

    const review = await generateReviewSuggestions({
      restaurantName: restaurant.name,
      rating: parsed.data.rating,
      userNotes: parsed.data.userNotes
    });

    return NextResponse.json(review);
  } catch (error) {
    console.error("Review suggestion route failed:", error);
    if (isDatabaseConnectionError(error)) {
      return NextResponse.json(
        { error: "The review service cannot reach MongoDB right now." },
        { status: 503 }
      );
    }

    return NextResponse.json(
      { error: "Unable to generate review suggestions right now." },
      { status: 500 }
    );
  }
}
