type LoginPageProps = {
  searchParams: Promise<{
    error?: string;
    next?: string;
  }>;
};

export default async function AdminLoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const hasError = params.error === "invalid";
  const nextPath = params.next || "/admin";

  return (
    <main className="shell">
      <div className="container" style={{ maxWidth: 520 }}>
        <section className="panel hero-panel stack">
          <div className="eyebrow">Internal access</div>
          <h1 className="section-heading">Admin login</h1>
          <p className="muted">
            Sign in with the configured admin password to manage restaurant QR pages.
          </p>

          {hasError ? (
            <div className="status status-error">
              The password was incorrect. Please try again.
            </div>
          ) : null}

          <form className="stack" action="/api/auth/login" method="POST">
            <input type="hidden" name="next" value={nextPath} />
            <div className="field">
              <label htmlFor="password">Admin password</label>
              <input
                id="password"
                className="input"
                name="password"
                type="password"
                placeholder="Enter admin password"
                required
              />
            </div>
            <button className="button button-primary" type="submit">
              Sign in
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}
