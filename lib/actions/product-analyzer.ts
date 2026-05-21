"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  competitorPriceInputSchema,
  productAnalyzerSaveSchema,
  productStatusSchema
} from "@/lib/product-analyzer/schemas";
import type {
  AIAnalysisResult,
  CompetitorPrice,
  CompetitorPriceInput,
  ProductAnalyzerSaveInput,
  ProductStatus,
  SavedProduct
} from "@/lib/product-analyzer/types";

type ActionResult<T> = {
  ok: boolean;
  data?: T;
  message?: string;
};

type DbRow = Record<string, unknown>;

export async function fetchSavedProducts(): Promise<ActionResult<SavedProduct[]>> {
  const auth = await getAuthenticatedSupabase();

  if (!auth.ok) {
    return { ok: false, data: [], message: auth.message };
  }

  const { supabase, userId } = auth;
  const { data, error } = await supabase
    .from("product_analyzer_items")
    .select("*, product_competitor_prices(*)")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) {
    return { ok: false, data: [], message: error.message };
  }

  return {
    ok: true,
    data: (data ?? []).map(mapDbProduct)
  };
}

export async function saveProductAnalysis(
  input: ProductAnalyzerSaveInput,
  competitors: CompetitorPriceInput[]
): Promise<ActionResult<SavedProduct>> {
  const auth = await getAuthenticatedSupabase();

  if (!auth.ok) {
    return { ok: false, message: auth.message };
  }

  const parsed = productAnalyzerSaveSchema.parse(input);
  const parsedCompetitors = competitorPriceInputSchema.array().parse(competitors);
  const { supabase, userId } = auth;
  const { data, error } = await supabase
    .from("product_analyzer_items")
    .insert(toDbProduct(parsed, userId))
    .select("*")
    .single();

  if (error) {
    return { ok: false, message: error.message };
  }

  if (parsedCompetitors.length > 0) {
    const { error: competitorError } = await supabase
      .from("product_competitor_prices")
      .insert(parsedCompetitors.map((competitor) => toDbCompetitor(competitor, data.id, userId)));

    if (competitorError) {
      return { ok: false, message: competitorError.message };
    }
  }

  revalidatePath("/dashboard/product-analyzer");
  const saved = await fetchSavedProducts();
  const product = saved.data?.find((item) => item.id === data.id);

  return {
    ok: true,
    data: product ?? mapDbProduct({ ...data, product_competitor_prices: [] })
  };
}

export async function updateProductAnalysis(
  id: string,
  input: ProductAnalyzerSaveInput,
  competitors: CompetitorPriceInput[]
): Promise<ActionResult<SavedProduct>> {
  const auth = await getAuthenticatedSupabase();

  if (!auth.ok) {
    return { ok: false, message: auth.message };
  }

  const parsed = productAnalyzerSaveSchema.parse(input);
  const parsedCompetitors = competitorPriceInputSchema.array().parse(competitors);
  const { supabase, userId } = auth;
  const { data, error } = await supabase
    .from("product_analyzer_items")
    .update(toDbProduct(parsed, userId))
    .eq("id", id)
    .eq("user_id", userId)
    .select("*")
    .single();

  if (error) {
    return { ok: false, message: error.message };
  }

  const { error: deleteCompetitorsError } = await supabase
    .from("product_competitor_prices")
    .delete()
    .eq("product_id", id)
    .eq("user_id", userId);

  if (deleteCompetitorsError) {
    return { ok: false, message: deleteCompetitorsError.message };
  }

  if (parsedCompetitors.length > 0) {
    const { error: insertCompetitorsError } = await supabase
      .from("product_competitor_prices")
      .insert(parsedCompetitors.map((competitor) => toDbCompetitor(competitor, id, userId)));

    if (insertCompetitorsError) {
      return { ok: false, message: insertCompetitorsError.message };
    }
  }

  revalidatePath("/dashboard/product-analyzer");
  const saved = await fetchSavedProducts();
  const product = saved.data?.find((item) => item.id === data.id);

  return {
    ok: true,
    data: product ?? mapDbProduct({ ...data, product_competitor_prices: [] })
  };
}

export async function updateProductStatus(
  id: string,
  status: ProductStatus
): Promise<ActionResult<null>> {
  const auth = await getAuthenticatedSupabase();

  if (!auth.ok) {
    return { ok: false, message: auth.message };
  }

  const parsedStatus = productStatusSchema.parse(status);
  const { error } = await auth.supabase
    .from("product_analyzer_items")
    .update({ status: parsedStatus })
    .eq("id", id)
    .eq("user_id", auth.userId);

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/dashboard/product-analyzer");
  return { ok: true, data: null };
}

export async function deleteProductAnalysis(id: string): Promise<ActionResult<null>> {
  const auth = await getAuthenticatedSupabase();

  if (!auth.ok) {
    return { ok: false, message: auth.message };
  }

  const { error } = await auth.supabase
    .from("product_analyzer_items")
    .delete()
    .eq("id", id)
    .eq("user_id", auth.userId);

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/dashboard/product-analyzer");
  return { ok: true, data: null };
}

async function getAuthenticatedSupabase() {
  const supabase = await createSupabaseServerClient();

  if (!supabase) {
    return {
      ok: false as const,
      message: "Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY."
    };
  }

  const {
    data: { user },
    error
  } = await supabase.auth.getUser();

  if (error || !user) {
    return {
      ok: false as const,
      message: "Sign in with Supabase auth to save and load analyzed products."
    };
  }

  return {
    ok: true as const,
    supabase,
    userId: user.id
  };
}

