import { createRestaurantAction, updateRestaurantAction } from "./actions";
import { requireAdminSession } from "@/lib/auth";
import { connectToDatabase, isDatabaseConnectionError } from "@/lib/db";
import { Restaurant, type RestaurantRecord } from "@/lib/models/Restaurant";
import { headers } from "next/headers";
import QRCode from "qrcode";
import { RestaurantNameSlugFields } from "@/components/restaurant-name-slug-fields";

async function getAppBaseUrl() {
  const requestHeaders = await headers();
  const host = requestHeaders.get("x-forwarded-host") || requestHeaders.get("host");
  if (host) {
    const protocol =
      requestHeaders.get("x-forwarded-proto") ||
      (host.includes("localhost") || host.startsWith("127.0.0.1") ? "http" : "https");

    return `${protocol}://${host}`.replace(/\/$/, "");
  }

  const configuredUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configuredUrl) {
    return configuredUrl.replace(/\/$/, "");
  }

  return "http://localhost:3000";
}

export default async function AdminDashboardPage() {
  await requireAdminSession();
  const appBaseUrl = await getAppBaseUrl();
  let restaurants: RestaurantRecord[] = [];
  let databaseError = "";

  try {
    await connectToDatabase();
    restaurants = (await Restaurant.find({})
      .sort({ createdAt: -1 })
      .lean()) as unknown as RestaurantRecord[];
  } catch (error) {
    if (isDatabaseConnectionError(error)) {
      databaseError = error.message;
    } else {
      throw error;
    }
  }

  const restaurantsWithQr = await Promise.all(
    restaurants.map(async (restaurant) => {
      const qrUrl = `${appBaseUrl}/r/${restaurant.slug}`;
      const qrCodeDataUrl = await QRCode.toDataURL(qrUrl, {
        width: 240,
        margin: 1
      });

      return {
        ...restaurant,
        qrUrl,
        qrCodeDataUrl
      };
    })
  );
  const activeCount = restaurantsWithQr.filter((restaurant) => restaurant.isActive).length;

  return (
    <main className="shell">
      <div className="container stack">
        <section className="panel hero-panel admin-hero">
          <div className="admin-hero-copy">
            <div>
              <div className="eyebrow">Restaurant admin</div>
              <h1 className="section-heading" style={{ marginTop: 14 }}>
                Manage QR review pages
              </h1>
              <p className="muted">
                Create restaurant records, edit review links, and share a QR target URL
                for each location.
              </p>
            </div>

            <div className="admin-stats">
              <div className="admin-stat">
                <span className="admin-stat-value">{restaurantsWithQr.length}</span>
                <span className="admin-stat-label">Locations</span>
              </div>
              <div className="admin-stat">
                <span className="admin-stat-value">{activeCount}</span>
                <span className="admin-stat-label">Active pages</span>
              </div>
              <div className="admin-stat">
                <span className="admin-stat-value mono">/r/slug</span>
                <span className="admin-stat-label">QR pattern</span>
              </div>
            </div>
          </div>

          <form action="/api/auth/logout" method="POST" className="admin-hero-action">
            <div className="micro muted">Signed in as admin</div>
            <div style={{ height: 10 }} />
            <div>
              <button className="button button-secondary" type="submit">
                Log out
              </button>
            </div>
          </form>
        </section>

        {databaseError ? (
          <section className="status status-error">
            MongoDB is not reachable, so restaurant records cannot load yet.{" "}
            <span className="mono">{databaseError}</span>
          </section>
        ) : null}

        <section className="admin-grid">
          <article className="card admin-sidebar-card">
            <div className="admin-card-header">
              <div>
                <div className="eyebrow">New location</div>
                <h2 className="section-title" style={{ marginTop: 14 }}>
                  Add restaurant
                </h2>
              </div>
              <p className="muted micro">
                Create a restaurant once, then print the generated QR and place it on
                tables, bills, or counters.
              </p>
            </div>

            <form className="stack" action={createRestaurantAction}>
              <RestaurantNameSlugFields nameId="name" slugId="slug" />

              <div className="field">
                <label htmlFor="googleReviewUrl">Google review URL</label>
                <input
                  id="googleReviewUrl"
                  className="input"
                  name="googleReviewUrl"
                  placeholder="https://g.page/r/..."
                  required
                />
              </div>

              <div className="field">
                <label htmlFor="placeId">Google Place ID. Optional.</label>
                <input
                  id="placeId"
                  className="input mono"
                  name="placeId"
                  placeholder="ChIJ..."
                />
              </div>

              <label className="toggle-field">
                <input defaultChecked name="isActive" type="checkbox" />
                <span className="toggle-ui" aria-hidden="true">
                  <span className="toggle-knob" />
                </span>
                <span>
                  <span className="toggle-label">QR page active</span>
                  <span className="toggle-hint">Enabled by default for new restaurants.</span>
                </span>
              </label>

              <div className="admin-helper-list">
                <div className="admin-helper-item">Guests scan the QR and land on `/r/slug`.</div>
                <div className="admin-helper-item">The page helps them draft a review before redirecting to Google.</div>
                <div className="admin-helper-item">You can update the slug or review URL anytime later.</div>
              </div>

              <button
                className="button button-primary button-block"
                type="submit"
                disabled={Boolean(databaseError)}
              >
                Save restaurant
              </button>
            </form>
          </article>

          <article className="admin-list">
            {databaseError ? (
              <section className="panel empty-state">
                <h2 className="section-title">Database unavailable</h2>
                <p className="muted">
                  Start MongoDB or point <span className="mono">MONGODB_URI</span> at a
                  running database, then refresh this page.
                </p>
              </section>
            ) : restaurants.length === 0 ? (
              <section className="panel empty-state">
                <h2 className="section-title">No restaurants yet</h2>
                <p className="muted">
                  Add the first restaurant record to generate a live QR destination page.
                </p>
              </section>
            ) : (
              restaurantsWithQr.map((restaurant) => {
                return (
                  <details className="admin-item admin-disclosure" key={String(restaurant._id)}>
                    <summary className="admin-summary">
                      <div className="admin-summary-copy">
                        <div className="admin-summary-title-row">
                          <div>
                            <div className="micro muted">Restaurant</div>
                            <h3>{restaurant.name}</h3>
                          </div>
                          <span
                            className={`status-pill ${
                              restaurant.isActive ? "status-pill-active" : "status-pill-inactive"
                            }`}
                          >
                            {restaurant.isActive ? "Active" : "Inactive"}
                          </span>
                        </div>

                        <div className="admin-summary-meta">
                          <span className="admin-chip mono">/r/{restaurant.slug}</span>
                          <span className="micro muted">Tap to expand QR, links, and settings</span>
                        </div>
                      </div>

                      <div className="admin-summary-qr">
                        <img
                          src={restaurant.qrCodeDataUrl}
                          alt={`QR code for ${restaurant.name}`}
                          className="qr-preview qr-preview-mini"
                        />
                      </div>
                    </summary>

                    <div className="admin-disclosure-body">
                      <div className="admin-item-top">
                        <div className="stack admin-item-summary">
                          <div className="admin-link-card">
                            <div className="micro muted">Public QR destination</div>
                            <p className="qr-link mono">{restaurant.qrUrl}</p>
                            <p className="micro muted">
                              This QR opens the restaurant review page at{" "}
                              <span className="mono">/r/{restaurant.slug}</span>.
                            </p>
                          </div>

                          <div className="row admin-action-row">
                            <a
                              className="button button-secondary"
                              href={restaurant.qrCodeDataUrl}
                              download={`${restaurant.slug}-review-qr.png`}
                            >
                              Download QR
                            </a>
                            <a
                              className="button button-secondary"
                              href={restaurant.qrUrl}
                              target="_blank"
                              rel="noreferrer"
                            >
                              Open review page
                            </a>
                          </div>
                        </div>

                        <div className="qr-preview-wrap">
                          <div className="micro muted">QR preview</div>
                          <img
                            src={restaurant.qrCodeDataUrl}
                            alt={`QR code for ${restaurant.name}`}
                            className="qr-preview"
                          />
                        </div>
                      </div>

                      <form className="stack admin-edit-form" action={updateRestaurantAction}>
                        <input type="hidden" name="id" value={String(restaurant._id)} />
                        <div className="admin-form-title-row">
                          <div>
                            <div className="eyebrow">Edit details</div>
                            <h4 className="admin-subtitle">Review page settings</h4>
                          </div>
                        </div>

                        <RestaurantNameSlugFields
                          initialName={restaurant.name}
                          initialSlug={restaurant.slug}
                          nameId={`name-${restaurant.slug}`}
                          slugId={`slug-${restaurant.slug}`}
                        />

                        <div className="field">
                          <label>Google review URL</label>
                          <input
                            className="input"
                            name="googleReviewUrl"
                            defaultValue={restaurant.googleReviewUrl}
                            required
                          />
                        </div>

                        <div className="field">
                          <label>Place ID. Optional.</label>
                          <input
                            className="input mono"
                            name="placeId"
                            defaultValue={restaurant.placeId || ""}
                          />
                        </div>

                        <label className="toggle-field">
                          <input
                            name="isActive"
                            type="checkbox"
                            defaultChecked={Boolean(restaurant.isActive)}
                          />
                          <span className="toggle-ui" aria-hidden="true">
                            <span className="toggle-knob" />
                          </span>
                          <span>
                            <span className="toggle-label">QR page active</span>
                            <span className="toggle-hint">
                              Turn this off to temporarily stop scans for this restaurant.
                            </span>
                          </span>
                        </label>

                        <div className="row">
                          <button className="button button-primary" type="submit">
                            Update
                          </button>
                        </div>
                      </form>
                    </div>
                  </details>
                );
              })
            )}
          </article>
        </section>
      </div>
    </main>
  );
}
