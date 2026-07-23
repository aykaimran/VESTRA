/**
 * The admin users screen, at /admin/users: every account in the system.
 * Selecting a row opens it read-only — blocking is the one change that can be
 * made from here.
 */
import { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import { fetchUsers, setUserBlocked } from "../../api/admin";
import { useQueryState } from "../../utils/useQueryState";
import { formatCount, formatPrice } from "../../utils/format";
import AdminLayout from "../../layouts/AdminLayout";
import StatCard from "./StatCard";
import UserDetails from "./UserDetails";
import Toggle from "./Toggle";

const GRID =
  "grid grid-cols-[minmax(0,2.5fr)_6rem_5.5rem_8rem_7rem_5rem] items-center gap-3";

const STAT_ICON = {
  users:
    "M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z",
  orders:
    "M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 12A1.125 1.125 0 0119.75 21.75H4.25a1.125 1.125 0 01-1.12-1.243l1.264-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119 1.007z",
  blocked:
    "M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636",
};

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

function UserRow({ user, onOpen, onToggle }) {
  return (
    <li className="border-b border-white/5 last:border-b-0">
      <div
        role="button"
        tabIndex={0}
        onClick={onOpen}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            onOpen();
          }
        }}
        aria-label={`View ${user.name}`}
        className={`${GRID} group cursor-pointer px-4 py-3 transition-colors hover:bg-white/[0.04] focus:bg-white/[0.04] focus:outline-none`}
      >
        <div className="min-w-0">
          <p
            className="truncate text-sm font-light text-cream transition-colors group-hover:text-sand"
            title={user.name}
          >
            {user.name}
          </p>
          <p
            className="mt-0.5 truncate text-xs font-light text-mist/50"
            title={user.email}
          >
            {user.email}
          </p>
        </div>

        <div>
          <Pill
            tone={
              user.role === "admin"
                ? "border-violet-400/30 bg-violet-400/10 text-violet-300"
                : "border-white/15 bg-white/5 text-mist/70"
            }
          >
            {user.role === "admin" ? "Admin" : "Customer"}
          </Pill>
        </div>

        <p className="text-sm font-light tabular-nums text-cream">
          {formatCount(user.orderCount)}
        </p>

        <p
          className="truncate text-xs font-light tabular-nums text-mist/60"
          title={formatPrice(user.totalSpend)}
        >
          {formatPrice(user.totalSpend)}
        </p>

        <div>
          <Pill
            dot
            tone={
              user.isBlocked
                ? "border-red-400/40 bg-red-400/10 text-red-300"
                : "border-emerald-400/40 bg-emerald-400/10 text-emerald-300"
            }
          >
            {user.isBlocked ? "Blocked" : "Active"}
          </Pill>
        </div>

        <div className="flex items-center justify-end">
          <Toggle
            checked={user.isBlocked}
            onChange={onToggle}
            label={`${user.isBlocked ? "Unblock" : "Block"} ${user.name}`}
          />
        </div>
      </div>
    </li>
  );
}

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [status, setStatus] = useState({ loading: true, error: "" });
  const [search, setSearch] = useQueryState("search");
  const [viewing, setViewing] = useState(null); // null | user id

  useEffect(() => {
    let ignore = false;

    fetchUsers()
      .then((data) => {
        if (ignore) return;
        setUsers(data);
        setStatus({ loading: false, error: "" });
      })
      .catch((err) => {
        if (ignore) return;
        setStatus({ loading: false, error: err.message });
      });

    return () => {
      ignore = true;
    };
  }, []);

  const totals = useMemo(
    () => ({
      blocked: users.filter((u) => u.isBlocked).length,
      orders: users.reduce((sum, u) => sum + u.orderCount, 0),
    }),
    [users],
  );

  const shown = useMemo(() => {
    const needle = search.trim().toLowerCase();
    if (!needle) return users;
    return users.filter(
      (user) =>
        user.name.toLowerCase().includes(needle) ||
        user.email.toLowerCase().includes(needle),
    );
  }, [users, search]);

  const viewingUser = viewing ? users.find((u) => u.id === viewing) : null;

  const handleToggle = async (user, isBlocked) => {
    setUsers((prev) =>
      prev.map((u) => (u.id === user.id ? { ...u, isBlocked } : u)),
    );
    try {
      const updated = await setUserBlocked(user.id, isBlocked);
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      toast.success(
        isBlocked
          ? `${updated.name} is blocked.`
          : `${updated.name} can sign in again.`,
      );
    } catch (err) {
      setUsers((prev) =>
        prev.map((u) =>
          u.id === user.id ? { ...u, isBlocked: user.isBlocked } : u,
        ),
      );
      toast.error(err.message);
    }
  };

  return (
    <AdminLayout
      title="Users"
      subtitle="Every account registered on the store."
    >
      {status.loading && (
        <div className="mt-6 space-y-2">
          {[0, 1, 2, 3, 4].map((row) => (
            <div
              key={row}
              className="h-14 animate-pulse rounded-lg border border-white/10 bg-stone/60"
            />
          ))}
        </div>
      )}

      {status.error && (
        <p
          role="alert"
          className="mt-6 rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm font-light text-red-400"
        >
          {status.error}
        </p>
      )}

      {!status.loading && !status.error && (
        <>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <StatCard
              label="Accounts"
              value={formatCount(users.length)}
              hint={`${users.length - totals.blocked} active · ${totals.blocked} blocked`}
              accent="#3987e5"
              icon={STAT_ICON.users}
            />
            <StatCard
              label="Orders placed"
              value={formatCount(totals.orders)}
              hint="Across every account"
              accent="#34d399"
              icon={STAT_ICON.orders}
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

          <div className="mt-6 flex justify-end">
            <div className="relative">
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
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name or email"
                className="w-64 rounded-full border border-white/10 bg-white/[0.02] py-2 pl-11 pr-4 text-sm font-light text-cream placeholder-mist/50 transition-colors focus:border-sand/60 focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-4 overflow-hidden rounded-xl border border-white/10 bg-white/[0.02]">
            <div
              className={`${GRID} border-b border-white/10 bg-white/[0.03] px-4 py-2.5 text-[0.6rem] uppercase tracking-[0.15em] text-mist/60`}
            >
              <span>User</span>
              <span>Role</span>
              <span>Orders</span>
              <span>Spend</span>
              <span>Status</span>
              <span className="text-right">Block</span>
            </div>

            {shown.length === 0 ? (
              <p className="px-4 py-14 text-center text-sm font-light text-mist/70">
                {users.length === 0
                  ? "No accounts yet."
                  : "No users match that search."}
              </p>
            ) : (
              <ul>
                {shown.map((user) => (
                  <UserRow
                    key={user.id}
                    user={user}
                    onOpen={() => setViewing(user.id)}
                    onToggle={(next) => handleToggle(user, next)}
                  />
                ))}
              </ul>
            )}
          </div>

          <p className="mt-3 text-xs font-light text-mist/40">
            Select an account to see its details. Accounts cannot be edited or
            deleted here — blocking is the only change this screen makes.
          </p>
        </>
      )}

      {viewingUser && (
        <UserDetails
          key={viewingUser.id}
          user={viewingUser}
          onToggleBlock={(next) => handleToggle(viewingUser, next)}
          onDismiss={() => setViewing(null)}
        />
      )}
    </AdminLayout>
  );
}
