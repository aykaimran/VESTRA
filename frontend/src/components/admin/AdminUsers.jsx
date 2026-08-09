/**
 * The admin users screen, at /admin/users: every account in the system.
 * Selecting a row opens it read-only — blocking is the one change that can be
 * made from here.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "react-toastify";
import { fetchUsers, setUserBlocked, fetchUserSummary } from "../../api/admin";
import { useQueryState } from "../../hooks/useQueryState";
import { useSearchParams } from "react-router-dom";
import { formatCount, formatPlainPrice } from "../../utils/format";
import AdminLayout from "../../layouts/AdminLayout";
import StatCard from "./shared/StatCard";
import UserDetails from "./UserDetails";
import Toggle from "./shared/Toggle";
import { useAuth } from "../../context/AuthContext";
import FilterDropdown from "./shared/FilterDropdown";
import useInfiniteList from "../../hooks/useInfiniteList";
import { PAGE_LIMIT } from "../../config";
import { useDebounce } from "../../hooks/useDebounce";

const STAT_ICON = {
  users:
    "M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z",
  orders:
    "M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 12A1.125 1.125 0 0119.75 21.75H4.25a1.125 1.125 0 01-1.12-1.243l1.264-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119 1.007z",
  blocked:
    "M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636",
};

function timeAgo(dateString) {
  if (!dateString) return null;

  const now = new Date();
  const past = new Date(dateString);
  const diffMs = now - past;
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHour = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHour / 24);
  const diffWeek = Math.floor(diffDay / 7);
  const diffMonth = Math.floor(diffDay / 30);
  const diffYear = Math.floor(diffDay / 365);

  if (diffSec < 60) {
    return diffSec <= 1 ? "just now" : `${diffSec} seconds ago`;
  }
  if (diffMin < 60) {
    return diffMin === 1 ? "1 minute ago" : `${diffMin} minutes ago`;
  }
  if (diffHour < 24) {
    return diffHour === 1 ? "1 hour ago" : `${diffHour} hours ago`;
  }
  if (diffDay < 7) {
    return diffDay === 1 ? "yesterday" : `${diffDay} days ago`;
  }
  if (diffWeek < 4) {
    return diffWeek === 1 ? "1 week ago" : `${diffWeek} weeks ago`;
  }
  if (diffMonth < 12) {
    return diffMonth === 1 ? "1 month ago" : `${diffMonth} months ago`;
  }
  return diffYear === 1 ? "1 year ago" : `${diffYear} years ago`;
}

function formatFullDate(dateString) {
  if (!dateString) return "—";
  return new Date(dateString).toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function Pill({ tone, children, dot }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[0.65rem] font-light ${tone}`}
    >
      {dot && (
        <span
          aria-hidden="true"
          className="h-1.5 w-1.5 shrink-0 rounded-full bg-current"
        />
      )}
      {children}
    </span>
  );
}

function RolePill({ role }) {
  return (
    <Pill
      tone={
        role === "admin"
          ? "border-amber-400/40 bg-amber-400/10 text-amber-300 font-medium"
          : "border-white/15 bg-white/5 text-mist/70"
      }
    >
      {role === "admin" ? "Admin" : "Customer"}
    </Pill>
  );
}

function StatusPill({ isBlocked }) {
  return (
    <Pill
      tone={
        isBlocked
          ? "border-red-400/40 bg-red-400/10 text-red-300"
          : "border-emerald-400/40 bg-emerald-400/10 text-emerald-300"
      }
      dot
    >
      {isBlocked ? "Blocked" : "Active"}
    </Pill>
  );
}

// Sortable Header Component - only sorts descending (big to small)
function SortableHeader({ label, isActive, onSort }) {
  return (
    <button
      onClick={onSort}
      className={`flex items-center justify-center gap-1.5 transition-colors focus:outline-none focus:ring-1 focus:ring-cream/30 rounded px-1 -mx-1 ${
        isActive ? "text-cream" : "text-mist/60 hover:text-cream"
      }`}
      aria-label={`Sort by ${label} ${isActive ? "descending" : ""}`}
    >
      <span>{label}</span>
      {/* Chevron always visible, rotates when active */}
      <svg
        width="12"
        height="12"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={`transition-transform duration-200 ${
          isActive ? "rotate-180 text-cream" : "text-mist/40"
        }`}
      >
        <path d="M19 9l-7 7-7-7" />
      </svg>
    </button>
  );
}

