/**
 * The invoice for a single order, shown over the order book at /admin/orders.
 *
 */
import { useEffect, useRef } from "react";
import { usePDF } from "@react-pdf/renderer";
import { BRAND_NAME } from "../../config";
import { formatPrice, formatDate } from "../../utils/format";
import { toast } from "react-toastify";
import InvoicePDF from "./InvoicePDF";

const PAYMENT_METHOD = "COD";
const TAX_NOTE = "Tax (0%)"; //for now

const LABEL = "text-[0.6rem] uppercase tracking-[0.2em] text-mist/60";
const TOTAL_ROW = "flex items-baseline justify-between py-1 text-sm font-light";

/** INV-2026-0142: the year it was placed, then the order's own id. */
const invoiceNo = (order) =>
  `INV-${new Date(order.placedAt).getFullYear()}-${String(order.id).padStart(4, "0")}`;

export default function OrderInvoice({ order, onClose }) {
  const closeRef = useRef(null);

  useEffect(() => {
    closeRef.current?.focus();
  }, []);

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const subtotal = order.items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0,
  );
  const gap = order.total - subtotal;
  const tax = gap > 0 ? gap : 0;
  const discount = gap < 0 ? -gap : 0;

  const no = invoiceNo(order);

  const [pdf] = usePDF({
    //itsa a hook that returns an array with the pdf instance and a function to update it
    //it returns a url to the pdf doc
    document: (
      <InvoicePDF
        order={order}
        invoiceNo={no}
        subtotal={subtotal}
        tax={tax}
        discount={discount}
      />
    ),
  });

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[60] flex items-center justify-center bg-ink/80 px-4 py-6 backdrop-blur-md"
    >
      <div
        id="invoice-print"
        role="dialog"
        aria-modal="true"
        aria-labelledby="invoice-title"
        onClick={(event) => event.stopPropagation()} //prevents parents from closing the invoice when clicking inside it
        // stops bubbling up to the backdrop, which would close the invoice
        className="flex max-h-full w-full max-w-md flex-col overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-b from-stone/95 to-ink/95 shadow-2xl shadow-ink/50"
      >
        <header className="flex shrink-0 items-center justify-between border-b border-white/10 px-6 py-4">
          <p className="font-display text-base tracking-[0.3em] text-cream">
            {BRAND_NAME}
          </p>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close invoice"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 text-mist transition-colors hover:border-white/25 hover:bg-white/5 hover:text-cream"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.5}
              className="h-4 w-4"
            >
              <path strokeLinecap="round" d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <h2
                id="invoice-title"
                className="text-xl font-light tabular-nums text-cream"
              >
                #{no}
              </h2>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(no);
                  toast.success("Invoice number copied!");
                }}
                title="Copy invoice number"
                className="rounded p-1 text-mist/60 hover:bg-white/10 hover:text-cream transition-colors"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  className="h-4 w-4"
                >
                  <path d="M7 3.5A1.5 1.5 0 018.5 2h3.879a1.5 1.5 0 011.06.44l3.122 3.12A1.5 1.5 0 0117 6.622V12.5a1.5 1.5 0 01-1.5 1.5h-1v-3.078a3 3 0 00-3-3H8.5V3.5z" />
                  <path d="M5.5 4A1.5 1.5 0 004 5.5v11A1.5 1.5 0 005.5 18h6a1.5 1.5 0 001.5-1.5V11a1.5 1.5 0 00-1.5-1.5h-6A1.5 1.5 0 004 11v5.5z" />
                </svg>
              </button>
            </div>
            <span className="rounded-full border border-sand/40 px-2.5 py-0.5 text-[0.6rem] uppercase tracking-[0.15em] text-sand">
              <span
                aria-hidden="true"
                className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-current align-middle"
              />
              {PAYMENT_METHOD} · {order.status}
            </span>
          </div>

          <p className="mt-0.5 text-xs font-light text-mist/50">
            Order #{order.orderNo} · {formatDate(order.placedAt)}
          </p>

          {/* Side by side rather than stacked: two short columns cost roughly
              half the height of two full-width rows. */}
          <dl className="mt-4 grid grid-cols-2 gap-4 rounded-xl border border-white/10 px-4 py-3">
            <div className="min-w-0">
              <dt className={LABEL}>Billed to</dt>
              <dd className="mt-1 text-sm font-light leading-snug text-cream">
                {order.customerName}
                {order.phone && (
                  <span className="block text-xs text-mist/70">
                    {order.phone}
                  </span>
                )}
              </dd>
            </div>
            <div className="min-w-0">
              <dt className={LABEL}>Ships to</dt>
              <dd className="mt-1 text-sm font-light leading-snug text-cream">
                {order.address}
              </dd>
            </div>
          </dl>

          <div className="mt-4 flex items-center justify-between border-b border-white/10 pb-2">
            <p className={LABEL}>Item</p>
            <p className={LABEL}>Amount</p>
          </div>

          <ul>
            {order.items.map((item) => (
              <li
                key={item.id}
                className="flex items-start justify-between gap-4 border-b border-white/5 py-2.5"
              >
                <div className="min-w-0">
                  <p className="text-sm font-light leading-snug text-cream">
                    {item.name}
                    <span className="ml-1.5 text-mist/60">
                      ×{item.quantity}
                    </span>
                  </p>
                  {(item.colour || item.size) && (
                    <p className="text-xs font-light text-mist/50">
                      {[item.colour, item.size].filter(Boolean).join(" · ")}
                    </p>
                  )}
                </div>
                <span className="shrink-0 text-sm font-light tabular-nums text-cream">
                  {formatPrice(item.price * item.quantity)}
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-3">
            <div className={TOTAL_ROW}>
              <dt className="text-mist/70">Subtotal</dt>
              <dd className="tabular-nums text-cream">
                {formatPrice(subtotal)}
              </dd>
            </div>
            <div className={TOTAL_ROW}>
              <dt className="text-mist/70">
                Shipping <span className="text-emerald-400">· Free</span>
              </dt>
              <dd className="tabular-nums text-cream">{formatPrice(0)}</dd>
            </div>
            <div className={TOTAL_ROW}>
              <dt className="text-mist/70">{TAX_NOTE}</dt>
              <dd className="tabular-nums text-cream">{formatPrice(tax)}</dd>
            </div>
            <div className={TOTAL_ROW}>
              <dt className="text-mist/50">Discount</dt>
              <dd className="tabular-nums text-mist/50">
                – {formatPrice(discount)}
              </dd>
            </div>

            <div className="mt-2 flex items-baseline justify-between border-t border-white/10 pt-3">
              <div>
                <p className="text-sm font-light text-cream">Total</p>
                <p className="text-xs font-light text-sand/80">
                  Payable in cash on delivery
                </p>
              </div>
              <p className="text-xl font-light tabular-nums text-cream">
                {formatPrice(order.total)}
              </p>
            </div>
          </div>
        </div>

        <footer className="flex shrink-0 gap-3 border-t border-white/10 px-6 py-4">
          <button
            type="button"
            onClick={() => window.print()}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-white/[0.08] border border-white/20 px-5 py-2 text-sm font-medium text-cream transition-colors hover:border-cream/40 hover:bg-white/15"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.5}
              className="h-4 w-4"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M6.72 13.829V6.75a1.5 1.5 0 011.5-1.5h7.56a1.5 1.5 0 011.5 1.5v7.079M6.72 13.83H5.25a1.5 1.5 0 01-1.5-1.5v-3.66a1.5 1.5 0 011.5-1.5h13.5a1.5 1.5 0 011.5 1.5v3.66a1.5 1.5 0 01-1.5 1.5H17.28m-10.56 0h10.56v3.42a1.5 1.5 0 01-1.5 1.5H8.22a1.5 1.5 0 01-1.5-1.5v-3.42z"
              />
            </svg>
            Print
          </button>

          <a
            href={pdf.url ?? undefined}
            download={`${no}.pdf`}
            aria-disabled={!pdf.url}
            className={`flex flex-1 items-center justify-center gap-2 rounded-xl bg-sand px-5 py-2 text-sm font-light text-ink transition-colors hover:bg-cream ${
              pdf.url ? "" : "pointer-events-none opacity-40"
            }`}
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.5}
              className="h-4 w-4"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3"
              />
            </svg>
            {pdf.loading ? "Preparing…" : "Download PDF"}
          </a>
        </footer>
      </div>
    </div>
  );
}
