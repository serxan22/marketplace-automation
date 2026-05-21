import { NextResponse } from "next/server";
import {
  aiAnalysisResultSchema,
  competitorPriceInputSchema,
  productAnalyzerInputSchema
} from "@/lib/product-analyzer/schemas";
import {
  calculateAnalyzerMetrics,
  getProfitabilityRating,
  roundMoney
} from "@/lib/product-analyzer/calculations";
import type {
  AIAnalysisResult,
  CompetitorPriceInput,
  ProductAnalyzerInput
} from "@/lib/product-analyzer/types";

const aiResponseJsonSchema = {
  type: "object",
  additionalProperties: false,
  required: [
    "recommendation",
    "recommendedPrice",
    "minimumPrice",
    "premiumPrice",
    "demandLevel",
    "competitionLevel",
    "riskLevel",
    "profitSummary",
    "suggestedTitle",
    "suggestedDescription",
    "keywords",
    "advantages",
    "risks",
    "finalAdvice"
  ],
  properties: {
    recommendation: {
      type: "string",
      enum: ["strong_buy", "consider", "avoid"]
    },
    recommendedPrice: { type: "number", minimum: 0 },
    minimumPrice: { type: "number", minimum: 0 },
    premiumPrice: { type: "number", minimum: 0 },
    demandLevel: { type: "string", enum: ["low", "medium", "high"] },
    competitionLevel: { type: "string", enum: ["low", "medium", "high"] },
    riskLevel: { type: "string", enum: ["low", "medium", "high"] },
    profitSummary: { type: "string" },
    suggestedTitle: { type: "string" },
    suggestedDescription: { type: "string" },
    keywords: {
      type: "array",
      items: { type: "string" }
    },
    advantages: {
      type: "array",
      items: { type: "string" }
    },
    risks: {
      type: "array",
      items: { type: "string" }
    },
    finalAdvice: { type: "string" }
  }
};

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const product = productAnalyzerInputSchema.parse(body.product ?? body);
    const competitors = competitorPriceInputSchema.array().parse(body.competitors ?? []);
    const calculations = calculateAnalyzerMetrics(product, competitors);

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({
        success: true,
        source: "heuristic",
        analysis: createHeuristicAnalysis(product, competitors)
      });
    }

    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL ?? "gpt-4.1-mini",
        input: [
          {
            role: "system",
            content:
              "You are a careful eBay product profitability analyst. Return only structured JSON. Never invent market data, search results, demand metrics, competitor prices, or scraped details. Clearly separate user-provided data, calculated data, estimated guidance, and unavailable market data. If real price data is unavailable, tell the user to verify manually or connect a product search API later."
          },
          {
            role: "user",
            content: JSON.stringify({
              userProvidedProduct: product,
              userProvidedCompetitorPrices: competitors,
              calculatedProfitability: calculations,
              task:
                "Analyze whether this product is worth selling on eBay. Use competitor prices only if provided by the user. Do not claim URL scraping or external price research was performed."
            })
          }
        ],
        text: {
          format: {
            type: "json_schema",
            name: "product_profit_analysis",
            strict: true,
            schema: aiResponseJsonSchema
          }
        }
      })
    });

    const payload = await response.json();
    const outputText = extractOutputText(payload);

    if (!response.ok || !outputText) {
      return NextResponse.json({
        success: true,
        source: "heuristic",
        warning:
          payload?.error?.message ??
          "AI analysis was unavailable, so a calculation-based fallback was returned.",
        analysis: createHeuristicAnalysis(product, competitors)
      });
    }

    const analysis = aiAnalysisResultSchema.parse(JSON.parse(outputText));

    return NextResponse.json({
      success: true,
      source: "ai",
      analysis
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : "Unable to analyze this product."
      },
      { status: 400 }
    );
  }
}

function extractOutputText(payload: unknown): string {
  if (!payload || typeof payload !== "object") {
    return "";
  }

  const maybePayload = payload as {
    output_text?: unknown;
    output?: Array<{
      content?: Array<{
        text?: unknown;
        output_text?: unknown;
      }>;
    }>;
  };

  if (typeof maybePayload.output_text === "string") {
    return maybePayload.output_text;
  }

  return (
    maybePayload.output
      ?.flatMap((item) => item.content ?? [])
      .map((content) => {
        if (typeof content.text === "string") {
          return content.text;
        }

        if (typeof content.output_text === "string") {
          return content.output_text;
        }

        return "";
      })
      .join("") ?? ""
  );
}

function createHeuristicAnalysis(
  product: ProductAnalyzerInput,
  competitors: CompetitorPriceInput[]
): AIAnalysisResult {
  const metrics = calculateAnalyzerMetrics(product, competitors);
  const rating = getProfitabilityRating({
    roi: metrics.roi,
    profitMargin: metrics.profitMargin
  });
  const recommendation =
    rating === "Excellent" ? "strong_buy" : rating === "Avoid" ? "avoid" : "consider";
  const keywords = createKeywords(product.title, product.category);
  const hasCompetitors = competitors.length > 0;
  const demandLevel = hasCompetitors ? "medium" : "low";
  const riskLevel = metrics.netProfit <= 0 || metrics.roi < 10 ? "high" : "medium";
  const recommendedPrice =
    metrics.priceSuggestions.recommendedPrice || product.ebayPrice || metrics.breakEvenPrice;

  return {
    recommendation,
    recommendedPrice: roundMoney(recommendedPrice),
    minimumPrice: roundMoney(metrics.priceSuggestions.minimumPrice),
    premiumPrice: roundMoney(metrics.priceSuggestions.premiumPrice),
    demandLevel,
    competitionLevel: hasCompetitors ? "medium" : "low",
    riskLevel,
    profitSummary: `Calculation-based analysis: ${rating} profitability with ${metrics.profitMargin.toFixed(
      1
    )}% margin and ${metrics.roi.toFixed(
      1
    )}% ROI. No live market data was fetched; verify prices manually or connect a product search API before buying inventory.`,
    suggestedTitle: product.title
      ? product.title.slice(0, 80)
      : "SEO optimized eBay title pending product details",
    suggestedDescription:
      "Describe the product condition, included accessories, handling time, shipping policy, and return terms. Verify brand permissions and market price data before listing.",
    keywords,
    advantages: [
      metrics.netProfit > 0 ? "Projected profit is positive at the entered eBay price." : "Inputs are ready for break-even review.",
      hasCompetitors
        ? "Manual competitor prices are included in the pricing suggestion."
        : "Pricing model is ready for competitor data when available."
    ],
    risks: [
      "No automatic URL parsing or live marketplace scraping was performed.",
      "Check brand, IP, return, and refund risk manually before listing."
    ],
    finalAdvice:
      recommendation === "avoid"
        ? "Avoid this item unless the purchase cost drops or the verified selling price increases."
        : "Consider this product only after manually verifying comparable sold listings, supplier reliability, and eBay policy risk."
  };
}

function createKeywords(title: string, category: string) {
  const tokens = `${title} ${category}`
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter((word) => word.length > 2);

  return Array.from(new Set(tokens)).slice(0, 10);
}
