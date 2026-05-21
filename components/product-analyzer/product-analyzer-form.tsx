"use client";

import { useCallback, useEffect, useMemo, useState, useTransition } from "react";
import {
  Bot,
  Check,
  ClipboardList,
  Loader2,
  RefreshCw,
  Save,
  Search,
  Sparkles
} from "lucide-react";
import { AIAnalysisCard } from "./ai-analysis-card";
import { CompetitorPricesCard } from "./competitor-prices-card";
import { ProfitSummaryCard } from "./profit-summary-card";
import { SavedProductsTable } from "./saved-products-table";
import {
  deleteProductAnalysis,
  fetchSavedProducts,
  saveProductAnalysis,
  updateProductAnalysis,
  updateProductStatus
} from "@/lib/actions/product-analyzer";
import { calculateAnalyzerMetrics } from "@/lib/product-analyzer/calculations";
import type {
  AIAnalysisResult,
  CompetitorPriceInput,
  ProductAnalyzerInput,
  ProductAnalyzerSaveInput,
  ProductStatus,
  SavedProduct
} from "@/lib/product-analyzer/types";

const defaultProduct: ProductAnalyzerInput = {
  productUrl: "",
  title: "",
  sourceName: "",
  purchaseCost: 0,
  shippingToMe: 0,
  shippingToBuyer: 0,
  ebayPrice: 0,
  category: "",
  ebayFeePercent: 13.25,
  paymentFeePercent: 3,
  promotedListingPercent: 2,
  otherCosts: 0,
  quantity: 1,
  notes: ""
};

