/**
 * The frame every admin screen sits in: page background, heading, and the tabs
 * between Products and Orders.
 */
import { NavLink } from "react-router-dom";

const TABS = [
  { to: "/admin/products", label: "Products" },
  { to: "/admin/orders", label: "Orders" },
];

export default function AdminLayout({ title, subtitle, action, children }) {
  return (
    <main className="min-h-screen bg-gradient-to-b from-stone/30 to-ink/90">
      <div className="w-full px-4 sm:px-6 lg:px-8 pt-20 sm:pt-24 lg:pt-28 pb-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-sans text-3xl font-light tracking-tight text-cream sm:text-4xl">
              {title}
            </h1>
            {subtitle && (
              <p className="mt-1 text-sm font-light text-mist/70">{subtitle}</p>
            )}
          </div>
          {action}
        </div>

        <nav className="mt-6 flex gap-1 border-b border-white/10">
          {TABS.map((tab) => (
            <NavLink
              key={tab.to}
              to={tab.to}
              className={({ isActive }) =>
                `-mb-px border-b px-4 py-3 text-sm font-light tracking-wide transition-colors ${
                  isActive
                    ? "border-cream text-cream"
                    : "border-transparent text-mist hover:text-sand"
                }`
              }
            >
              {tab.label}
            </NavLink>
          ))}
        </nav>

        {children}
      </div>
    </main>
  );
}
