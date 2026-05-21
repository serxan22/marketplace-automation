# Marketplace Automation

Next.js + Supabase dashboard starter for marketplace automation workflows.

## Product Profit Analyzer

The Product Profit Analyzer lives at `/dashboard/product-analyzer`.

It lets a signed-in user paste a product URL, enter supplier and eBay listing costs, add manual competitor prices, run structured AI analysis, calculate profitability, and save products for tracking. Saved products can be filtered, sorted, edited, deleted, and moved through `researching`, `listed`, `sold`, and `rejected`.

### Setup

1. Copy `.env.example` to `.env.local`.
2. Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
3. Add `OPENAI_API_KEY` to enable model-backed analysis. Without it, the analyzer returns a transparent calculation-based fallback.
4. Run `sql/product-analyzer.sql` in the Supabase SQL editor.
5. Start the app with `npm run dev`.

### Accuracy Notes

The analyzer does not scrape supplier pages or live marketplace prices. Product URLs are stored for reference, and `/api/product-analyzer/parse-url` is scaffolded for future URL parsing integrations. Competitor price comparisons use only prices entered by the user until APIs such as eBay Browse API, Amazon Product Advertising API, or a compliant scraping service are connected.

### Calculations

Core formulas are implemented in `lib/product-analyzer/calculations.ts`:

- Total cost: purchase cost + shipping to me + shipping to buyer + other costs
- Total fees: eBay fee + payment processing fee + promoted listing fee
- Net profit: eBay selling price - total cost - total fees
- Profit margin: net profit / eBay selling price * 100
- ROI: net profit / total cost * 100
- Break-even price solves for the sale price needed after percentage fees

Profitability ratings:

- Excellent: ROI > 50% and margin > 25%
- Good: ROI > 25% and margin > 15%
- Weak: ROI > 10%
- Avoid: all other cases
