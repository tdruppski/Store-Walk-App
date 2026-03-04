"use client";

import { useState } from "react";

interface Product {
  name: string;
  brand: string;
  price: string;
  size: string;
  category: string;
  shelfPosition: string;
  quantity: number | null;
  notes: string;
}

interface ShelfAnalysis {
  products: Product[];
  shelfDescription: string;
  totalProductCount: number;
  storeSection: string;
  rawText: string;
}

interface AIResultsCardProps {
  aiData: ShelfAnalysis;
  imageId: string;
  onUpdate?: (imageId: string, updatedData: ShelfAnalysis) => Promise<boolean>;
}

export default function AIResultsCard({
  aiData,
  imageId,
  onUpdate,
}: AIResultsCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [showRawText, setShowRawText] = useState(false);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editedProduct, setEditedProduct] = useState<Product | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [isEdited, setIsEdited] = useState(false);

  const products = aiData.products || [];
  const productsWithPrice = products.filter((p) => p.price);

  const handleEditProduct = (index: number) => {
    setEditingIndex(index);
    setEditedProduct({ ...products[index] });
    setSaveError(false);
  };

  const handleSaveProduct = async () => {
    if (!onUpdate || editingIndex === null || !editedProduct) return;
    setSaving(true);
    setSaveError(false);

    const updatedProducts = [...products];
    updatedProducts[editingIndex] = editedProduct;
    const updatedData = { ...aiData, products: updatedProducts };

    const success = await onUpdate(imageId, updatedData);

    setSaving(false);
    if (success) {
      setEditingIndex(null);
      setEditedProduct(null);
      setIsEdited(true);
    } else {
      setSaveError(true);
    }
  };

  const handleCancelEdit = () => {
    setEditingIndex(null);
    setEditedProduct(null);
    setSaveError(false);
  };

  return (
    <div className="bg-gray-50 rounded-lg p-3 mt-2 space-y-3">
      {/* Summary header */}
      <div className="flex items-center justify-between">
        <div>
          <span className="text-xs font-semibold text-purple-700">
            {products.length} product{products.length !== 1 ? "s" : ""} found
          </span>
          {aiData.storeSection && (
            <span className="text-[10px] text-gray-400 ml-2">
              {aiData.storeSection}
            </span>
          )}
        </div>
        {isEdited && (
          <span className="text-[10px] text-amber-600 font-medium">
            Manually edited
          </span>
        )}
      </div>

      {/* Price summary */}
      {productsWithPrice.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {productsWithPrice.map((p, i) => (
            <span
              key={i}
              className="bg-green-100 text-green-800 text-[10px] px-2 py-0.5 rounded-full font-medium"
            >
              {p.price}
            </span>
          ))}
        </div>
      )}

      {/* Product list - collapsed by default */}
      <div>
        <button
          onClick={() => setExpanded(!expanded)}
          className="text-[10px] font-semibold text-gray-500 uppercase tracking-wide flex items-center gap-1"
        >
          Product Details {expanded ? "▼" : "▶"}
        </button>

        {expanded && (
          <div className="mt-2 space-y-2">
            {products.map((product, index) => (
              <div
                key={index}
                className="bg-white rounded-lg border border-gray-100 p-2.5"
              >
                {editingIndex === index && editedProduct ? (
                  // Edit mode
                  <div className="space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[10px] text-gray-400">Name</label>
                        <input
                          value={editedProduct.name}
                          onChange={(e) =>
                            setEditedProduct({ ...editedProduct, name: e.target.value })
                          }
                          disabled={saving}
                          className="w-full text-xs border border-gray-300 rounded px-2 py-1 disabled:opacity-50"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-gray-400">Brand</label>
                        <input
                          value={editedProduct.brand}
                          onChange={(e) =>
                            setEditedProduct({ ...editedProduct, brand: e.target.value })
                          }
                          disabled={saving}
                          className="w-full text-xs border border-gray-300 rounded px-2 py-1 disabled:opacity-50"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-gray-400">Price</label>
                        <input
                          value={editedProduct.price}
                          onChange={(e) =>
                            setEditedProduct({ ...editedProduct, price: e.target.value })
                          }
                          disabled={saving}
                          className="w-full text-xs border border-gray-300 rounded px-2 py-1 disabled:opacity-50"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-gray-400">Size</label>
                        <input
                          value={editedProduct.size}
                          onChange={(e) =>
                            setEditedProduct({ ...editedProduct, size: e.target.value })
                          }
                          disabled={saving}
                          className="w-full text-xs border border-gray-300 rounded px-2 py-1 disabled:opacity-50"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-gray-400">Category</label>
                        <input
                          value={editedProduct.category}
                          onChange={(e) =>
                            setEditedProduct({ ...editedProduct, category: e.target.value })
                          }
                          disabled={saving}
                          className="w-full text-xs border border-gray-300 rounded px-2 py-1 disabled:opacity-50"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-gray-400">Position</label>
                        <input
                          value={editedProduct.shelfPosition}
                          onChange={(e) =>
                            setEditedProduct({
                              ...editedProduct,
                              shelfPosition: e.target.value,
                            })
                          }
                          disabled={saving}
                          className="w-full text-xs border border-gray-300 rounded px-2 py-1 disabled:opacity-50"
                        />
                      </div>
                    </div>
                    {saveError && (
                      <p className="text-xs text-red-600">
                        Failed to save. Please try again.
                      </p>
                    )}
                    <div className="flex gap-2">
                      <button
                        onClick={handleSaveProduct}
                        disabled={saving}
                        className="text-xs bg-blue-600 text-white px-3 py-1 rounded disabled:opacity-50"
                      >
                        {saving ? "Saving..." : "Save"}
                      </button>
                      <button
                        onClick={handleCancelEdit}
                        disabled={saving}
                        className="text-xs text-gray-500 px-3 py-1 disabled:opacity-50"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  // Display mode
                  <div>
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-gray-900 truncate">
                          {product.name || "Unknown product"}
                        </p>
                        {product.brand && (
                          <p className="text-[10px] text-gray-500">
                            {product.brand}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-2 ml-2 shrink-0">
                        {product.price && (
                          <span className="text-xs font-semibold text-green-700">
                            {product.price}
                          </span>
                        )}
                        {onUpdate && (
                          <button
                            onClick={() => handleEditProduct(index)}
                            className="text-[10px] text-blue-600"
                          >
                            Edit
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-x-3 gap-y-0.5 mt-1">
                      {product.size && (
                        <span className="text-[10px] text-gray-400">
                          {product.size}
                        </span>
                      )}
                      {product.category && (
                        <span className="text-[10px] text-gray-400">
                          {product.category}
                        </span>
                      )}
                      {product.shelfPosition && (
                        <span className="text-[10px] text-gray-400">
                          {product.shelfPosition}
                        </span>
                      )}
                    </div>
                    {product.notes && (
                      <p className="text-[10px] text-gray-400 mt-0.5">
                        {product.notes}
                      </p>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Shelf description */}
      {aiData.shelfDescription && (
        <p className="text-[10px] text-gray-400 italic">
          {aiData.shelfDescription}
        </p>
      )}

      {/* Raw text - expandable */}
      {aiData.rawText && (
        <div>
          <button
            onClick={() => setShowRawText(!showRawText)}
            className="text-[10px] font-semibold text-gray-500 uppercase tracking-wide flex items-center gap-1"
          >
            Raw Text {showRawText ? "▼" : "▶"}
          </button>
          {showRawText && (
            <pre className="mt-1 text-xs text-gray-600 whitespace-pre-wrap bg-white rounded p-2 border border-gray-100 max-h-40 overflow-y-auto">
              {aiData.rawText}
            </pre>
          )}
        </div>
      )}

      {/* Empty state */}
      {products.length === 0 && !aiData.rawText && (
        <p className="text-xs text-gray-400">
          No products detected in this image.
        </p>
      )}
    </div>
  );
}
