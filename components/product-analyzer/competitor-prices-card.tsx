"use client";

import { useState } from "react";
import { ExternalLink, Plus, Trash2 } from "lucide-react";
import type { CompetitorPriceInput } from "@/lib/product-analyzer/types";

const emptyCompetitor: CompetitorPriceInput = {
  marketplace: "",
  competitorUrl: "",
  price: 0,
  shippingPrice: 0,
  condition: "",
  notes: ""
};

type CompetitorSummary = {
  lowestPrice: number;
  averagePrice: number;
  highestPrice: number;
  recommendedPrice: number;
};

export function CompetitorPricesCard({
  competitors,
  onChange,
  summary
}: {
  competitors: CompetitorPriceInput[];
  onChange: (competitors: CompetitorPriceInput[]) => void;
  summary: CompetitorSummary;
}) {
  const [draft, setDraft] = useState<CompetitorPriceInput>(emptyCompetitor);
  const [error, setError] = useState("");

  function updateDraft(field: keyof CompetitorPriceInput, value: string) {
    setDraft((current) => ({
      ...current,
      [field]:
        field === "price" || field === "shippingPrice"
          ? Math.max(0, Number(value) || 0)
          : value
    }));
  }

  function addCompetitor() {
    if (!draft.marketplace.trim()) {
      setError("Marketplace is required.");
      return;
    }

    if (draft.price <= 0) {
      setError("Competitor price must be greater than zero.");
      return;
    }

    setError("");
    onChange([...competitors, draft]);
    setDraft(emptyCompetitor);
  }

  function removeCompetitor(index: number) {
    onChange(competitors.filter((_, currentIndex) => currentIndex !== index));
  }

  return (
    <section className="dashboard-card competitor-card">
      <div className="card-heading">
        <div>
          <p className="eyebrow">Market Price Comparison</p>
          <h2>Competitor Prices</h2>
        </div>
      </div>

      <div className="summary-strip">
        <SummaryItem label="Lowest" value={summary.lowestPrice} />
        <SummaryItem label="Average" value={summary.averagePrice} />
        <SummaryItem label="Highest" value={summary.highestPrice} />
        <SummaryItem label="Recommended" value={summary.recommendedPrice} />
      </div>

      <div className="competitor-form">
        <label className="field">
          <span>Marketplace</span>
          <input
            value={draft.marketplace}
            onChange={(event) => updateDraft("marketplace", event.target.value)}
            placeholder="eBay, Amazon, Walmart"
          />
        </label>
        <label className="field field-wide">
          <span>Competitor URL</span>
          <input
            value={draft.competitorUrl}
            onChange={(event) => updateDraft("competitorUrl", event.target.value)}
            placeholder="https://..."
          />
        </label>
        <label className="field">
          <span>Price</span>
          <input
            type="number"
            min="0"
            step="0.01"
            value={draft.price || ""}
            onChange={(event) => updateDraft("price", event.target.value)}
            placeholder="0.00"
          />
        </label>
        <label className="field">
          <span>Shipping</span>
          <input
            type="number"
            min="0"
            step="0.01"
            value={draft.shippingPrice || ""}
            onChange={(event) => updateDraft("shippingPrice", event.target.value)}
            placeholder="0.00"
          />
        </label>
        <label className="field">
          <span>Condition</span>
          <select
            value={draft.condition}
            onChange={(event) => updateDraft("condition", event.target.value)}
          >
            <option value="">Any</option>
            <option value="new">New</option>
            <option value="open_box">Open box</option>
            <option value="used">Used</option>
            <option value="refurbished">Refurbished</option>
          </select>
        </label>
        <label className="field field-wide">
          <span>Notes</span>
          <input
            value={draft.notes}
            onChange={(event) => updateDraft("notes", event.target.value)}
            placeholder="Sold count, listing quality, bundle differences"
          />
        </label>
        <button type="button" className="primary-button add-listing-button" onClick={addCompetitor}>
          <Plus size={18} />
          Add listing
        </button>
      </div>

      {error ? <p className="form-message error">{error}</p> : null}

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Marketplace</th>
              <th>Total price</th>
              <th>Condition</th>
              <th>Notes</th>
              <th aria-label="Actions" />
            </tr>
          </thead>
          <tbody>
            {competitors.length === 0 ? (
              <tr>
                <td colSpan={5} className="empty-cell">
                  No competitor prices added.
                </td>
              </tr>
            ) : (
              competitors.map((competitor, index) => (
                <tr key={`${competitor.marketplace}-${index}`}>
                  <td>
                    <div className="marketplace-cell">
                      <strong>{competitor.marketplace}</strong>
                      {competitor.competitorUrl ? (
                        <a href={competitor.competitorUrl} target="_blank" rel="noreferrer">
                          <ExternalLink size={14} />
                        </a>
                      ) : null}
                    </div>
                  </td>
                  <td>{formatMoney(competitor.price + competitor.shippingPrice)}</td>
                  <td>{competitor.condition || "Any"}</td>
                  <td>{competitor.notes || "-"}</td>
                  <td>
                    <button
                      type="button"
                      className="icon-button danger"
                      onClick={() => removeCompetitor(index)}
                      aria-label="Remove competitor listing"
                      title="Remove listing"
                    >
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function SummaryItem({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <span>{label}</span>
      <strong>{formatMoney(value)}</strong>
    </div>
  );
}

function formatMoney(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD"
  }).format(Number.isFinite(value) ? value : 0);
}
