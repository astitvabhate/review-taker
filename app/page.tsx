import Link from "next/link";

export default function HomePage() {
  return (
    <main className="shell">
      <div className="container hero">
        <section className="panel hero-panel">
          <div className="eyebrow">QR Review Assistant</div>
          <h1 className="title">Turn table-side QR scans into smoother Google reviews.</h1>
          <p className="subtitle">
            Guests scan, rate, choose a polished suggestion, and head straight to your
            Google review page with the text already copied for them.
          </p>
        </section>

        <section className="card">
          <h2 className="section-heading">What this app includes</h2>
          <div className="stack muted">
            <p>Public QR pages for each restaurant slug.</p>
            <p>Gemini-generated review suggestions based on star rating and notes.</p>
            <p>Copy-and-redirect handoff to Google Reviews.</p>
            <p>Simple admin dashboard for restaurant records.</p>
          </div>
          <div className="row" style={{ marginTop: 18 }}>
            <Link className="button button-primary" href="/admin/login">
              Open admin
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