function UserRow({ user, highlighted, onOpen, onToggle, currentUserId }) {
  const isSelf = user.id === currentUserId;
  const isAdmin = user.role === "admin";
  const lastOrderDisplay = timeAgo(user.lastOrderAt) || "—";
  const lastOrderFull = formatFullDate(user.lastOrderAt);

  const openProps = {
    role: "button",
    tabIndex: 0,
    onClick: onOpen,
    onKeyDown: (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onOpen();
      }
    },
    "aria-label": `View details for ${user.name}`,
  };

  return (
    <li
      id={`user-${user.id}`}
      className={`scroll-mt-24 border-b border-white/5 last:border-b-0 transition-shadow duration-500 ${
        highlighted
          ? "rounded-lg ring-2 ring-inset ring-sky-300/70"
          : "ring-0 ring-transparent"
      }`}
    >
      {/* Mobile / tablet card (below lg) */}
      <div
        {...openProps}
        className="flex cursor-pointer flex-col gap-2.5 px-4 py-3 transition-colors hover:bg-white/[0.04] focus:bg-white/[0.04] focus:outline-none lg:hidden"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <p
                className="truncate text-sm font-light text-cream"
                title={user.name}
              >
                {user.name}
              </p>
              {isSelf && (
                <span className="shrink-0 rounded-full border border-emerald-400/40 bg-emerald-400/10 px-2 py-0.5 text-[0.55rem] font-medium uppercase tracking-[0.08em] text-emerald-300">
                  Self
                </span>
              )}
            </div>
            <p
              className="mt-0.5 truncate text-xs font-light text-mist/50"
              title={user.email}
            >
              {user.email}
            </p>
          </div>
          <div className="shrink-0">
            <RolePill role={user.role} />
          </div>
        </div>

        {!isAdmin && (
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-light text-mist/60">
            <span>
              <span className="text-mist/40">Orders </span>
              {formatCount(user.orderCount)}
            </span>
            <span>
              <span className="text-mist/40">Spend </span>
              {formatPlainPrice(user.totalSpend)}
            </span>
            <span>
              <span className="text-mist/40">Last </span>
              {lastOrderDisplay}
            </span>
          </div>
        )}

        <div className="flex items-center justify-between pt-0.5">
          <StatusPill isBlocked={user.isBlocked} />
          {isAdmin ? (
            <span className="text-xs font-light text-mist/40">—</span>
          ) : (
            <Toggle
              checked={user.isBlocked}
              onChange={onToggle}
              label={`${user.isBlocked ? "Unblock" : "Block"} ${user.name}`}
            />
          )}
        </div>
      </div>

      {/* Desktop table row (lg and up) */}
      <div
        {...openProps}
        className="group hidden cursor-pointer grid-cols-[2fr_1fr_1fr_1fr_1fr_1fr_140px] items-center gap-3 px-4 py-3 transition-colors hover:bg-white/[0.04] focus:bg-white/[0.04] focus:outline-none lg:grid xl:gap-4"
      >
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <p
              className="truncate text-sm font-light text-cream transition-colors group-hover:text-sand"
              title={user.name}
            >
              {user.name}
            </p>
            {isSelf && (
              <span className="hidden shrink-0 rounded-full border border-emerald-400/40 bg-emerald-400/10 px-2 py-0.5 text-[0.55rem] font-medium uppercase tracking-[0.08em] text-emerald-300 xl:inline-block">
                Self
              </span>
            )}
          </div>
          <p
            className="mt-0.5 truncate text-xs font-light text-mist/50"
            title={user.email}
          >
            {user.email}
          </p>
        </div>

        <div className="flex justify-center">
          <RolePill role={user.role} />
        </div>

        <p className="text-center text-sm font-light tabular-nums text-cream">
          {isAdmin ? "—" : formatCount(user.orderCount)}
        </p>

        <p className="text-center text-sm font-light tabular-nums text-cream">
          {isAdmin ? "—" : formatPlainPrice(user.totalSpend)}
        </p>

        <span
          className="text-center text-xs font-light tabular-nums text-cream"
          title={lastOrderFull}
        >
          {lastOrderDisplay}
        </span>

        <div className="flex justify-center">
          <StatusPill isBlocked={user.isBlocked} />
        </div>

        <div className="flex items-center justify-center">
          {isAdmin ? (
            <span className="text-xs font-light text-mist/40">—</span>
          ) : (
            <Toggle
              checked={user.isBlocked}
              onChange={onToggle}
              label={`${user.isBlocked ? "Unblock" : "Block"} ${user.name}`}
            />
          )}
        </div>
      </div>
    </li>
  );
}

