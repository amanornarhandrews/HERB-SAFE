import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
// import { useTheme } from '../hooks/useTheme';

import { useTheme } from '../hooks/useTheme';
import { useLanguage } from '../context/LanguageContext';
import BackendStatus from './BackendStatus';
import AccountMenu from './AccountMenu';
import MobileNavDrawer from './MobileNavDrawer';
import './Layout.css';

const NAV = [
  { to: '/', label: 'Check', end: true },
  { to: '/chat', label: 'Ask HerbSafe', end: false },
];

function SunIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <circle cx="12" cy="12" r="4.2" />
      <path d="M12 2.6v2.2M12 19.2v2.2M21.4 12h-2.2M4.8 12H2.6M18.6 5.4l-1.6 1.6M7 17l-1.6 1.6M18.6 18.6L17 17M7 7L5.4 5.4" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
      <path d="M20 13.4A8.4 8.4 0 1 1 10.6 4a6.6 6.6 0 0 0 9.4 9.4Z" />
    </svg>
  );
}

export default function Layout() {
// export default function Layout({ language, setLanguage }){
  const location = useLocation();
  // const { theme, toggleTheme } = useTheme();
  const { theme, toggleTheme } = useTheme();
const { language, setLanguage } = useLanguage();
  const navRef = useRef(null);
  const [pill, setPill] = useState({ left: 0, width: 0, ready: false });
  const [drawerOpen, setDrawerOpen] = useState(false);

  // A route change (e.g. tapping a drawer link) should always close the drawer.
  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  // Slide the active-nav indicator to whichever link is current.
  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const active = nav.querySelector('a.is-active');
    if (!active) return;
    const move = () => setPill({ left: active.offsetLeft, width: active.offsetWidth, ready: true });
    move();
    window.addEventListener('resize', move);
    return () => window.removeEventListener('resize', move);
  }, [location.pathname]);

  // The chat is an app-shell view: it claims the full viewport height and
  // manages its own scrolling, rather than being a document that grows.
  const isChat = location.pathname.startsWith('/chat');

  return (
    <div className={`layout${isChat ? " layout--chat" : ""}`}>
      <div className="layout__aurora" aria-hidden="true">
        <span className="layout__blob layout__blob--a" />
        <span className="layout__blob layout__blob--b" />
        <span className="layout__blob layout__blob--c" />
      </div>

      <MobileNavDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        language={language}
        setLanguage={setLanguage}
        theme={theme}
        toggleTheme={toggleTheme}
      />

      <header className="layout__header">
        <div className="layout__header-inner">
          <button
            type="button"
            className="layout__menu-btn"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open menu"
            aria-haspopup="menu"
            aria-expanded={drawerOpen}
          >
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>

          <NavLink to="/" className="layout__brand" aria-label="HerbSafe home">
            <span className="layout__mark" aria-hidden="true">
              <svg width="26" height="26" viewBox="0 0 28 28" fill="none">
                <path
                  d="M14 25c0-7 4-11 9-14-2 8-4 12-9 14Z"
                  fill="currentColor"
                  opacity="0.95"
                />
                <path
                  d="M14 25c0-7-4-11-9-14 2 8 4 12 9 14Z"
                  fill="currentColor"
                  opacity="0.6"
                />
              </svg>
            </span>
            <span className="layout__name">
              HerbSafe
              <span className="layout__tag">beta</span>
            </span>
          </NavLink>

          <nav className="layout__nav" ref={navRef} aria-label="Primary">
            <span
              className="layout__nav-pill"
              aria-hidden="true"
              style={{
                transform: `translateX(${pill.left}px)`,
                width: `${pill.width}px`,
                opacity: pill.ready ? 1 : 0,
              }}
            />
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => (isActive ? "is-active" : "")}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* <div className="layout__actions">
            <button
              type="button"
              className="layout__theme"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            >
              // keyed so the icon re-mounts and replays its swap animation 
              <span className="layout__theme-icon" key={theme}>
                {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
              </span>
            </button>
            <AccountMenu />
          </div> */}

          <div className="layout__actions">
            <div className="layout__language-toggle">
              <button
                type="button"
                className={language === "en" ? "active" : ""}
                onClick={() => setLanguage("en")}
              >
                EN
              </button>

              <button
                type="button"
                className={language === "tw" ? "active" : ""}
                onClick={() => setLanguage("tw")}
              >
                TW
              </button>
            </div>

            <button
              type="button"
              className="layout__theme"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
              title={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
            >
              <span className="layout__theme-icon" key={theme}>
                {theme === "dark" ? <SunIcon /> : <MoonIcon />}
              </span>
            </button>

            <AccountMenu />
          </div>
        </div>
      </header>

      <BackendStatus />

      {/* keyed on the path so each route animates in on navigation */}
      <main className="layout__main" key={location.pathname}>
        <Outlet />
      </main>

      <footer className="layout__footer">
        <span className="layout__footer-dot" aria-hidden="true" />
        Demo dataset for educational purposes &middot; Not a substitute for
        professional medical advice
      </footer>

      <nav className="layout__tabbar" aria-label="Primary mobile">
        {NAV.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) => (isActive ? "is-active" : "")}
          >
            {item.label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}