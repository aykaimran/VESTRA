/**
 * The dashboard's revenue trend. One series, so there is no legend — the card's
 * heading names what is plotted, and a single-swatch legend would only restate
 * it.
 */
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { LOCALE } from "../../config";
import { formatPrice } from "../../utils/format";

const SERIES = "#3987e5";
const SURFACE = "#0d0d0e";
const AXIS_TEXT = "#a0a0a8";
const GRID = "rgba(255,255,255,0.06)";

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const axisNumber = new Intl.NumberFormat(LOCALE, {
  notation: "compact", //makes eg. 1000 into 1K
  maximumFractionDigits: 1,
});

function bucketLabel(key, unit, long = false) {
  if (unit === "hour") {
    const time = key.slice(11, 16); // "2024-06-01T14:00:00.000Z" -> "14:00"
    return long ? `${time}, today` : time;
  }
  const [year, month, day] = key.split("-");
  const name = MONTHS[Number(month) - 1];

  if (unit === "month") return long ? `${name} ${year}` : name; // "Jun 2024" or "Jun"
  return long ? `${Number(day)} ${name} ${year}` : `${Number(day)} ${name}`;
}

function ChartTooltip({ active, payload, label, unit }) {
  if (!active || !payload?.length) return null; 

  const { revenue, orders } = payload[0].payload; //get data for the hovered point

  return (
    <div className="rounded-xl border border-white/10 bg-stone/95 px-3.5 py-2.5 shadow-lg shadow-ink/50 backdrop-blur-sm">
      <p className="text-[0.65rem] uppercase tracking-[0.15em] text-mist/70">
      {/* show the bucket's label, e.g. "14:00, today" or "1 Jun 2024" */}
        {bucketLabel(label, unit, true)} 
      </p>
      <p className="mt-1.5 flex items-center gap-2 text-sm text-cream">
        <span
          aria-hidden="true"
          className="h-2 w-2 shrink-0 rounded-full"
          style={{ backgroundColor: SERIES }}
        />
        <span className="tabular-nums">{formatPrice(revenue)}</span>
      </p>
      <p className="mt-0.5 text-xs font-light text-mist/70">
        {orders} {orders === 1 ? "order" : "orders"}
      </p>
    </div>
  );
}

export default function RevenueChart({ data, bucket }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -8 }}>
        <defs>
           {/* A soft wash of the series colour, fading to transparent, so the line has */}
          <linearGradient id="revenue-wash" x1="0" y1="0" x2="0" y2="1"> 
            <stop offset="0%" stopColor={SERIES} stopOpacity={0.22} />
            <stop offset="100%" stopColor={SERIES} stopOpacity={0} />
          </linearGradient>
        </defs>

{/* horizontal grid lines */}
        <CartesianGrid stroke={GRID} vertical={false} /> 

        <XAxis
          dataKey="bucket"
          tickFormatter={(key) => bucketLabel(key, bucket)}
          tick={{ fill: AXIS_TEXT, fontSize: 11 }}
          tickLine={false}
          axisLine={false}
          minTickGap={24}
          interval="preserveStartEnd"
        />

        <YAxis
          tickFormatter={(value) => axisNumber.format(value)}
          tick={{ fill: AXIS_TEXT, fontSize: 11 }}
          tickLine={false}
          axisLine={false}
          width={56}
        />

        <Tooltip
          content={<ChartTooltip unit={bucket} />}
          cursor={{ stroke: "rgba(255,255,255,0.18)", strokeWidth: 1 }}
        />

        {/* line graph */}

        <Area
          type="monotone"
          dataKey="revenue"
          stroke={SERIES}
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="url(#revenue-wash)"
          activeDot={{ r: 4, fill: SERIES, stroke: SURFACE, strokeWidth: 2 }}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
