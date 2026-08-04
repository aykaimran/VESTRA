/**
 * The frame every admin screen sits in: the sidebar on the left, and the page
 * background, heading, and content on the right. Users and Support are listed
 * but not built yet, so they render disabled.
 */
import { useState, useEffect } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { useAuth } from "../context/AuthContext";
import { BRAND_NAME, STORAGE_KEYS } from "../config";
import AccountMenu from "../components/shared/AccountMenu";

const STORAGE_KEY = STORAGE_KEYS.adminSidebar;
const Icon = {
  dashboard:
    "M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6zM3.75 15.75A2.25 2.25 0 016 13.5h2.25a2.25 2.25 0 012.25 2.25V18A2.25 2.25 0 018.25 20.25H6A2.25 2.25 0 013.75 18v-2.25zM13.5 6a2.25 2.25 0 012.25-2.25H18A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 10.5h-2.25a2.25 2.25 0 01-2.25-2.25V6zM13.5 15.75a2.25 2.25 0 012.25-2.25H18a2.25 2.25 0 012.25 2.25V18A2.25 2.25 0 0118 20.25h-2.25A2.25 2.25 0 0113.5 18v-2.25z",
  products:
    "M3.75 6.75l8.25-4.5 8.25 4.5m-16.5 0v10.5l8.25 4.5 8.25-4.5V6.75m-16.5 0l8.25 4.5m0 0l8.25-4.5m-8.25 4.5v9",
  orders:
    "M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 12A1.125 1.125 0 0119.75 21.75H4.25a1.125 1.125 0 01-1.12-1.243l1.264-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119 1.007z",
  discount:
    "M15 8.25H9m6 3H9m3 6-3-3h1.5a3 3 0 1 0 0-6M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z",
  category:
    "M9.75 3.75a.75.75 0 01.75-.75h4.5a.75.75 0 01.75.75v7.5a.75.75 0 01-.75.75h-4.5a.75.75 0 01-.75-.75v-7.5zM3.75 12.75a.75.75 0 01.75-.75h4.5a.75.75 0 01.75.75v7.5a.75.75 0 01-.75.75h-4.5a.75.75 0 01-.75-.75v-7.5zM15.75 15.75a.75.75 0 01.75-.75h4.5a.75.75 0 01.75.75v4.5a.75.75 0 01-.75.75h-4.5a.75.75 0 01-.75-.75v-4.5z",
  reviews:
    "M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.562.562 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z",
  users:
    "M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z",
  support:
    "M8.625 12a.375.375 0 11-.75 0 .375.375 0 01.75 0zm3.75 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm3.75 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zM21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 01-2.555-.337A5.972 5.972 0 015.41 20.97a5.969 5.969 0 01-.474-.065 4.48 4.48 0 00.978-2.025c.09-.457-.133-.901-.467-1.226C3.93 16.178 3 14.189 3 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25z",
  logout:
    "M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15M18.75 15L21.75 12m0 0l-3-3m3 3H9",
  menu: "M3.75 6.75h16.5M3.75 12h16.5M3.75 17.25h16.5",
};

function Glyph({ path }) {
  return (
    <svg
      aria-hidden="true"
      className="h-5 w-5 shrink-0"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={1.5}
    >
      <path strokeLinecap="round" strokeLinejoin="round" d={path} />
    </svg>
  );
}

const NAV = [
  {
    items: [
      { to: "/admin", label: "Dashboard", icon: Icon.dashboard, end: true },
    ],
  },
  {
    heading: "Catalogue",
    items: [
      { to: "/admin/products", label: "Products", icon: Icon.products },
      { to: "/admin/categories", label: "Categories", icon: Icon.category },
      { to: "/admin/reviews", label: "Reviews", icon: Icon.reviews },
    ],
  },
  {
    heading: "Sales",
    items: [
      { to: "/admin/orders", label: "Orders", icon: Icon.orders },
      { to: "/admin/discounts", label: "Discounts", icon: Icon.discount },
    ],
  },
  {
    heading: "People",
    items: [
      { to: "/admin/users", label: "Users", icon: Icon.users },
      { label: "Support", icon: Icon.support, disabled: true },
    ],
  },
];

const ROW =
  "group relative flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-light tracking-wide transition-colors";

function Label({ text, expanded }) {
  if (expanded) return <span className="truncate">{text}</span>;
  return (
    <span
      role="tooltip"
      className="pointer-events-none absolute left-full top-1/2 z-[60] ml-3 -translate-y-1/2 whitespace-nowrap rounded-md border border-white/10 bg-stone px-2.5 py-1.5 text-xs font-light text-cream opacity-0 shadow-lg shadow-ink/50 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100"
    >
      {text}
    </span>
  );
}

function SectionHeading({ text, expanded }) {
  if (!expanded)
    return (
      <span
        aria-hidden="true"
        className="mx-2 mb-0.5 mt-2 block border-t border-white/10"
      />
    );

  return (
    <p className="px-3 pb-0.5 pt-2.5 text-[0.55rem] uppercase tracking-[0.2em] text-mist/40">
      {text}
    </p>
  );
}

