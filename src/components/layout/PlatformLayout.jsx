import { useEffect, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { clearPlatformSession, getPlatformUser } from "../../auth/session";
import { listCompanies } from "../../api/companies";
import { listSignupLeads } from "../../api/signupLeads";
import { NEW_ITEMS_EVENT, countNewSince, getLastSeen } from "../../lib/newItems";

const ICONS = {
  dashboard: "M4 13h6V4H4zM14 20h6v-9h-6zM4 20h6v-3H4zM14 7h6V4h-6z",
  companies: "M4 20V6l8-3 8 3v14M9 20v-5h6v5M8 9h1M15 9h1M8 13h1M15 13h1",
  signups: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM19 8v6M22 11h-6",
  integrations: "M8 7V3M16 7V3M6 7h12v4a6 6 0 0 1-12 0zM12 17v4",
  settings: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z",
};

const links = [
  { to: "/platform", label: "Dashboard", icon: "dashboard", end: true },
  { to: "/platform/companies", label: "Companies", icon: "companies", newKey: "companies" },
  { to: "/platform/signups", label: "Incomplete signups", icon: "signups", newKey: "signups" },
  { to: "/platform/integrations", label: "Integrations", icon: "integrations" },
  { to: "/platform/settings", label: "Settings", icon: "settings" },
];

function NavIcon({ name }) {
  return (
    <svg className="nav-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d={ICONS[name]} />
    </svg>
  );
}

const REFRESH_MS = 60_000;

/** Companies / incomplete signups created since this admin last opened that page. */
function useNewCounts(userId) {
  const [counts, setCounts] = useState({ companies: 0, signups: 0 });
  useEffect(() => {
    let cancelled = false;
    let rows = { companies: [], signups: [] };
    const recount = () => {
      if (cancelled) return;
      setCounts({
        companies: countNewSince(rows.companies, getLastSeen("companies", userId)),
        signups: countNewSince(rows.signups, getLastSeen("signups", userId), "createdAt"),
      });
    };
    async function load() {
      const [companies, signups] = await Promise.allSettled([listCompanies(), listSignupLeads({ status: "incomplete" })]);
      rows = {
        companies: companies.status === "fulfilled" ? companies.value?.data || [] : rows.companies,
        signups: signups.status === "fulfilled" ? signups.value?.data || [] : rows.signups,
      };
      recount();
    }
    void load();
    const timer = window.setInterval(() => void load(), REFRESH_MS);
    window.addEventListener(NEW_ITEMS_EVENT, recount);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      window.removeEventListener(NEW_ITEMS_EVENT, recount);
    };
  }, [userId]);
  return counts;
}

function NewBadge({ count }) {
  if (!count) return null;
  return (
    <span className="nav-badge" aria-label={`${count} new`}>
      {count > 99 ? "99+" : count}
    </span>
  );
}

export function PlatformLayout({ children }) {
  const navigate = useNavigate();
  const user = getPlatformUser();
  const displayName = user?.name || user?.email || "Platform Super Admin";
  const newCounts = useNewCounts(user?.id || user?.email || "");

  function logout() {
    clearPlatformSession();
    navigate("/login", { replace: true });
  }

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand__mark" aria-hidden="true">M</span>
          <div>
            <div className="eyebrow brand__eyebrow">SaaS operator</div>
            <h2 className="brand__title">Super Admin</h2>
            <small>Modeer · Modeer WhatsApp</small>
          </div>
        </div>
        <nav className="nav stack">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) => (isActive ? "active" : "")}
            >
              <NavIcon name={link.icon} />
              {link.label}
              {link.newKey ? <NewBadge count={newCounts[link.newKey]} /> : null}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar__user">
          <span className="avatar avatar--sidebar" aria-hidden="true">
            {String(displayName).trim().charAt(0).toUpperCase()}
          </span>
          <span className="sidebar__user-name" title={displayName}>{displayName}</span>
        </div>
      </aside>
      <div className="main">
        <div className="mobile-nav">
          {links.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.end}>
              {link.label}
              {link.newKey ? <NewBadge count={newCounts[link.newKey]} /> : null}
            </NavLink>
          ))}
        </div>
        <header className="topbar">
          <div>
            <div className="eyebrow">Signed in</div>
            <strong>{displayName}</strong>
          </div>
          <button className="btn btn-secondary" type="button" onClick={logout}>
            Logout
          </button>
        </header>
        <div className="content">{children}</div>
      </div>
    </div>
  );
}
