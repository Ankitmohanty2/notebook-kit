import { textEntry, type ManifestEntry } from "../manifest-helpers";
const TEST = "business/business.test.ts";

export const BUSINESS_MANIFEST: Record<string, ManifestEntry> = {
  "bill-generator": textEntry(TEST, "A quick bill for a customer"),
  "break-even-calculator": textEntry(TEST, "Units and revenue needed to cover costs"),
  "commission-calculator": textEntry(TEST, "Sales commission and total earnings"),
  "conversion-rate": textEntry(TEST, "Conversions as a share of visitors"),
  "cpc-calculator": textEntry(TEST, "Cost per click"),
  "cpm-calculator": textEntry(TEST, "Cost per thousand impressions"),
  "credit-note": textEntry(TEST, "Credit notes for refunds and invoice corrections"),
  "ctr-calculator": textEntry(TEST, "Click-through rate from impressions and clicks"),
  "expense-report": textEntry(TEST, "Itemized expenses for reimbursement"),
  "freelance-rate-calculator": textEntry(TEST, "Hourly and day rate from your income goal, costs and tax"),
  "invoice-generator": textEntry(TEST, "Professional invoices with line items, tax and discounts, saved as PDF"),
  "invoice-hours": textEntry(TEST, "Turn hours × rate into an invoice"),
  "markup-calculator": textEntry(TEST, "Selling price from cost and markup"),
  "packing-slip": textEntry(TEST, "Shipment contents without prices"),
  "profit-margin": textEntry(TEST, "Margin, markup and profit from cost and price"),
  "proforma-invoice": textEntry(TEST, "A preliminary invoice for quotes and customs"),
  "purchase-order": textEntry(TEST, "Purchase orders to send to suppliers"),
  "quote-generator": textEntry(TEST, "Price quotes with validity dates"),
  "receipt-generator": textEntry(TEST, "Payment receipts as printable PDFs"),
  "revenue-calculator": textEntry(TEST, "Revenue now and projected with monthly growth"),
  "roas-calculator": textEntry(TEST, "Return on ad spend"),
  "roi-calculator": textEntry(TEST, "Return on investment, with annualized return"),
  "salary-calculator": textEntry(TEST, "Convert between hourly, weekly, monthly and yearly pay"),
};