export function ProductAnalyzerForm() {
  const [form, setForm] = useState<ProductAnalyzerInput>(defaultProduct);
  const [competitors, setCompetitors] = useState<CompetitorPriceInput[]>([]);
  const [analysis, setAnalysis] = useState<AIAnalysisResult | null>(null);
  const [savedProducts, setSavedProducts] = useState<SavedProduct[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [isParsingUrl, setIsParsingUrl] = useState(false);
  const [isPending, startTransition] = useTransition();

  const metrics = useMemo(() => calculateAnalyzerMetrics(form, competitors), [form, competitors]);

  const refreshProducts = useCallback(() => {
    startTransition(async () => {
      const result = await fetchSavedProducts();
      setSavedProducts(result.data ?? []);
      if (!result.ok && result.message) {
        setMessage(result.message);
      }
    });
  }, []);

  useEffect(() => {
    refreshProducts();
  }, [refreshProducts]);

  function updateTextField(field: keyof ProductAnalyzerInput, value: string) {
    setForm((current) => ({
      ...current,
      [field]: value
    }));
  }

  function updateNumberField(field: keyof ProductAnalyzerInput, value: string) {
    const parsed = value === "" ? 0 : Number(value);
    setForm((current) => ({
      ...current,
      [field]: Number.isFinite(parsed) ? Math.max(0, parsed) : 0
    }));
  }

  async function handleAnalyze() {
    setIsAiLoading(true);
    setMessage("");

    try {
      const response = await fetch("/api/product-analyzer/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ product: form, competitors })
      });
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message ?? "Unable to analyze product.");
      }

      setAnalysis(result.analysis);
      setMessage(
        result.source === "ai"
          ? "AI analysis complete."
          : "Calculation-based analysis complete. Add OPENAI_API_KEY for model-backed advice."
      );
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to analyze product.");
    } finally {
      setIsAiLoading(false);
    }
  }

  async function handleParseUrl() {
    if (!form.productUrl) {
      setMessage("Paste a product URL first.");
      return;
    }

    setIsParsingUrl(true);
    setMessage("");

    try {
      const response = await fetch("/api/product-analyzer/parse-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productUrl: form.productUrl })
      });
      const result = await response.json();
      setMessage(result.message ?? "Automatic URL parsing is not enabled yet.");
    } finally {
      setIsParsingUrl(false);
    }
  }

  function buildSavePayload(): ProductAnalyzerSaveInput {
    const suggested = metrics.priceSuggestions;
    const currentStatus = editingId
      ? savedProducts.find((product) => product.id === editingId)?.status ?? "researching"
      : "researching";

    return {
      ...form,
      totalCost: metrics.totalCost,
      totalFees: metrics.totalFees,
      netProfit: metrics.netProfit,
      profitMargin: metrics.profitMargin,
      roi: metrics.roi,
      recommendedPrice: analysis?.recommendedPrice ?? suggested.recommendedPrice,
      breakEvenPrice: metrics.breakEvenPrice,
      minimumPrice: analysis?.minimumPrice ?? suggested.minimumPrice,
      competitivePrice: suggested.competitivePrice,
      premiumPrice: analysis?.premiumPrice ?? suggested.premiumPrice,
      demandLevel: analysis?.demandLevel,
      competitionLevel: analysis?.competitionLevel,
      riskLevel: analysis?.riskLevel,
      aiRecommendation: analysis?.recommendation,
      aiSummary: analysis?.profitSummary ?? "",
      suggestedTitle: analysis?.suggestedTitle ?? "",
      suggestedDescription: analysis?.suggestedDescription ?? "",
      keywords: analysis?.keywords ?? [],
      advantages: analysis?.advantages ?? [],
      risks: analysis?.risks ?? [],
      status: currentStatus
    };
  }

  function handleSave() {
    setMessage("");
    startTransition(async () => {
      const payload = buildSavePayload();
      const result = editingId
        ? await updateProductAnalysis(editingId, payload, competitors)
        : await saveProductAnalysis(payload, competitors);

      if (!result.ok) {
        setMessage(result.message ?? "Unable to save product.");
        return;
      }

      setMessage(editingId ? "Product updated." : "Product saved.");
      setEditingId(null);
      refreshProducts();
    });
  }

  function handleEditProduct(product: SavedProduct) {
    setEditingId(product.id);
    setForm({
      productUrl: product.productUrl,
      title: product.title,
      sourceName: product.sourceName,
      purchaseCost: product.purchaseCost,
      shippingToMe: product.shippingToMe,
      shippingToBuyer: product.shippingToBuyer,
      ebayPrice: product.ebayPrice,
      category: product.category,
      ebayFeePercent: product.ebayFeePercent,
      paymentFeePercent: product.paymentFeePercent,
      promotedListingPercent: product.promotedListingPercent,
      otherCosts: product.otherCosts,
      quantity: product.quantity,
      notes: product.notes
    });
    setCompetitors(product.competitorPrices);
    setAnalysis(
      product.aiRecommendation
        ? {
            recommendation: product.aiRecommendation,
            recommendedPrice: product.recommendedPrice,
            minimumPrice: product.minimumPrice,
            premiumPrice: product.premiumPrice,
            demandLevel: product.demandLevel ?? "medium",
            competitionLevel: product.competitionLevel ?? "medium",
            riskLevel: product.riskLevel ?? "medium",
            profitSummary: product.aiSummary || "Saved analysis loaded.",
            suggestedTitle: product.suggestedTitle,
            suggestedDescription: product.suggestedDescription,
            keywords: product.keywords,
            advantages: product.advantages,
            risks: product.risks,
            finalAdvice: product.aiSummary || "Review the saved analysis and update inputs as needed."
          }
        : null
    );
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleDeleteProduct(id: string) {
    startTransition(async () => {
      const result = await deleteProductAnalysis(id);

      if (!result.ok) {
        setMessage(result.message ?? "Unable to delete product.");
        return;
      }

      if (editingId === id) {
        handleReset();
      }

      setMessage("Product deleted.");
      refreshProducts();
    });
  }

  function handleStatusChange(id: string, status: ProductStatus) {
    startTransition(async () => {
      const result = await updateProductStatus(id, status);

      if (!result.ok) {
        setMessage(result.message ?? "Unable to update status.");
        return;
      }

      setSavedProducts((items) =>
        items.map((item) => (item.id === id ? { ...item, status } : item))
      );
    });
  }

  function handleReset() {
    setForm(defaultProduct);
    setCompetitors([]);
    setAnalysis(null);
    setEditingId(null);
    setMessage("");
  }

  function applyRecommendedPrice() {
    const recommendedPrice = analysis?.recommendedPrice ?? metrics.priceSuggestions.recommendedPrice;
    setForm((current) => ({
      ...current,
      ebayPrice: recommendedPrice
    }));
  }

  const recommendedPrice = analysis?.recommendedPrice ?? metrics.priceSuggestions.recommendedPrice;

  return (
    <div className="analyzer-stack">
      <section className="analyzer-grid analyzer-grid-primary">
        <div className="dashboard-card product-input-card">
          <div className="card-heading">
            <div>
              <p className="eyebrow">Product input</p>
              <h2>Research Details</h2>
            </div>
            {editingId ? <span className="status-pill status-researching">Editing</span> : null}
          </div>

          <div className="form-grid form-grid-wide">
            <label className="field field-wide">
              <span>Product URL</span>
              <div className="input-action-row">
                <input
                  value={form.productUrl}
                  onChange={(event) => updateTextField("productUrl", event.target.value)}
                  placeholder="https://supplier.example/product"
                />
                <button
                  type="button"
                  className="icon-button"
                  onClick={handleParseUrl}
                  disabled={isParsingUrl}
                  aria-label="Try URL parsing"
                  title="Try URL parsing"
                >
                  {isParsingUrl ? <Loader2 className="spin" size={18} /> : <Search size={18} />}
                </button>
              </div>
            </label>

            <label className="field field-wide">
              <span>Product title</span>
              <input
                value={form.title}
                onChange={(event) => updateTextField("title", event.target.value)}
                placeholder="Product name"
              />
            </label>

            <label className="field">
              <span>Supplier</span>
              <input
                value={form.sourceName}
                onChange={(event) => updateTextField("sourceName", event.target.value)}
                placeholder="Supplier name"
              />
            </label>

            <label className="field">
              <span>eBay category</span>
              <input
                value={form.category}
                onChange={(event) => updateTextField("category", event.target.value)}
                placeholder="Category"
              />
            </label>
          </div>

          <div className="form-section-title">Costs</div>
          <div className="form-grid">
            <NumberField
              label="Purchase cost"
              value={form.purchaseCost}
              onChange={(value) => updateNumberField("purchaseCost", value)}
            />
            <NumberField
              label="Shipping to me"
              value={form.shippingToMe}
              onChange={(value) => updateNumberField("shippingToMe", value)}
            />
            <NumberField
              label="Shipping to buyer"
              value={form.shippingToBuyer}
              onChange={(value) => updateNumberField("shippingToBuyer", value)}
            />
            <NumberField
              label="Other costs"
              value={form.otherCosts}
              onChange={(value) => updateNumberField("otherCosts", value)}
            />
            <NumberField
              label="Quantity"
              value={form.quantity}
              step="1"
              onChange={(value) => updateNumberField("quantity", value)}
            />
            <NumberField
              label="eBay selling price"
              value={form.ebayPrice}
              onChange={(value) => updateNumberField("ebayPrice", value)}
            />
          </div>

          <div className="form-section-title">Fees</div>
          <div className="form-grid">
            <NumberField
              label="eBay fee %"
              value={form.ebayFeePercent}
              onChange={(value) => updateNumberField("ebayFeePercent", value)}
            />
            <NumberField
              label="Payment fee %"
              value={form.paymentFeePercent}
              onChange={(value) => updateNumberField("paymentFeePercent", value)}
            />
            <NumberField
              label="Promoted listing %"
              value={form.promotedListingPercent}
              onChange={(value) => updateNumberField("promotedListingPercent", value)}
            />
          </div>

          <label className="field">
            <span>Notes</span>
            <textarea
              value={form.notes}
              onChange={(event) => updateTextField("notes", event.target.value)}
              placeholder="Supplier constraints, condition notes, policy checks"
              rows={4}
            />
          </label>

          <div className="button-row">
            <button type="button" className="primary-button" onClick={handleAnalyze} disabled={isAiLoading}>
              {isAiLoading ? <Loader2 className="spin" size={18} /> : <Sparkles size={18} />}
              Analyze
            </button>
            <button type="button" className="secondary-button" onClick={handleSave} disabled={isPending}>
              {isPending ? <Loader2 className="spin" size={18} /> : <Save size={18} />}
              {editingId ? "Update product" : "Save product"}
            </button>
            <button type="button" className="ghost-button" onClick={applyRecommendedPrice}>
              <Check size={18} />
              Apply ${recommendedPrice.toFixed(2)}
            </button>
            <button type="button" className="ghost-button" onClick={handleReset}>
              <RefreshCw size={18} />
              Reset
            </button>
          </div>

          {message ? <p className="form-message">{message}</p> : null}
        </div>

        <div className="side-panel-stack">
          <ProfitSummaryCard metrics={metrics} analysis={analysis} />
          <AIAnalysisCard analysis={analysis} isLoading={isAiLoading} />
        </div>
      </section>

      <section className="analyzer-grid">
        <CompetitorPricesCard
          competitors={competitors}
          onChange={setCompetitors}
          summary={metrics.priceSuggestions}
        />
      </section>

      <section className="dashboard-card saved-section">
        <div className="card-heading">
          <div>
            <p className="eyebrow">Tracking</p>
            <h2>Saved Products</h2>
          </div>
          <div className="saved-count">
            <ClipboardList size={18} />
            {savedProducts.length}
          </div>
        </div>
        <SavedProductsTable
          products={savedProducts}
          loading={isPending}
          onEdit={handleEditProduct}
          onDelete={handleDeleteProduct}
          onStatusChange={handleStatusChange}
        />
      </section>
    </div>
  );
}

function NumberField({
  label,
  value,
  step = "0.01",
  onChange
}: {
  label: string;
  value: number;
  step?: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      <input
        type="number"
        min="0"
        step={step}
        value={value || ""}
        onChange={(event) => onChange(event.target.value)}
        placeholder="0.00"
      />
    </label>
  );
}
