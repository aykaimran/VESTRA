/**
 * The admin landing screen at /admin: four headline KPIs, a revenue trend
 * beside a fixed seven-day summary, then the newest orders beside the best
 * sellers.
 */
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import AdminLayout from "../../layouts/AdminLayout";
import {
  fetchDashboardKpis,
  fetchDashboardWeeklyStats,
  fetchDashboardRecent,
} from "../../api/admin";
import { useQueryState } from "../../hooks/useQueryState";
import {
  formatCompactPrice,
  formatCount,
  formatPrice,
} from "../../utils/format";
import StatusBadge from "../OrderStatus";
import RevenueChart from "./RevenueChart";

const RANGES = [
  { value: "1d", label: "1 day" },
  { value: "7d", label: "7 days" },
  { value: "30d", label: "30 days" },
];

const WEEK_DAYS = 7;

const RANGE_HINT = {
  "1d": "Last 1 day",
  "7d": "Last 7 days",
  "30d": "Last 30 days",
};

const ACCENT = {
  revenue: "#3987e5",
  orders: "#199e70",
  average: "#c98500",
  customers: "#d55181",
};

const ICON = {
  revenue:
    "M12 6v12m-3-2.818l.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33",
  orders:
    "M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 12A1.125 1.125 0 0119.75 21.75H4.25a1.125 1.125 0 01-1.12-1.243l1.264-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119 1.007z",
  average:
    "M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z",
  customers:
    "M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z",
};

const CARD =
  "flex h-full flex-col rounded-2xl border border-white/10 bg-white/[0.02]";

const CARD_HEAD =
  "flex items-baseline justify-between gap-3 border-b border-white/10 px-5 py-3.5";

const CARD_TITLE = "text-sm font-medium tracking-wide text-cream";

const CARD_NOTE = "text-[0.65rem] uppercase tracking-[0.15em] text-mist/60";

