"use client";

import { textTool } from "../shared/text-tool";
import type { ToolComponent } from "../types";
import {
  bill,
  breakEven,
  commission,
  conversionRate,
  cpc,
  cpm,
  creditNote,
  ctr,
  expenseReport,
  freelanceRate,
  invoice,
  invoiceHours,
  margin,
  markup,
  packingSlip,
  proforma,
  purchaseOrder,
  receipt,
  revenue,
  roas,
  roi,
  salaryAnnual,
} from "./business";
import { BUSINESS_MANIFEST } from "./manifest";

const doc = (build: (o: Record<string, string>) => string, fields: readonly { key: string; label: string; default: string }[]) =>
  textTool({
    run: (_t, o) => build(Object.fromEntries(fields.map((f) => [f.key, String(o[f.key] ?? f.default)]))),
    options: fields.map((f) => ({ type: "text" as const, key: f.key, label: f.label, default: f.default })),
    sample: " ",
  });

export const BUSINESS_TOOLS: Record<string, ToolComponent> = {
  "invoice-generator": doc((o) => invoice(o), [
    { key: "number", label: "Number", default: "1001" },
    { key: "client", label: "Client", default: "Acme Co" },
    { key: "amount", label: "Amount", default: "250" },
    { key: "currency", label: "Currency", default: "USD" },
    { key: "line", label: "Line item", default: "Consulting" },
  ]),
  "quote-generator": doc((o) => invoice({ ...o, number: `Q-${o.number || "1"}` }), [
    { key: "number", label: "Number", default: "42" },
    { key: "client", label: "Client", default: "Client" },
    { key: "amount", label: "Amount", default: "500" },
    { key: "line", label: "Line", default: "Project" },
    { key: "currency", label: "Currency", default: "USD" },
  ]),
  "profit-margin": textTool({ run: (t, o) => margin(Number(t), Number(o.price)), options: [{ type: "text", key: "price", label: "Price", default: "100" }], sample: "40" }),
  "roi-calculator": textTool({ run: (t, o) => roi(Number(t), Number(o.cost)), options: [{ type: "text", key: "cost", label: "Cost", default: "100" }], sample: "150" }),
  "break-even-calculator": textTool({
    run: (_t, o) => breakEven(Number(o.fixed), Number(o.price), Number(o.variable)),
    options: [
      { type: "text", key: "fixed", label: "Fixed costs", default: "1000" },
      { type: "text", key: "price", label: "Price", default: "50" },
      { type: "text", key: "variable", label: "Variable cost", default: "20" },
    ],
    sample: " ",
  }),
  "commission-calculator": textTool({
    run: (t, o) => commission(Number(t), Number(o.rate)),
    options: [{ type: "text", key: "rate", label: "Rate %", default: "10" }],
    sample: "10000",
  }),
  "conversion-rate": textTool({
    run: (t, o) => conversionRate(Number(t), Number(o.visitors)),
    options: [{ type: "text", key: "visitors", label: "Visitors", default: "1000" }],
    sample: "45",
  }),
  "cpc-calculator": textTool({
    run: (t, o) => cpc(Number(t), Number(o.clicks)),
    options: [{ type: "text", key: "clicks", label: "Clicks", default: "500" }],
    sample: "250",
  }),
  "cpm-calculator": textTool({
    run: (t, o) => cpm(Number(t), Number(o.impressions)),
    options: [{ type: "text", key: "impressions", label: "Impressions", default: "100000" }],
    sample: "400",
  }),
  "ctr-calculator": textTool({
    run: (t, o) => ctr(Number(t), Number(o.impressions)),
    options: [{ type: "text", key: "impressions", label: "Impressions", default: "50000" }],
    sample: "1200",
  }),
  "markup-calculator": textTool({
    run: (t, o) => markup(Number(t), Number(o.pct)),
    options: [{ type: "text", key: "pct", label: "Markup %", default: "40" }],
    sample: "50",
  }),
  "revenue-calculator": textTool({
    run: (t, o) => revenue(Number(t), Number(o.price)),
    options: [{ type: "text", key: "price", label: "Unit price", default: "29" }],
    sample: "100",
  }),
  "roas-calculator": textTool({
    run: (t, o) => roas(Number(t), Number(o.spend)),
    options: [{ type: "text", key: "spend", label: "Ad spend", default: "500" }],
    sample: "2400",
  }),
  "salary-calculator": textTool({ run: (t) => salaryAnnual(Number(t)), sample: "5000" }),
  "freelance-rate-calculator": textTool({
    run: (_t, o) => freelanceRate(Number(o.income), Number(o.hours), Number(o.expenses)),
    options: [
      { type: "text", key: "income", label: "Target income", default: "80000" },
      { type: "text", key: "hours", label: "Billable hours/yr", default: "1200" },
      { type: "text", key: "expenses", label: "Expenses", default: "12000" },
    ],
    sample: " ",
  }),
  "invoice-hours": textTool({
    run: (_t, o) => invoiceHours(Number(o.hours), Number(o.rate), String(o.client)),
    options: [
      { type: "text", key: "hours", label: "Hours", default: "12" },
      { type: "text", key: "rate", label: "Rate", default: "95" },
      { type: "text", key: "client", label: "Client", default: "Acme" },
    ],
    sample: " ",
  }),
  "bill-generator": doc(bill, [
    { key: "vendor", label: "Vendor", default: "Supplier" },
    { key: "amount", label: "Amount", default: "320" },
    { key: "due", label: "Terms", default: "Net 30" },
  ]),
  "credit-note": doc(creditNote, [
    { key: "ref", label: "Invoice ref", default: "INV-1001" },
    { key: "client", label: "Client", default: "Acme" },
    { key: "amount", label: "Amount", default: "50" },
    { key: "reason", label: "Reason", default: "Returned goods" },
  ]),
  "expense-report": doc(expenseReport, [
    { key: "employee", label: "Employee", default: "Alex" },
    { key: "period", label: "Period", default: "March" },
    { key: "total", label: "Total", default: "420" },
    { key: "items", label: "Items", default: "Travel 120, Meals 80" },
  ]),
  "packing-slip": doc(packingSlip, [
    { key: "order", label: "Order", default: "PO-882" },
    { key: "shipTo", label: "Ship to", default: "Warehouse B" },
    { key: "items", label: "Items", default: "2× Widget" },
  ]),
  "proforma-invoice": doc(proforma, [
    { key: "number", label: "Number", default: "12" },
    { key: "client", label: "Client", default: "Import Co" },
    { key: "amount", label: "Amount", default: "1200" },
    { key: "currency", label: "Currency", default: "USD" },
    { key: "line", label: "Goods", default: "Sample shipment" },
  ]),
  "purchase-order": doc(purchaseOrder, [
    { key: "vendor", label: "Vendor", default: "Parts Ltd" },
    { key: "items", label: "Items", default: "SKU-99 × 10" },
    { key: "total", label: "Total", default: "990" },
  ]),
  "receipt-generator": doc(receipt, [
    { key: "paidBy", label: "Paid by", default: "Customer" },
    { key: "amount", label: "Amount", default: "49.99" },
    { key: "method", label: "Method", default: "Card" },
  ]),
};

for (const slug of Object.keys(BUSINESS_MANIFEST)) {
  if (!BUSINESS_TOOLS[slug]) throw new Error(`Missing business UI for ${slug}`);
}