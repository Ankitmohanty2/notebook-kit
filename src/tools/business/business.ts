export function invoice(fields: Record<string, string>) {
  return [
    `INVOICE #${fields.number || "001"}`,
    `Date: ${fields.date || new Date().toISOString().slice(0, 10)}`,
    `Bill to: ${fields.client || "Client"}`,
    "",
    "Description,Qty,Rate,Amount",
    `${fields.line || "Service"},1,${fields.amount || "100"},${fields.amount || "100"}`,
    "",
    `Total: ${fields.amount || "100"} ${fields.currency || "USD"}`,
  ].join("\n");
}

export function margin(cost: number, price: number) {
  if (!price) return "Enter a price.";
  const m = ((price - cost) / price) * 100;
  return `Margin: ${m.toFixed(2)}%\nMarkup: ${cost ? (((price - cost) / cost) * 100).toFixed(2) : "—"}%`;
}

export function roi(gain: number, cost: number) {
  if (!cost) return "Cost must be non-zero.";
  return `ROI: ${(((gain - cost) / cost) * 100).toFixed(2)}%`;
}

export function breakEven(fixed: number, price: number, variable: number) {
  const contrib = price - variable;
  if (contrib <= 0) return "Contribution per unit must be positive.";
  return `Break-even units: ${Math.ceil(fixed / contrib)}`;
}

export function commission(sales: number, ratePct: number) {
  return `Commission: ${((sales * ratePct) / 100).toFixed(2)} (${ratePct}% of ${sales})`;
}

export function conversionRate(conversions: number, visitors: number) {
  if (!visitors) return "Visitors must be non-zero.";
  return `Conversion rate: ${((conversions / visitors) * 100).toFixed(2)}%`;
}

export function cpc(cost: number, clicks: number) {
  if (!clicks) return "Clicks must be non-zero.";
  return `CPC: ${(cost / clicks).toFixed(4)}`;
}

export function cpm(cost: number, impressions: number) {
  if (!impressions) return "Impressions must be non-zero.";
  return `CPM: ${((cost / impressions) * 1000).toFixed(4)}`;
}

export function ctr(clicks: number, impressions: number) {
  if (!impressions) return "Impressions must be non-zero.";
  return `CTR: ${((clicks / impressions) * 100).toFixed(2)}%`;
}

export function markup(cost: number, pct: number) {
  return `Price: ${(cost * (1 + pct / 100)).toFixed(2)}\nProfit: ${((cost * pct) / 100).toFixed(2)}`;
}

export function revenue(units: number, price: number) {
  return `Revenue: ${(units * price).toFixed(2)}`;
}

export function roas(revenue: number, spend: number) {
  if (!spend) return "Ad spend must be non-zero.";
  return `ROAS: ${(revenue / spend).toFixed(2)}×`;
}

export function salaryAnnual(monthly: number) {
  return `Annual (gross): ${(monthly * 12).toFixed(2)}\nMonthly: ${monthly.toFixed(2)}`;
}

export function freelanceRate(targetIncome: number, billableHours: number, expenses: number) {
  if (!billableHours) return "Billable hours must be non-zero.";
  return `Minimum hourly rate: ${((targetIncome + expenses) / billableHours).toFixed(2)}`;
}

export function invoiceHours(hours: number, rate: number, client: string) {
  const total = hours * rate;
  return invoice({ number: "H-1", client, amount: String(total), line: `${hours}h @ ${rate}`, currency: "USD" });
}

function doc(title: string, fields: Record<string, string>) {
  return [title, `Date: ${fields.date || new Date().toISOString().slice(0, 10)}`, ...Object.entries(fields).map(([k, v]) => `${k}: ${v}`)].join("\n");
}

export function bill(fields: Record<string, string>) {
  return doc("BILL", { vendor: fields.vendor || "Supplier", amount: fields.amount || "0", due: fields.due || "Net 30" });
}

export function creditNote(fields: Record<string, string>) {
  return doc("CREDIT NOTE", { ref: fields.ref || "INV-1", client: fields.client || "Client", amount: fields.amount || "0", reason: fields.reason || "Adjustment" });
}

export function expenseReport(fields: Record<string, string>) {
  return doc("EXPENSE REPORT", { employee: fields.employee || "Name", period: fields.period || "Month", total: fields.total || "0", items: fields.items || "Travel — 120" });
}

export function packingSlip(fields: Record<string, string>) {
  return doc("PACKING SLIP", { order: fields.order || "PO-1", shipTo: fields.shipTo || "Address", items: fields.items || "1× Widget" });
}

export function proforma(fields: Record<string, string>) {
  return invoice({ ...fields, number: `PF-${fields.number || "1"}` });
}

export function purchaseOrder(fields: Record<string, string>) {
  return doc("PURCHASE ORDER", { vendor: fields.vendor || "Vendor", items: fields.items || "SKU x1", total: fields.total || "0" });
}

export function receipt(fields: Record<string, string>) {
  return doc("RECEIPT", { paidBy: fields.paidBy || "Customer", amount: fields.amount || "0", method: fields.method || "Card" });
}