export default function AdminUsers() {
  const [search, setSearch] = useQueryState("search");
  const debouncedSearch = useDebounce(search);
  const [roleFilter, setRoleFilter] = useQueryState("role", "all");
  const [viewing, setViewing] = useState(null);
  const [highlighted, setHighlighted] = useState(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const focused = useRef(null);
  const sentinelRef = useRef(null);
  const { user: currentUser } = useAuth();
  const currentUserId = currentUser?.id;
  const HIGHLIGHT_MS = 3000;

  // Sort state - tracks which column is sorted
  const [sortField, setSortField] = useState(null);

  const filters = useMemo(
    () => ({
      ...(debouncedSearch ? { search: debouncedSearch.trim() } : {}),
      ...(roleFilter !== "all" ? { role: roleFilter } : {}),
    }),
    [debouncedSearch, roleFilter],
  );

  const fetchFn = useCallback((params) => fetchUsers(params), []);

  const {
    items: users,
    hasMore,
    loading,
    error,
    loadMore,
    reset,
  } = useInfiniteList(fetchFn, { limit: PAGE_LIMIT, filters });

  const firstMount = useRef(true);
  useEffect(() => {
    if (firstMount.current) {
      firstMount.current = false;
      return;
    }
    reset();
  }, [debouncedSearch, roleFilter]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!loading && !users.length && !error) loadMore();
  }, [users.length, loading, error]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && hasMore && !loading) loadMore();
      },
      { rootMargin: "200px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasMore, loading, loadMore]);

  useEffect(() => {
    const wanted = Number(searchParams.get("user"));
    if (!wanted || focused.current === wanted) return;
    if (!users.some((u) => u.id === wanted)) return;

    focused.current = wanted;
    setHighlighted(wanted);
    setSearchParams({}, { replace: true });

    const frame = requestAnimationFrame(() =>
      document
        .getElementById(`user-${wanted}`)
        ?.scrollIntoView({ behavior: "smooth", block: "center" }),
    );
    return () => cancelAnimationFrame(frame);
  }, [users, searchParams, setSearchParams]);

  useEffect(() => {
    if (highlighted === null) return;
    const timer = setTimeout(() => setHighlighted(null), HIGHLIGHT_MS);
    return () => clearTimeout(timer);
  }, [highlighted]);

  const [userSummary, setUserSummary] = useState(null);

  useEffect(() => {
    fetchUserSummary()
      .then(setUserSummary)
      .catch((err) => console.error("Error loading user summary:", err));
  }, []);

  const totals = useMemo(
    () => ({
      blocked:
        userSummary?.blockedAccounts ?? users.filter((u) => u.isBlocked).length,
      neverOrdered:
        userSummary?.neverOrdered ??
        users.filter((u) => u.role === "customer" && u.orderCount === 0).length,
      accounts: userSummary?.accounts ?? users.length,
      active:
        userSummary?.activeAccounts ??
        users.length -
          (userSummary?.blockedAccounts ??
            users.filter((u) => u.isBlocked).length),
    }),
    [users, userSummary],
  );

  const viewingUser = viewing ? users.find((u) => u.id === viewing) : null;

  const handleToggle = async (user, isBlocked) => {
    try {
      const updated = await setUserBlocked(user.id, isBlocked);
      reset();
      toast.success(
        isBlocked
          ? `${updated.name} is blocked.`
          : `${updated.name} can sign in again.`,
      );
    } catch (err) {
      toast.error(err.message);
    }
  };

  // Handle sorting - toggles between default and descending
  const handleSort = (field) => {
    if (sortField === field) {
      // If already sorting by this field, turn it off
      setSortField(null);
    } else {
      // Sort by this field in descending order
      setSortField(field);
    }
  };

  // Sort users - descending only when sortField is set
  const sortedUsers = useMemo(() => {
    if (!sortField) return users;

    return [...users].sort((a, b) => {
      let valueA = a[sortField];
      let valueB = b[sortField];

      // Handle numeric values
      if (sortField === "orderCount" || sortField === "totalSpend") {
        valueA = Number(valueA);
        valueB = Number(valueB);
      }

      // Handle string values
      if (typeof valueA === "string") {
        valueA = valueA.toLowerCase();
        valueB = valueB.toLowerCase();
      }

      // Descending only (big to small)
      if (valueA < valueB) return 1;
      if (valueA > valueB) return -1;
      return 0;
    });
  }, [users, sortField]);

  return (
    <AdminLayout
      title="Users"
      subtitle="Every account registered on the store."
    >
      {loading && users.length === 0 && (
        <div className="mt-6 space-y-2">
          {[0, 1, 2, 3, 4].map((row) => (
            <div
              key={row}
              className="h-14 animate-pulse rounded-lg border border-white/10 bg-stone/60"
            />
          ))}
        </div>
      )}

      {error && (
        <p
          role="alert"
          className="mt-6 rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm font-light text-red-400"
        >
          {error}
        </p>
      )}

      {!error && (
        <>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <StatCard
              label="Accounts"
              value={formatCount(totals.accounts)}
              hint={`${totals.active} active · ${totals.blocked} blocked`}
              accent="#3987e5"
              icon={STAT_ICON.users}
            />
            <StatCard
              label="Never ordered"
              value={formatCount(totals.neverOrdered)}
              hint="Signed in, never ordered"
              accent="#34d399"
              icon={STAT_ICON.users}
            />
            <StatCard
              label="Blocked"
              value={formatCount(totals.blocked)}
              hint="Cannot sign in"
              accent="#e05252"
              icon={STAT_ICON.blocked}
              highlight={totals.blocked > 0}
            />
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
            <div className="relative">
              <label className="sr-only" htmlFor="user-role-filter">
                Filter by role
              </label>
              <FilterDropdown
                id="user-role-filter"
                value={roleFilter}
                onChange={setRoleFilter}
                options={[
                  { value: "all", label: "All roles" },
                  { value: "admin", label: "Admins" },
                  { value: "customer", label: "Customers" },
                ]}
                placeholder="All roles"
                variant="filter"
              />
            </div>

            <div className="relative sm:max-w-sm sm:flex-1">
              <label className="sr-only" htmlFor="user-search">
                Search users
              </label>
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.5}
                className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-mist/50"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M21 21l-4.35-4.35m2.1-5.4a7.5 7.5 0 11-15 0 7.5 7.5 0 0115 0z"
                />
              </svg>
              <input
                id="user-search"
                type="search"
                value={search || ""}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name or email"
                className="w-full rounded-full border border-white/10 bg-white/[0.02] py-2 pl-11 pr-4 text-sm font-light text-cream placeholder-mist/50 transition-colors focus:border-sand/60 focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-4 overflow-hidden rounded-xl border border-white/10 bg-white/[0.02]">
            <div className="hidden grid-cols-[2fr_1fr_1fr_1fr_1fr_1fr_140px] items-center gap-3 border-b border-white/10 bg-white/[0.03] px-4 py-2.5 text-[0.6rem] uppercase tracking-[0.15em] text-mist/60 lg:grid xl:gap-4">
              <span>User</span>
              <span className="text-center">Role</span>
              <span className="flex justify-center">
                <SortableHeader
                  label="Orders"
                  isActive={sortField === "orderCount"}
                  onSort={() => handleSort("orderCount")}
                />
              </span>
              <span className="flex justify-center">
                <SortableHeader
                  label="Spend (rs)"
                  isActive={sortField === "totalSpend"}
                  onSort={() => handleSort("totalSpend")}
                />
              </span>
              <span className="text-center">Last Order</span>
              <span className="text-center">Status</span>
              <span className="text-center">Block</span>
            </div>

            {sortedUsers.length === 0 && !loading ? (
              <p className="px-4 py-14 text-center text-sm font-light text-mist/70">
                No users match the current filters.
              </p>
            ) : (
              <ul>
                {sortedUsers.map((user) => (
                  <UserRow
                    key={user.id}
                    user={user}
                    highlighted={highlighted === user.id}
                    onOpen={() => setViewing(user.id)}
                    onToggle={(next) => handleToggle(user, next)}
                    currentUserId={currentUserId}
                  />
                ))}
              </ul>
            )}
            {loading && users.length > 0 && (
              <div className="py-4 text-center text-xs font-light text-mist/60 animate-pulse">
                Loading more users...
              </div>
            )}
            <div ref={sentinelRef} className="h-1" aria-hidden="true" />
          </div>
        </>
      )}

      {viewingUser && (
        <UserDetails
          key={viewingUser.id}
          user={viewingUser}
          hasReviews={viewingUser ? viewingUser.reviewCount > 0 : false}
          onToggleBlock={(next) => handleToggle(viewingUser, next)}
          onDismiss={() => setViewing(null)}
        />
      )}
    </AdminLayout>
  );
}
