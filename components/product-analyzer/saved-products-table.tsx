"use client";

import { useMemo, useState } from "react";
import { Pencil, Search, Trash2 } from "lucide-react";
import type { ProductStatus, SavedProduct } from "@/lib/product-analyzer/types";

const statuses: ProductStatus[] = ["researching", "listed", "sold", "rejected"];

export function SavedProductsTable({
  products,
  loading,
  onEdit,
  onDelete,
  onStatusChange
}: {
  products: SavedProduct[];
  loading: boolean;
  onEdit: (product: SavedProduct) => void;
  onDelete: (id: string) => void;
  onStatusChange: (id: string, status: ProductStatus) => void;
}) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<ProductStatus | "all">("all");
  const [sortBy, setSortBy] = useState("created-desc");

  const filteredProducts = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    return products
      .filter((product) => {
        const matchesStatus = status === "all" || product.status === status;
        const matchesQuery =
          !normalizedQuery ||
          [product.title, product.sourceName, product.category, product.aiRecommendation ?? ""]
            .join(" ")
            .toLowerCase()
            .includes(normalizedQuery);

        return matchesStatus && matchesQuery;
      })
      .sort((a, b) => {
        if (sortBy === "margin-desc") {
          return b.profitMargin - a.profitMargin;
        }

        if (sortBy === "profit-desc") {
          return b.netProfit - a.netProfit;
        }

        if (sortBy === "roi-desc") {
          return b.roi - a.roi;
        }

        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
  }, [products, query, sortBy, status]);

  return (
    <div className="saved-products">
      <div className="toolbar">
        <label className="search-field">
          <Search size={18} />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search products"
          />
        </label>
        <select value={status} onChange={(event) => setStatus(event.target.value as ProductStatus | "all")}>
          <option value="all">All statuses</option>
          {statuses.map((currentStatus) => (
            <option key={currentStatus} value={currentStatus}>
              {formatStatus(currentStatus)}
            </option>
          ))}
        </select>
        <select value={sortBy} onChange={(event) => setSortBy(event.target.value)}>
          <option value="created-desc">Newest first</option>
          <option value="margin-desc">Profit margin</option>
          <option value="profit-desc">Net profit</option>
          <option value="roi-desc">ROI</option>
        </select>
      </div>

      <div className="table-wrap">
        <table className="data-table saved-table">
          <thead>
            <tr>
              <th>Product</th>
              <th>Status</th>
              <th>Profit</th>
              <th>Margin</th>
              <th>ROI</th>
              <th>Recommended</th>
              <th aria-label="Actions" />
            </tr>
          </thead>
          <tbody>
            {filteredProducts.length === 0 ? (
              <tr>
                <td colSpan={7} className="empty-cell">
                  {loading ? "Loading saved products..." : "No saved products found."}
                </td>
              </tr>
            ) : (
              filteredProducts.map((product) => (
                <tr key={product.id}>
                  <td>
                    <div className="product-cell">
                      <strong>{product.title || "Untitled product"}</strong>
                      <span>{product.sourceName || product.category || "No source"}</span>
                    </div>
                  </td>
                  <td>
                    <select
                      className={`status-select status-${product.status}`}
                      value={product.status}
                      onChange={(event) =>
                        onStatusChange(product.id, event.target.value as ProductStatus)
                      }
                    >
                      {statuses.map((currentStatus) => (
                        <option key={currentStatus} value={currentStatus}>
                          {formatStatus(currentStatus)}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className={product.netProfit >= 0 ? "positive" : "negative"}>
                    {formatMoney(product.netProfit)}
                  </td>
                  <td>{product.profitMargin.toFixed(1)}%</td>
                  <td>{product.roi.toFixed(1)}%</td>
                  <td>{formatMoney(product.recommendedPrice)}</td>
                  <td>
                    <div className="row-actions">
                      <button
                        type="button"
                        className="icon-button"
                        onClick={() => onEdit(product)}
                        aria-label="Edit saved product"
                        title="Edit product"
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        type="button"
                        className="icon-button danger"
                        onClick={() => onDelete(product.id)}
                        aria-label="Delete saved product"
                        title="Delete product"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function formatStatus(status: ProductStatus) {
  return status
    .split("_")
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join(" ");
}

function formatMoney(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD"
  }).format(Number.isFinite(value) ? value : 0);
}
