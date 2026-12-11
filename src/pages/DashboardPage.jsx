import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { listCompanies } from "../api/companies";
import { AccountStatusBadge, Banner, ProductBadge } from "../components/ui/Feedback.jsx";
import { formatDate } from "../lib/providers";
import { normalizeStatus, summarizeCompanies } from "../lib/products";

function share(part, total) {
  if (!total) return 0;
  return (part / total) * 100;
}

export function DashboardPage() {
  const [stats, setStats] = useState(null);
  const [recent, setRecent] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();
    async function load() {
      try {
        const companiesRes = await listCompanies({ signal: controller.signal });
        const companies = companiesRes.data || [];
        if (cancelled) return;
        setRecent(companies.slice(0, 6));
        setStats({
          ...summarizeCompanies(companies),
          totalIntegrations: companies.reduce(
            (sum, row) => sum + Number(row.integrationsCount || 0),
            0,
          ),
        });
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, []);

  if (loading) return <p className="muted">Loading dashboard…</p>;
  if (error) return <Banner>{error}</Banner>;

  return (
    <div className="stack stack-lg">
      <div className="spread">
        <div>
          <p className="eyebrow">Overview</p>
          <h1>Platform dashboard</h1>
        </div>
        <Link className="btn btn-primary" to="/platform/companies/new">
          Create company manually
        </Link>
      </div>

      <div className="cards">
        <div className="card stat-card">
          <div className="muted">Total companies</div>
          <div className="stat">{stats.total}</div>
          <div className="muted small">{stats.totalIntegrations} integration connections</div>
        </div>
        <Link className="card stat-card stat-card--modeer" to="/platform/companies">
          <div className="muted">Modeer</div>
          <div className="stat">{stats.modeer}</div>
          <div className="muted small">Full ERP companies</div>
        </Link>
        <Link className="card stat-card stat-card--whatsapp" to="/platform/companies">
          <div className="muted">Modeer WhatsApp</div>
          <div className="stat">{stats.whatsapp}</div>
          <div className="muted small">WhatsApp-only companies</div>
        </Link>
        <div className="card stat-card stat-card--warn">
          <div className="muted">Pending activation</div>
          <div className="stat">{stats.pending}</div>
          <div className="muted small">
            {stats.active} active · {stats.suspended} suspended
          </div>
        </div>
      </div>

      <section className="panel stack">
        <div className="spread">
          <h2>Companies by product</h2>
          <span className="muted small">{stats.total} total</span>
        </div>
        <div className="split-bar" role="img" aria-label={`${stats.modeer} Modeer, ${stats.whatsapp} WhatsApp`}>
          <span className="split-bar__part split-bar__part--modeer" style={{ width: `${share(stats.modeer, stats.total)}%` }} />
          <span className="split-bar__part split-bar__part--whatsapp" style={{ width: `${share(stats.whatsapp, stats.total)}%` }} />
        </div>
        <div className="wrap">
          <ProductBadge product="modeer" /> <span className="muted small">{stats.modeer}</span>
          <ProductBadge product="whatsapp" /> <span className="muted small">{stats.whatsapp}</span>
        </div>
      </section>

      <section className="panel stack">
        <div className="spread">
          <h2>Recent companies</h2>
          <Link className="link" to="/platform/companies">View all</Link>
        </div>
        {recent.length === 0 ? (
          <p className="muted">No companies yet.</p>
        ) : (
          <div className="list">
            {recent.map((company) => (
              <Link className="list-row" key={company.id} to={`/platform/companies/${company.id}`}>
                <span className={`avatar avatar--${company.product === "whatsapp" ? "whatsapp" : "modeer"}`} aria-hidden="true">
                  {String(company.name || "?").trim().charAt(0).toUpperCase()}
                </span>
                <span className="list-row__main">
                  <strong>{company.name}</strong>
                  <span className="muted small">{company.slug}</span>
                </span>
                <ProductBadge product={company.product} />
                <AccountStatusBadge status={normalizeStatus(company)} />
                <span className="muted small list-row__date">{formatDate(company.created_at)}</span>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
