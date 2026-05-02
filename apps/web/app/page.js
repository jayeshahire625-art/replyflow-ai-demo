import Link from "next/link";

export default function LandingPage() {
  return (
    <main className="landing-shell">
      <section className="landing-hero">
        <div className="hero-copy">
          <span className="eyebrow">ReplyFlow AI</span>
          <h1>Messaging workflows that feel smart, without paid AI APIs.</h1>
          <p>
            Run a public SaaS demo with a unified inbox, CRM-lite workflows, tone-based reply suggestions,
            auto-tagging, and mock analytics powered entirely by local rule logic.
          </p>
          <div className="hero-actions">
            <Link className="primary-button" href="/dashboard">
              Open Demo Workspace
            </Link>
            <a className="secondary-button" href="#deployment">
              Deployment Highlights
            </a>
          </div>
        </div>
        <div className="hero-preview">
          <div className="preview-card">
            <div className="preview-bar">
              <span className="status-dot" />
              <span>Live SaaS Demo</span>
            </div>
            <div className="preview-thread">
              <strong>Priya Sharma</strong>
              <p>Can you share the price and let me know if this is available this week?</p>
            </div>
            <div className="preview-reply">
              <span>Suggested reply</span>
              <p>Our pricing starts from ₹999. Let me know your requirements.</p>
            </div>
          </div>
        </div>
      </section>

      <section id="deployment" className="landing-band">
        <div>
          <span className="eyebrow">Production Ready</span>
          <h2>Prepared for Vercel, Render, Railway, Supabase, or Neon.</h2>
        </div>
        <div className="deployment-grid">
          <article>
            <h3>Next.js frontend</h3>
            <p>App Router, env-based API URLs, responsive dashboard routes, and deployable Vercel config.</p>
          </article>
          <article>
            <h3>Express backend</h3>
            <p>Cookie auth, dynamic port handling, CORS by domain, and structured error responses.</p>
          </article>
          <article>
            <h3>Hosted Postgres</h3>
            <p>Schema file, runtime migrations, seeded demo account, and a mock storage fallback for previews.</p>
          </article>
        </div>
      </section>
    </main>
  );
}
