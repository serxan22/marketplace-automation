import { BarChart3, CircleDollarSign, Gauge, TrendingUp } from "lucide-react";
import type { AIAnalysisResult } from "@/lib/product-analyzer/types";
import type { calculateAnalyzerMetrics } from "@/lib/product-analyzer/calculations";

type Metrics = ReturnType<typeof calculateAnalyzerMetrics>;

export function ProfitSummaryCard({
  metrics,
  analysis
}: {
  metrics: Metrics;
  analysis: AIAnalysisResult | null;
}) {
  const suggested = metrics.priceSuggestions;
  const recommendationPrice = analysis?.recommendedPrice ?? suggested.recommendedPrice;

  return (
    <section className="dashboard-card result-card">
      <div className="card-heading">
        <div>
          <p className="eyebrow">Profit result</p>
          <h2>Expected Outcome</h2>
        </div>
        <span className={`rating-badge rating-${metrics.rating.toLowerCase()}`}>
          {metrics.rating}
        </span>
      </div>

      <div className="metric-hero">
        <div>
          <span>Net profit</span>
          <strong className={metrics.netProfit >= 0 ? "positive" : "negative"}>
            {formatMoney(metrics.netProfit)}
          </strong>
        </div>
        <CircleDollarSign size={34} />
      </div>

      <div className="metric-grid">
        <Metric label="Profit margin" value={`${metrics.profitMargin.toFixed(1)}%`} icon={<Gauge size={18} />} />
        <Metric label="ROI" value={`${metrics.roi.toFixed(1)}%`} icon={<TrendingUp size={18} />} />
        <Metric label="Break-even" value={formatMoney(metrics.breakEvenPrice)} icon={<BarChart3 size={18} />} />
        <Metric label="Recommended" value={formatMoney(recommendationPrice)} icon={<CircleDollarSign size={18} />} />
      </div>

      <div className="price-strip">
        <div>
          <span>Minimum</span>
          <strong>{formatMoney(analysis?.minimumPrice ?? suggested.minimumPrice)}</strong>
        </div>
        <div>
          <span>Competitive</span>
          <strong>{formatMoney(suggested.competitivePrice)}</strong>
        </div>
        <div>
          <span>Premium</span>
          <strong>{formatMoney(analysis?.premiumPrice ?? suggested.premiumPrice)}</strong>
        </div>
      </div>

      <dl className="cost-list">
        <div>
          <dt>Total cost</dt>
          <dd>{formatMoney(metrics.totalCost)}</dd>
        </div>
        <div>
          <dt>Total fees</dt>
          <dd>{formatMoney(metrics.totalFees)}</dd>
        </div>
        <div>
          <dt>Marketplace fee</dt>
          <dd>{formatMoney(metrics.marketplaceFees)}</dd>
        </div>
        <div>
          <dt>Payment fee</dt>
          <dd>{formatMoney(metrics.paymentProcessingFee)}</dd>
        </div>
        <div>
          <dt>Ad fee</dt>
          <dd>{formatMoney(metrics.adFee)}</dd>
        </div>
      </dl>
    </section>
  );
}

function Metric({ label, value, icon }: { label: string; value: string; icon: React.ReactNode }) {
  return (
    <div className="metric-tile">
      <span>{icon}</span>
      <div>
        <p>{label}</p>
        <strong>{value}</strong>
      </div>
    </div>
  );
}

function formatMoney(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD"
  }).format(Number.isFinite(value) ? value : 0);
}
