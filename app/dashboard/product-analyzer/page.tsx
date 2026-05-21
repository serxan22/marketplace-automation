import { ProductAnalyzerForm } from "@/components/product-analyzer/product-analyzer-form";

export const metadata = {
  title: "Product Profit Analyzer | Marketplace Automation"
};

export default function ProductAnalyzerPage() {
  return (
    <main className="dashboard-shell">
      <section className="dashboard-hero" aria-labelledby="product-analyzer-title">
        <div>
          <p className="eyebrow">eBay research workspace</p>
          <h1 id="product-analyzer-title">Product Profit Analyzer</h1>
          <p>Analyze product profitability before listing on eBay</p>
        </div>
      </section>

      <ProductAnalyzerForm />
    </main>
  );
}
