import { ReviewAssistant } from "@/components/review-assistant";
import { connectToDatabase, isDatabaseConnectionError } from "@/lib/db";
import { Restaurant, type RestaurantRecord } from "@/lib/models/Restaurant";

type RestaurantPageProps = {
  params: Promise<{
    slug: string;
  }>;
};

export default async function RestaurantPage({ params }: RestaurantPageProps) {
  const { slug } = await params;
  let restaurant: RestaurantRecord | null = null;
  let databaseError = false;

  try {
    await connectToDatabase();
    restaurant = (await Restaurant.findOne({
      slug,
      isActive: true
    }).lean()) as unknown as RestaurantRecord | null;
  } catch (error) {
    if (isDatabaseConnectionError(error)) {
      databaseError = true;
    } else {
      throw error;
    }
  }

  if (databaseError) {
    return (
      <main className="shell">
        <div className="container">
          <section className="panel empty-state">
            <div className="eyebrow">QR Review Assistant</div>
            <h1 className="section-heading" style={{ marginTop: 16 }}>
              Reviews are temporarily unavailable.
            </h1>
            <p className="muted">
              The review service cannot reach its database right now. Please try again in
              a moment or ask the staff for help.
            </p>
          </section>
        </div>
      </main>
    );
  }

  if (!restaurant) {
    return (
      <main className="shell">
        <div className="container">
          <section className="panel empty-state">
            <div className="eyebrow">QR Review Assistant</div>
            <h1 className="section-heading" style={{ marginTop: 16 }}>
              This review page is unavailable.
            </h1>
            <p className="muted">
              The restaurant link may be inactive or incorrect. Please ask the staff for
              the latest QR code.
            </p>
          </section>
        </div>
      </main>
    );
  }

  return (
    <main className="shell">
      <div className="container split">
        <section className="panel hero-panel">
          <div className="eyebrow">Guest review flow</div>
          <h2 className="title" style={{ fontSize: "clamp(2.2rem, 6vw, 4rem)" }}>
            Quick words. Better reviews. Less friction.
          </h2>
          <p className="subtitle">
            Choose your rating, optionally add context, and we&apos;ll help turn it into a
            clean review draft you can post on Google in a few seconds.
          </p>
        </section>

        <ReviewAssistant
          restaurant={{
            name: restaurant.name,
            slug: restaurant.slug,
            googleReviewUrl: restaurant.googleReviewUrl,
            placeId: restaurant.placeId || ""
          }}
        />
      </div>
    </main>
  );
}
