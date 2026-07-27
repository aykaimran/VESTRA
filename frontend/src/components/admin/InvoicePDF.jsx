/**
 * The printable form of an order invoice, rendered by @react-pdf/renderer.
 */
import { Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer";
import { BRAND_NAME } from "../../config";
import { formatPrice, formatDate } from "../../utils/format";

const styles = StyleSheet.create({
  page: { padding: 48, fontSize: 10, color: "#2a2a2e" },
  brand: { fontSize: 16, letterSpacing: 6, color: "#c98500" },
  rule: { borderBottomWidth: 1, borderBottomColor: "#c98500", marginTop: 16 },
  label: { fontSize: 7, letterSpacing: 1.5, color: "#8a8a92" },
  spread: { flexDirection: "row", justifyContent: "space-between" },
  invoiceNo: { fontSize: 18, color: "#c98500", marginTop: 4 },
  orderNo: { color: "#8a8a92", marginTop: 2 },
  panel: {
    marginTop: 24,
    borderWidth: 1,
    borderColor: "#e2e0da",
    borderRadius: 4,
    paddingHorizontal: 16,
  },
  panelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 12,
  },
  panelValue: { textAlign: "right", maxWidth: 260, lineHeight: 1.5 },

  itemsHead: { marginTop: 28, paddingBottom: 8 },
  item: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#f0efeb",
  },
  itemVariant: { fontSize: 8, color: "#8a8a92", marginTop: 3 },

  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 4,
  },
  muted: { color: "#8a8a92" },

  grandRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    marginTop: 12,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: "#e2e0da",
  },
  grand: { fontSize: 18, color: "#c98500" },

  footer: {
    position: "absolute",
    bottom: 36,
    left: 48,
    right: 48,
    fontSize: 8,
    color: "#a0a0a8",
    textAlign: "center",
  },
  green: { color: "#10b981" },
});

//document is the full page
//page is 1 page of the pdf
//view is a container for text and other views

export default function InvoicePDF({
  order,
  invoiceNo,
  subtotal,
  tax,
  discount,
}) {
  return (
    <Document title={invoiceNo} author={BRAND_NAME}>
      <Page size="A4" style={styles.page}>
        <Text style={styles.brand}>{BRAND_NAME}</Text>
        <View style={styles.rule} />

        <View style={[styles.spread, { marginTop: 24 }]}>
          <Text style={styles.label}>INVOICE</Text>
          <Text style={styles.muted}>{formatDate(order.placedAt)}</Text>
        </View>

        <View style={styles.spread}>
          <View>
            <Text style={styles.invoiceNo}>#{invoiceNo}</Text>
            <Text style={styles.orderNo}>Order #{order.orderNo}</Text>
          </View>
          <Text style={[styles.label, { marginTop: 10 }]}>
            COD · {order.status.toUpperCase()}
          </Text>
        </View>

        <View style={styles.panel}>
          <View style={styles.panelRow}>
            <Text style={styles.label}>BILLED TO</Text>
            <View style={styles.panelValue}>
              <Text>{order.customerName}</Text>
              {order.phone ? (
                <Text style={styles.muted}>{order.phone}</Text>
              ) : null}
            </View>
          </View>
          <View
            style={[
              styles.panelRow,
              { borderTopWidth: 1, borderTopColor: "#f0efeb" },
            ]}
          >
            <Text style={styles.label}>SHIPS TO</Text>
            <Text style={[styles.panelValue]}>{order.address}</Text>
          </View>
        </View>

        <View
          style={[
            styles.spread,
            styles.itemsHead,
            { borderBottomWidth: 1, borderBottomColor: "#e2e0da" },
          ]}
        >
          <Text style={styles.label}>ITEM</Text>
          <Text style={styles.label}>AMOUNT</Text>
        </View>

        {order.items.map((item) => (
          <View key={item.id} style={styles.item}>
            <View>
              <Text>
                {item.name} <Text style={styles.muted}>x{item.quantity}</Text>
              </Text>
              {item.colour || item.size ? (
                <Text style={styles.itemVariant}>
                  {[item.colour, item.size].filter(Boolean).join(" · ")}
                </Text>
              ) : null}
            </View>
            <Text>{formatPrice(item.price * item.quantity)}</Text>
          </View>
        ))}

        <View style={{ marginTop: 16 }}>
          <View style={styles.totalRow}>
            <Text style={styles.muted}>Subtotal</Text>
            <Text>{formatPrice(subtotal)}</Text>
          </View>
          <View style={styles.totalRow}>
            <Text style={styles.muted}>
              Shipping <Text style={styles.green}>· Free</Text>
            </Text>
            <Text style={styles.green}>{formatPrice(0)}</Text>
          </View>
          <View style={styles.totalRow}>
            <Text style={styles.muted}>Tax (5%)</Text>
            <Text>{formatPrice(tax)}</Text>
          </View>
          <View style={styles.totalRow}>
            <Text style={styles.muted}>Discount</Text>
            <Text style={styles.muted}>- {formatPrice(discount)}</Text>
          </View>

          <View style={styles.grandRow}>
            <View>
              <Text>Total</Text>
              <Text style={[styles.itemVariant, { marginTop: 4 }]}>
                Payable in cash on delivery
              </Text>
            </View>
            <Text style={styles.grand}>{formatPrice(order.total)}</Text>
          </View>
        </View>

        <Text style={styles.footer} fixed>
          Thank you for shopping with {BRAND_NAME}.
        </Text>
      </Page>
    </Document>
  );
}
