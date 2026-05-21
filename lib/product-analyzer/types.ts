import type { z } from "zod";
import type {
  aiAnalysisResultSchema,
  competitorPriceInputSchema,
  productAnalyzerInputSchema,
  productAnalyzerSaveSchema,
  productStatusSchema
} from "./schemas";

export type ProductStatus = z.infer<typeof productStatusSchema>;
export type ProductAnalyzerInput = z.infer<typeof productAnalyzerInputSchema>;
export type ProductAnalyzerSaveInput = z.infer<typeof productAnalyzerSaveSchema>;
export type CompetitorPriceInput = z.infer<typeof competitorPriceInputSchema>;
export type AIAnalysisResult = z.infer<typeof aiAnalysisResultSchema>;

export type CompetitorPrice = CompetitorPriceInput & {
  id: string;
  productId: string;
  userId: string;
  createdAt: string;
};

export type SavedProduct = ProductAnalyzerSaveInput & {
  id: string;
  userId: string;
  createdAt: string;
  updatedAt: string;
  competitorPrices: CompetitorPrice[];
};

export type ProfitabilityRating = "Excellent" | "Good" | "Weak" | "Avoid";
