import { z } from "zod";

const nullableText = z
  .string()
  .trim()
  .max(5000)
  .optional()
  .default("");

const optionalUrl = z
  .string()
  .trim()
  .optional()
  .default("")
  .refine((value) => value === "" || URL.canParse(value), {
    message: "Enter a valid URL or leave this blank."
  });

const moneyField = z.coerce.number().finite().min(0, "Value cannot be negative.");
const percentField = moneyField.max(100, "Percentage cannot exceed 100.");

export const productStatusSchema = z.enum(["researching", "listed", "sold", "rejected"]);
export const demandLevelSchema = z.enum(["low", "medium", "high"]);
export const aiRecommendationSchema = z.enum(["strong_buy", "consider", "avoid"]);

export const productAnalyzerInputSchema = z.object({
  productUrl: optionalUrl,
  title: z.string().trim().max(240).optional().default(""),
  sourceName: z.string().trim().max(160).optional().default(""),
  purchaseCost: moneyField.default(0),
  shippingToMe: moneyField.default(0),
  shippingToBuyer: moneyField.default(0),
  ebayPrice: moneyField.default(0),
  category: z.string().trim().max(160).optional().default(""),
  ebayFeePercent: percentField.default(13.25),
  paymentFeePercent: percentField.default(3),
  promotedListingPercent: percentField.default(2),
  otherCosts: moneyField.default(0),
  quantity: z.coerce.number().int().min(1, "Quantity must be at least 1.").default(1),
  notes: nullableText
});

export const competitorPriceInputSchema = z.object({
  marketplace: z.string().trim().min(1, "Marketplace is required.").max(120),
  competitorUrl: optionalUrl,
  price: moneyField,
  shippingPrice: moneyField.default(0),
  condition: z.string().trim().max(120).optional().default(""),
  notes: nullableText
});

export const aiAnalysisResultSchema = z.object({
  recommendation: aiRecommendationSchema,
  recommendedPrice: moneyField,
  minimumPrice: moneyField,
  premiumPrice: moneyField,
  demandLevel: demandLevelSchema,
  competitionLevel: demandLevelSchema,
  riskLevel: demandLevelSchema,
  profitSummary: z.string().trim().min(1).max(1600),
  suggestedTitle: z.string().trim().max(240),
  suggestedDescription: z.string().trim().max(5000),
  keywords: z.array(z.string().trim().min(1).max(80)).default([]),
  advantages: z.array(z.string().trim().min(1).max(240)).default([]),
  risks: z.array(z.string().trim().min(1).max(240)).default([]),
  finalAdvice: z.string().trim().max(1600)
});

export const productAnalyzerSaveSchema = productAnalyzerInputSchema.extend({
  totalCost: moneyField,
  totalFees: moneyField,
  netProfit: z.coerce.number().finite(),
  profitMargin: z.coerce.number().finite(),
  roi: z.coerce.number().finite(),
  recommendedPrice: moneyField,
  breakEvenPrice: moneyField,
  minimumPrice: moneyField.default(0),
  competitivePrice: moneyField.default(0),
  premiumPrice: moneyField.default(0),
  demandLevel: demandLevelSchema.nullish(),
  competitionLevel: demandLevelSchema.nullish(),
  riskLevel: demandLevelSchema.nullish(),
  aiRecommendation: aiRecommendationSchema.nullish(),
  aiSummary: z.string().trim().max(1600).optional().default(""),
  suggestedTitle: z.string().trim().max(240).optional().default(""),
  suggestedDescription: z.string().trim().max(5000).optional().default(""),
  keywords: z.array(z.string().trim().min(1).max(80)).default([]),
  advantages: z.array(z.string().trim().min(1).max(240)).default([]),
  risks: z.array(z.string().trim().min(1).max(240)).default([]),
  status: productStatusSchema.default("researching")
});