function RangeFilter({ value, onChange, busy }) {
  return (
    <div
      role="group"
      aria-label="Date range"
      className="flex flex-wrap gap-1 rounded-xl border border-white/10 bg-white/[0.02] p-1"
    >
      {RANGES.map((range) => {
        const active = range.value === value;
        return (
          <button
            key={range.value}
            type="button"
            onClick={() => onChange(range.value)}
            aria-pressed={active}
            disabled={busy}
            className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium tracking-wide transition-colors disabled:cursor-not-allowed ${
              active
                ? "bg-cream text-ink"
                : "text-mist hover:bg-white/5 hover:text-cream"
            }`}
          >
            {range.label}
          </button>
        );
      })}
    </div>
  );
}

function Kpi({ label, value, hint, accent, icon, title }) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-white/[0.02] p-5">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full opacity-20 blur-2xl"
        style={{ backgroundColor: accent }}
      />
      <div className="relative flex items-center gap-3">
        <span
          aria-hidden="true"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
          style={{ backgroundColor: `${accent}24`, color: accent }}
        >
          <svg
            className="h-5 w-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.5}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d={icon} />
          </svg>
        </span>
        <p className="text-[0.65rem] uppercase tracking-[0.15em] text-mist/70">
          {label}
        </p>
      </div>
      <p
        title={title}
        className="relative mt-4 truncate text-3xl font-light text-cream"
      >
        {value}
      </p>
      <p className="relative mt-1 text-xs font-light text-mist/60">{hint}</p>
    </div>
  );
}

function WeekFigure({ label, value, accent }) {
  return (
    <div>
      <div className="flex items-center gap-2">
        <span
          aria-hidden="true"
          className="h-2 w-2 shrink-0 rounded-full"
          style={{ backgroundColor: accent }}
        />
        <p className="text-[0.65rem] uppercase tracking-[0.15em] text-mist/60">
          {label}
        </p>
      </div>
      <p className="mt-1.5 text-2xl font-light tabular-nums text-cream">
        {value}
      </p>
    </div>
  );
}
function RecentOrders({ orders }) {
  return (
    <section className={`${CARD} h-full`}>
      <div className={CARD_HEAD}>
        <h2 className={CARD_TITLE}>Recent orders</h2>
        <span className={CARD_NOTE}>Latest</span>
      </div>

      {orders.length === 0 ? (
        <p className="flex flex-1 items-center justify-center px-5 py-10 text-center text-sm font-light text-mist/70">
          No orders in this period.
        </p>
      ) : (
        <ul className="flex-1">
          {orders.map((order) => (
            <li
              key={order.id}
              className="border-b border-white/5 last:border-b-0"
            >
              <Link
                to={`/admin/orders?search=${encodeURIComponent(order.orderNo)}&order=${order.id}`}
                aria-label={`Open ${order.orderNo} in the order book`}
                className="flex items-center justify-between gap-3 px-5 py-3 transition-colors hover:bg-white/[0.04] focus-visible:bg-white/[0.04] focus-visible:outline-none"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-light text-cream">
                    {order.orderNo}
                  </p>
                  <p className="truncate text-xs font-light text-mist/60">
                    {order.customerName}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <StatusBadge status={order.status} />
                  <span className="w-28 text-right text-sm font-light tabular-nums text-cream">
                    {formatPrice(order.total)}
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
function BestSellers({ products }) {
  return (
    <section className={`${CARD} h-full`}>
      <div className={CARD_HEAD}>
        <h2 className={CARD_TITLE}>Best selling products</h2>
        <span className={CARD_NOTE}>By units</span>
      </div>

      {products.length === 0 ? (
        <p className="flex flex-1 items-center justify-center px-5 py-10 text-center text-sm font-light text-mist/70">
          Nothing sold in this period.
        </p>
      ) : (
        <ul className="flex-1">
          {products.map((product, index) => (
            <li
              key={product.id}
              className="border-b border-white/5 last:border-b-0"
            >
              <Link
                to={`/admin/products?search=${encodeURIComponent(product.name)}&product=${product.id}`}
                className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-white/[0.04] focus-visible:bg-white/[0.04] focus-visible:outline-none"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/10 text-xs font-light tabular-nums text-mist">
                  {index + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-light text-cream">
                    {product.name}
                  </p>
                  <p className="truncate text-xs font-light text-mist/60">
                    {formatPrice(product.price)}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-sm font-light tabular-nums text-cream">
                    {formatCount(product.unitsSold)}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function DashboardSkeleton() {
  return (
    <div className="mt-8 space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((tile) => (
          <div
            key={tile}
            className="h-32 animate-pulse rounded-2xl border border-white/10 bg-stone/60"
          />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="h-80 animate-pulse rounded-2xl border border-white/10 bg-stone/60 lg:col-span-2" />
        <div className="h-80 animate-pulse rounded-2xl border border-white/10 bg-stone/60" />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        {[0, 1].map((panel) => (
          <div
            key={panel}
            className="h-72 animate-pulse rounded-2xl border border-white/10 bg-stone/60"
          />
        ))}
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  const [range, setRange] = useQueryState("range", "1d");
  const [kpisData, setKpisData] = useState(null);
  const [weeklyStats, setWeeklyStats] = useState(null);
  const [recentData, setRecentData] = useState(null);
  const [status, setStatus] = useState({ loading: true, error: "" });

  // Initial load for non-filterable sections: weeklyStats & recentData
  useEffect(() => {
    let ignore = false;

    fetchDashboardWeeklyStats()
      .then((weekly) => {
        if (!ignore) setWeeklyStats(weekly);
      })
      .catch((err) => {
        if (!ignore) console.error("Dashboard weekly stats load error:", err);
      });

    fetchDashboardRecent()
      .then((recent) => {
        if (!ignore) setRecentData(recent);
      })
      .catch((err) => {
        if (!ignore) console.error("Dashboard recent stats load error:", err);
      });

    return () => {
      ignore = true;
    };
  }, []);

  // Time-filtered KPIs & Revenue Chart
  useEffect(() => {
    let ignore = false;
    setStatus((current) => ({ ...current, error: "" }));

    fetchDashboardKpis(range)
      .then((data) => {
        if (ignore) return;
        setKpisData(data);
        setStatus({ loading: false, error: "" });
      })
      .catch((err) => {
        if (ignore) return;
        setStatus({ loading: false, error: err.message });
      });

    return () => {
      ignore = true;
    };
  }, [range]);

  const summary = kpisData?.summary;
  const revenueChart = kpisData?.revenueChart;

  return (
    <AdminLayout
      title="Dashboard"
      subtitle="How the shop is trading."
      action={
        <RangeFilter
          value={range}
          onChange={setRange}
          busy={status.loading && !kpisData}
        />
      }
    >
      {status.loading && !kpisData && <DashboardSkeleton />}

      {status.error && (
        <p
          role="alert"
          className="mt-6 rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm font-light text-red-400"
        >
          {status.error}
        </p>
      )}

      {kpisData && !status.error && (
        <div
          className={`transition-opacity duration-200 ${
            status.loading ? "opacity-50" : "opacity-100"
          }`}
        >
          <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Kpi
              label="Total revenue"
              value={formatCompactPrice(summary?.totalRevenue ?? 0)}
              title={formatPrice(summary?.totalRevenue ?? 0)}
              hint={RANGE_HINT[range]}
              accent={ACCENT.revenue}
              icon={ICON.revenue}
            />
            <Kpi
              label="Total orders"
              value={formatCount(summary?.totalOrders ?? 0)}
              hint={RANGE_HINT[range]}
              accent={ACCENT.orders}
              icon={ICON.orders}
            />
            <Kpi
              label="Avg order value"
              value={formatCompactPrice(summary?.averageOrderValue ?? 0)}
              title={formatPrice(summary?.averageOrderValue ?? 0)}
              hint={RANGE_HINT[range]}
              accent={ACCENT.average}
              icon={ICON.average}
            />
            <Kpi
              label="Customers"
              value={formatCount(summary?.customers ?? 0)}
              hint={RANGE_HINT[range]}
              accent={ACCENT.customers}
              icon={ICON.customers}
            />
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-3">
            <section className={`${CARD} min-h-[22rem] lg:col-span-2`}>
              <div className={CARD_HEAD}>
                <h2 className={CARD_TITLE}>Revenue trend</h2>
                <span className={CARD_NOTE}>{RANGE_HINT[range]}</span>
              </div>
              <div className="min-h-[16rem] flex-1 px-2 pb-3 pt-4">
                <RevenueChart
                  data={revenueChart?.data ?? []}
                  bucket={revenueChart?.bucket ?? "hour"}
                />
              </div>
            </section>

            <section className="bg-stone/40 rounded-xl border border-white/10 p-6 hover:border-white/20 transition-all duration-300 h-full">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-sm font-medium uppercase tracking-wider text-mist/60">
                  Last 7 Days
                </h2>
                <span className="text-[0.6rem] uppercase tracking-[0.15em] text-white bg-white/5 px-3 py-1 rounded-full border border-white/5">
                  Fixed
                </span>
              </div>
              <div className="space-y-4">
                <div className="group flex items-center justify-between p-4 rounded-lg bg-white/[0.03] border border-transparent hover:border-white/10 transition-all duration-200">
                  <div>
                    <p className="text-xs font-light text-mist/60">
                      Orders per day
                    </p>
                    <p className="text-xl font-light text-cream mt-0.5 tabular-nums">
                      {Math.ceil(weeklyStats?.ordersPerDay ?? 0)}
                    </p>
                  </div>
                  <div className="h-8 w-8 rounded-full bg-purple-500/10 flex items-center justify-center group-hover:scale-110 transition-transform duration-200">
                    <svg
                      className="w-4 h-4 text-purple-400"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5"
                      />
                    </svg>
                  </div>
                </div>

                {/* Items Sold */}
                <div className="group flex items-center justify-between p-4 rounded-lg bg-white/[0.03] border border-transparent hover:border-white/10 transition-all duration-200">
                  <div>
                    <p className="text-xs font-light text-mist/60">
                      Items Sold
                    </p>
                    <p className="text-xl font-light text-cream mt-0.5">
                      {formatCount(weeklyStats?.itemsSold ?? 0)}
                    </p>
                  </div>
                  <div className="h-8 w-8 rounded-full bg-blue-500/10 flex items-center justify-center group-hover:scale-110 transition-transform duration-200">
                    <svg
                      className="w-4 h-4 text-blue-400"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"
                      />
                    </svg>
                  </div>
                </div>
                <div className="group flex items-center justify-between p-4 rounded-lg bg-white/[0.03] border border-transparent hover:border-white/10 transition-all duration-200">
                  <div>
                    <p className="text-xs font-light text-mist/60">
                      Most sold category
                    </p>
                    <p className="text-xl font-light text-cream mt-0.5 lowercase">
                      {weeklyStats?.mostSoldCategory?.toLowerCase() ?? "—"}
                    </p>
                  </div>
                  <div className="h-8 w-8 rounded-full bg-emerald-500/10 flex items-center justify-center group-hover:scale-110 transition-transform duration-200">
                    <svg
                      className="w-4 h-4 text-emerald-400"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M12 3v18M3.75 7.5h16.5M6.75 7.5l-3 7.5a3 3 0 006 0l-3-7.5zm10.5 0l-3 7.5a3 3 0 006 0l-3-7.5z"
                      />
                    </svg>
                  </div>
                </div>
              </div>
            </section>
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-2 items-stretch">
            <RecentOrders orders={recentData?.recentOrders ?? []} />
            <BestSellers products={recentData?.bestSellingProducts ?? []} />
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
