import { Bot, Loader2, ShieldAlert, Sparkles, Tags } from "lucide-react";
import type { AIAnalysisResult } from "@/lib/product-analyzer/types";

export function AIAnalysisCard({
  analysis,
  isLoading
}: {
  analysis: AIAnalysisResult | null;
  isLoading: boolean;
}) {
  if (isLoading) {
    return (
      <section className="dashboard-card ai-card">
        <div className="empty-state">
          <Loader2 className="spin" size={28} />
          <strong>Analyzing product</strong>
        </div>
      </section>
    );
  }

  if (!analysis) {
    return (
      <section className="dashboard-card ai-card">
        <div className="card-heading">
          <div>
            <p className="eyebrow">AI advice</p>
            <h2>Listing Intelligence</h2>
          </div>
          <Bot size={22} />
        </div>
        <div className="empty-state compact">
          <Sparkles size={24} />
          <strong>No analysis yet</strong>
        </div>
      </section>
    );
  }

  return (
    <section className="dashboard-card ai-card">
      <div className="card-heading">
        <div>
          <p className="eyebrow">AI advice</p>
          <h2>Listing Intelligence</h2>
        </div>
        <span className={`recommendation-badge recommendation-${analysis.recommendation}`}>
          {formatRecommendation(analysis.recommendation)}
        </span>
      </div>

      <div className="risk-grid">
        <LevelBadge label="Demand" value={analysis.demandLevel} />
        <LevelBadge label="Competition" value={analysis.competitionLevel} />
        <LevelBadge label="Risk" value={analysis.riskLevel} />
      </div>

      <p className="analysis-summary">{analysis.profitSummary}</p>

      <div className="analysis-block">
        <span>
          <Tags size={16} />
          Suggested title
        </span>
        <strong>{analysis.suggestedTitle || "Add product title for a stronger suggestion"}</strong>
      </div>

      <div className="keyword-row">
        {analysis.keywords.length > 0
          ? analysis.keywords.map((keyword) => <span key={keyword}>{keyword}</span>)
          : null}
      </div>

      <div className="analysis-lists">
        <div>
          <h3>Advantages</h3>
          <ul>
            {analysis.advantages.map((advantage) => (
              <li key={advantage}>{advantage}</li>
            ))}
          </ul>
        </div>
        <div>
          <h3>
            <ShieldAlert size={16} />
            Risks
          </h3>
          <ul>
            {analysis.risks.map((risk) => (
              <li key={risk}>{risk}</li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

function LevelBadge({ label, value }: { label: string; value: "low" | "medium" | "high" }) {
  return (
    <div className="level-badge">
      <span>{label}</span>
      <strong className={`level-${value}`}>{value}</strong>
    </div>
  );
}

function formatRecommendation(value: AIAnalysisResult["recommendation"]) {
  return value.replace("_", " ");
}
