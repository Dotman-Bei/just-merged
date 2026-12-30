import { type ReactNode, useEffect } from "react";
import { Link, NavLink, useLocation } from "react-router";
import { Couple, Star } from "./art.tsx";

export interface NavItem {
  to: string;
  label: string;
}

/** The sign, the counter and the exit: every page sits between these. */
export function Shell({ sign, left, right, children }: { sign: string; left: readonly NavItem[]; right: readonly NavItem[]; children: ReactNode }) {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  const links = (items: readonly NavItem[], className: string) => (
    <ul className={className}>
      {items.map(({ to, label }) => (
        <li key={to}>
          <NavLink to={to} end>
            {label}
          </NavLink>
        </li>
      ))}
    </ul>
  );
  return (
    <div className="shell">
      <a className="skip mono" href="#main">
        Skip to the page
      </a>
      <p className="sign mono">
        <Star /> {sign} <Star />
      </p>
      <header>
        <nav className="nav" aria-label="Main">
          {links(left, "nav-left")}
          <Link className="nav-logo" to="/" aria-label="Just Merged, lobby">
            <Couple joined />
          </Link>
          {links(right, "nav-right")}
        </nav>
      </header>
      <main id="main">{children}</main>
      <footer className="foot">
        <p className="lead">Two versions walk in. One walks out.</p>
        <ul className="mono">
          {[...left, ...right].map(({ to, label }) => (
            <li key={to}>
              <Link to={to}>{label}</Link>
            </li>
          ))}
        </ul>
        <p>The couples in the lobby are made up. The merging is real. Runs on Fly.io Sprites with Box, Gemini and Deepgram.</p>
      </footer>
    </div>
  );
}
