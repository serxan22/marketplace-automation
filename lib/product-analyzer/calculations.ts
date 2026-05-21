import type {
  CompetitorPriceInput,
  ProductAnalyzerInput,
  ProfitabilityRating
} from "./types";

type FeeInput = {
  sellingPrice: number;
  ebayFeePercent: number;
  paymentFeePercent: number;
  promotedListingPercent: number;
};

type CostInput = {
  purchaseCost: number;
  shippingToMe: number;
  shippingToBuyer: number;
  otherCosts: number;
};

export function roundMoney(value: number) {
  if (!Number.isFinite(value)) {
    return 0;
  }

  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function roundPercent(value: number) {
  if (!Number.isFinite(value)) {
    return 0;
  }

  return Math.round((value + Number.EPSILON) * 10) / 10;
}

export function calculateTotalCost(input: CostInput) {
  return roundMoney(
    input.purchaseCost + input.shippingToMe + input.shippingToBuyer + input.otherCosts
  );
}

export function calculateFees(input: FeeInput) {
  const marketplaceFees = input.sellingPrice * toRate(input.ebayFeePercent);
  const paymentProcessingFee = input.sellingPrice * toRate(input.paymentFeePercent);
  const adFee = input.sellingPrice * toRate(input.promotedListingPercent);
  const totalFees = marketplaceFees + paymentProcessingFee + adFee;

  return {
    marketplaceFees: roundMoney(marketplaceFees),
    paymentProcessingFee: roundMoney(paymentProcessingFee),
    adFee: roundMoney(adFee),
    totalFees: roundMoney(totalFees)
  };
}

export function calculateNetProfit(sellingPrice: number, totalCost: number, totalFees: number) {
  return roundMoney(sellingPrice - totalCost - totalFees);
}

export function calculateProfitMargin(netProfit: number, sellingPrice: number) {
  if (sellingPrice <= 0) {
    return 0;
  }

  return roundPercent((netProfit / sellingPrice) * 100);
}

export function calculateROI(netProfit: number, totalCost: number) {
  if (totalCost <= 0) {
    return 0;
  }

  return roundPercent((netProfit / totalCost) * 100);
}

export function calculateBreakEvenPrice(
  totalCost: number,
  ebayFeePercent: number,
  paymentFeePercent: number,
  promotedListingPercent: number
) {
  const totalFeeRate =
    toRate(ebayFeePercent) + toRate(paymentFeePercent) + toRate(promotedListingPercent);

  if (totalFeeRate >= 1) {
    return 0;
  }

  return roundMoney(totalCost / (1 - totalFeeRate));
}

export function suggestPriceFromCompetitors({
  competitors,
  totalCost,
  ebayFeePercent,
  paymentFeePercent,
  promotedListingPercent
}: {
  competitors: CompetitorPriceInput[];
  totalCost: number;
  ebayFeePercent: number;
  paymentFeePercent: number;
  promotedListingPercent: number;
}) {
  const breakEvenPrice = calculateBreakEvenPrice(
    totalCost,
    ebayFeePercent,
    paymentFeePercent,
    promotedListingPercent
  );
  const landedPrices = competitors
    .map((competitor) => competitor.price + competitor.shippingPrice)
    .filter((price) => Number.isFinite(price) && price > 0);

  if (landedPrices.length === 0) {
    const minimumPrice = Math.max(breakEvenPrice * 1.08, breakEvenPrice + 1);
    const competitivePrice = Math.max(breakEvenPrice * 1.25, totalCost * 1.35);
    const premiumPrice = Math.max(competitivePrice * 1.18, competitivePrice + 5);

    return {
      lowestPrice: 0,
      averagePrice: 0,
      highestPrice: 0,
      minimumPrice: roundMoney(minimumPrice),
      competitivePrice: roundMoney(competitivePrice),
      premiumPrice: roundMoney(premiumPrice),
      recommendedPrice: roundMoney(competitivePrice)
    };
  }

  const lowestPrice = Math.min(...landedPrices);
  const highestPrice = Math.max(...landedPrices);
  const averagePrice =
    landedPrices.reduce((total, price) => total + price, 0) / landedPrices.length;
  const minimumPrice = Math.max(breakEvenPrice * 1.08, lowestPrice * 0.92);
  const competitivePrice = Math.max(breakEvenPrice * 1.18, averagePrice * 0.98);
  const premiumPrice = Math.max(competitivePrice * 1.12, highestPrice * 1.04);

  return {
    lowestPrice: roundMoney(lowestPrice),
    averagePrice: roundMoney(averagePrice),
    highestPrice: roundMoney(highestPrice),
    minimumPrice: roundMoney(minimumPrice),
    competitivePrice: roundMoney(competitivePrice),
    premiumPrice: roundMoney(premiumPrice),
    recommendedPrice: roundMoney(competitivePrice)
  };
}

export function getProfitabilityRating({
  roi,
  profitMargin
}: {
  roi: number;
  profitMargin: number;
}): ProfitabilityRating {
  if (roi > 50 && profitMargin > 25) {
    return "Excellent";
  }

  if (roi > 25 && profitMargin > 15) {
    return "Good";
  }

  if (roi > 10) {
    return "Weak";
  }

  return "Avoid";
}

export function calculateAnalyzerMetrics(
  product: ProductAnalyzerInput,
  competitors: CompetitorPriceInput[] = []
) {
  const totalCost = calculateTotalCost(product);
  const fees = calculateFees({
    sellingPrice: product.ebayPrice,
    ebayFeePercent: product.ebayFeePercent,
    paymentFeePercent: product.paymentFeePercent,
    promotedListingPercent: product.promotedListingPercent
  });
  const netProfit = calculateNetProfit(product.ebayPrice, totalCost, fees.totalFees);
  const profitMargin = calculateProfitMargin(netProfit, product.ebayPrice);
  const roi = calculateROI(netProfit, totalCost);
  const breakEvenPrice = calculateBreakEvenPrice(
    totalCost,
    product.ebayFeePercent,
    product.paymentFeePercent,
    product.promotedListingPercent
  );
  const priceSuggestions = suggestPriceFromCompetitors({
    competitors,
    totalCost,
    ebayFeePercent: product.ebayFeePercent,
    paymentFeePercent: product.paymentFeePercent,
    promotedListingPercent: product.promotedListingPercent
  });

  return {
    totalCost,
    totalFees: fees.totalFees,
    marketplaceFees: fees.marketplaceFees,
    paymentProcessingFee: fees.paymentProcessingFee,
    adFee: fees.adFee,
    netProfit,
    profitMargin,
    roi,
    breakEvenPrice,
    priceSuggestions,
    rating: getProfitabilityRating({ roi, profitMargin })
  };
}

function toRate(percent: number) {
  return percent / 100;
}