function toDbProduct(input: ProductAnalyzerSaveInput, userId: string) {
  return {
    user_id: userId,
    product_url: input.productUrl,
    source_name: input.sourceName,
    title: input.title,
    category: input.category,
    purchase_cost: input.purchaseCost,
    shipping_to_me: input.shippingToMe,
    shipping_to_buyer: input.shippingToBuyer,
    ebay_price: input.ebayPrice,
    ebay_fee_percent: input.ebayFeePercent,
    payment_fee_percent: input.paymentFeePercent,
    promoted_listing_percent: input.promotedListingPercent,
    other_costs: input.otherCosts,
    quantity: input.quantity,
    total_cost: input.totalCost,
    total_fees: input.totalFees,
    net_profit: input.netProfit,
    profit_margin: input.profitMargin,
    roi: input.roi,
    recommended_price: input.recommendedPrice,
    break_even_price: input.breakEvenPrice,
    minimum_price: input.minimumPrice,
    competitive_price: input.competitivePrice,
    premium_price: input.premiumPrice,
    demand_level: input.demandLevel,
    competition_level: input.competitionLevel,
    risk_level: input.riskLevel,
    ai_recommendation: input.aiRecommendation,
    ai_summary: input.aiSummary,
    suggested_title: input.suggestedTitle,
    suggested_description: input.suggestedDescription,
    keywords: input.keywords,
    advantages: input.advantages,
    risks: input.risks,
    status: input.status,
    notes: input.notes
  };
}

function toDbCompetitor(input: CompetitorPriceInput, productId: string, userId: string) {
  return {
    product_id: productId,
    user_id: userId,
    marketplace: input.marketplace,
    competitor_url: input.competitorUrl,
    price: input.price,
    shipping_price: input.shippingPrice,
    condition: input.condition,
    notes: input.notes
  };
}

function mapDbProduct(row: DbRow): SavedProduct {
  const competitorRows = Array.isArray(row.product_competitor_prices)
    ? (row.product_competitor_prices as DbRow[])
    : [];

  return {
    id: toText(row.id),
    userId: toText(row.user_id),
    productUrl: toText(row.product_url),
    sourceName: toText(row.source_name),
    title: toText(row.title),
    category: toText(row.category),
    purchaseCost: toNumber(row.purchase_cost),
    shippingToMe: toNumber(row.shipping_to_me),
    shippingToBuyer: toNumber(row.shipping_to_buyer),
    ebayPrice: toNumber(row.ebay_price),
    ebayFeePercent: toNumber(row.ebay_fee_percent),
    paymentFeePercent: toNumber(row.payment_fee_percent),
    promotedListingPercent: toNumber(row.promoted_listing_percent),
    otherCosts: toNumber(row.other_costs),
    quantity: Number(row.quantity ?? 1),
    totalCost: toNumber(row.total_cost),
    totalFees: toNumber(row.total_fees),
    netProfit: toNumber(row.net_profit),
    profitMargin: toNumber(row.profit_margin),
    roi: toNumber(row.roi),
    recommendedPrice: toNumber(row.recommended_price),
    breakEvenPrice: toNumber(row.break_even_price),
    minimumPrice: toNumber(row.minimum_price),
    competitivePrice: toNumber(row.competitive_price),
    premiumPrice: toNumber(row.premium_price),
    demandLevel: toLevel(row.demand_level),
    competitionLevel: toLevel(row.competition_level),
    riskLevel: toLevel(row.risk_level),
    aiRecommendation: toRecommendation(row.ai_recommendation),
    aiSummary: toText(row.ai_summary),
    suggestedTitle: toText(row.suggested_title),
    suggestedDescription: toText(row.suggested_description),
    keywords: toStringArray(row.keywords),
    advantages: toStringArray(row.advantages),
    risks: toStringArray(row.risks),
    status: toStatus(row.status),
    notes: toText(row.notes),
    createdAt: toText(row.created_at),
    updatedAt: toText(row.updated_at),
    competitorPrices: competitorRows.map(mapDbCompetitor)
  };
}

function mapDbCompetitor(row: DbRow): CompetitorPrice {
  return {
    id: toText(row.id),
    productId: toText(row.product_id),
    userId: toText(row.user_id),
    marketplace: toText(row.marketplace),
    competitorUrl: toText(row.competitor_url),
    price: toNumber(row.price),
    shippingPrice: toNumber(row.shipping_price),
    condition: toText(row.condition),
    notes: toText(row.notes),
    createdAt: toText(row.created_at)
  };
}

function toNumber(value: unknown) {
  const numberValue = Number(value ?? 0);
  return Number.isFinite(numberValue) ? numberValue : 0;
}

function toText(value: unknown) {
  return typeof value === "string" ? value : "";
}

function toStringArray(value: unknown) {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

function toStatus(value: unknown): ProductStatus {
  return productStatusSchema.safeParse(value).data ?? "researching";
}

function toLevel(value: unknown): AIAnalysisResult["demandLevel"] | null {
  return value === "low" || value === "medium" || value === "high" ? value : null;
}

function toRecommendation(value: unknown): AIAnalysisResult["recommendation"] | null {
  return value === "strong_buy" || value === "consider" || value === "avoid" ? value : null;
}