function NavItem({ item, expanded }) {
  if (item.disabled)
    return (
      <span
        aria-disabled="true"
        className={`${ROW} cursor-not-allowed text-mist/30`}
      >
        <Glyph path={item.icon} />
        <Label text={`${item.label}`} expanded={expanded} />
        {expanded && (
          <span className="ml-auto text-[0.55rem] uppercase tracking-[0.15em] text-mist/30 bg-white/5 px-2 py-0.5 rounded-full border border-white/5">
            Soon
          </span>
        )}
      </span>
    );

  return (
    <NavLink
      to={item.to}
      end={item.end}
      aria-label={item.label}
      className={({ isActive }) =>
        `${ROW} ${
          isActive
            ? "bg-white/10 text-cream"
            : "text-mist hover:bg-white/5 hover:text-sand"
        }`
      }
      title={!expanded ? item.label : undefined}
    >
      <Glyph path={item.icon} />
      <Label text={item.label} expanded={expanded} />
    </NavLink>
  );
}

function SidebarNav({ expanded }) {
  return NAV.map((section) => (
    <div
      key={section.heading ?? "overview"}
      role="group"
      aria-label={section.heading}
      className="flex flex-col gap-0.5"
    >
      {section.heading && (
        <SectionHeading text={section.heading} expanded={expanded} />
      )}
      {section.items.map((item) => (
        <NavItem key={item.label} item={item} expanded={expanded} />
      ))}
    </div>
  ));
}

function LogoutButton({ expanded, onLogout }) {
  return (
    <button
      type="button"
      onClick={onLogout}
      aria-label="Logout"
      className={`${ROW} cursor-pointer text-mist hover:bg-red-500/10 hover:text-red-300`}
    >
      <Glyph path={Icon.logout} />
      <Label text="Logout" expanded={expanded} />
    </button>
  );
}

export default function AdminLayout({
  title,
  subtitle,
  action,
  children,
  titleSuffix,
}) {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [expanded, setExpanded] = useState(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    
    if (stored) {
      return stored === "expanded";
    }
    
    return true;
  });

  useEffect(() => {
    const loginSession = sessionStorage.getItem('adminLoginSession');
    const currentSession = user?.id ? `user_${user.id}` : null;
    
    if (currentSession && loginSession !== currentSession) {
      sessionStorage.setItem('adminLoginSession', currentSession);
      localStorage.setItem(STORAGE_KEY, "expanded");
      setExpanded(true);
    }
  }, [user]);

  const toggle = () => {
    setExpanded((open) => {
      const newState = !open;
      localStorage.setItem(STORAGE_KEY, newState ? "expanded" : "collapsed");
      return newState;
    });
  };

  const handleLogout = () => {
    sessionStorage.removeItem('adminLoginSession');
    logout();
    navigate("/");
  };

  return (
    <main className="min-h-screen bg-gradient-to-b from-stone/30 to-ink/90">
      <header className="fixed inset-x-0 top-0 z-50 flex h-16 items-center justify-between border-b border-white/10 bg-ink/80 px-4 backdrop-blur-md sm:px-6">
        <span className="font-display text-lg font-semibold tracking-[0.25em] text-cream">
          {BRAND_NAME}
          <span className="ml-2 text-xs font-light tracking-[0.2em] text-cream/70">
            ADMIN
          </span>
        </span>
        <AccountMenu user={user} onLogout={handleLogout} />
      </header>

      <aside
        className={`fixed bottom-0 left-0 top-16 z-40 flex flex-col border-r border-white/10 bg-ink/80 px-3 pb-4 pt-3 backdrop-blur-md transition-[width] duration-200  overflow-visible ${
          expanded ? "w-56" : "w-16"
        }`}
      >
        <div className="flex h-10 w-10 shrink-0 items-center justify-center">
          <button
            type="button"
            onClick={toggle}
            aria-label={expanded ? "Collapse sidebar" : "Expand sidebar"}
            aria-expanded={expanded}
            className="group relative flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-mist transition-colors hover:bg-white/5 hover:text-cream"
          >
            <Glyph path={Icon.menu} />
          </button>
        </div>

        <nav className="scroll-none flex min-h-0 flex-1 flex-col gap-0.5  overflow-visible overscroll-contain">
          <SidebarNav expanded={expanded} />
        </nav>

        <div className="mt-2 shrink-0 border-t border-white/10 pt-2">
          <LogoutButton expanded={expanded} onLogout={handleLogout} />
        </div>
      </aside>

      <div
        className={`w-full px-4 pb-12 pt-24 transition-[padding] duration-200 sm:px-6 ${
          expanded ? "pl-20 sm:pl-64" : "pl-20 sm:pl-24"
        }`}
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="font-sans text-3xl font-light tracking-tight text-cream sm:text-4xl">
                {title}
              </h1>
              {titleSuffix && titleSuffix}
            </div>
            {subtitle && (
              <p className="mt-1 text-sm font-light text-mist/70">{subtitle}</p>
            )}
          </div>
          {action}
        </div>

        {children}
      </div>
    </main>
  );
}
