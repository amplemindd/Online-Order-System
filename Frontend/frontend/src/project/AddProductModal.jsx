
import React, { useEffect, useRef, useState } from "react";

const API_BASE =
  process.env.REACT_APP_API_URL || "https://online-order-system-1.onrender.com";

const getImageUrl = (imagePath) => {
  if (!imagePath) return "";
  if (imagePath.startsWith("http") || imagePath.startsWith("blob:")) {
    return imagePath;
  }
  return `${API_BASE}/${imagePath.replace(/^\/+/, "")}`;
};

function AddProductModal({
  onClose,
  onProductAdded,
  productToEdit = null,
}) {
  const isEditing = Boolean(productToEdit);

  const [form, setForm] = useState({
    name: productToEdit?.name || "",
    category: productToEdit?.category || "",
    price: productToEdit?.price ?? "",
    mrp: productToEdit?.mrp ?? "",
    stock: productToEdit?.stock ?? "",
    pricingType: productToEdit?.pricing_type || "Per Kg",
    goodFor: productToEdit?.good_for || "",
    topNutrients: productToEdit?.top_nutrients || "",
    netQuantity: productToEdit?.net_quantity || "",
    description: productToEdit?.description || "",
    shelfLife: productToEdit?.shelf_life || "",
  });

  const [images, setImages] = useState({
    image: null,
    image2: null,
    image3: null,
  });

  const [previews, setPreviews] = useState({
    image: getImageUrl(productToEdit?.image_path),
    image2: getImageUrl(productToEdit?.image_2),
    image3: getImageUrl(productToEdit?.image_3),
  });

  const previewUrlsRef = useRef([]);
  const [saving, setSaving] = useState(false);
  const [categories, setCategories] = useState([]);
  const [categoryLoading, setCategoryLoading] = useState(false);

  const discount =
    Number(form.mrp) >= Number(form.price) &&
    Number(form.mrp) > 0 &&
    Number(form.price) > 0
      ? Number(form.mrp) - Number(form.price)
      : 0;

  // Fetch categories
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        setCategoryLoading(true);

        const response = await fetch(`${API_BASE}/api/categories`);
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Failed to load categories.");
        }

        const fetchedCategories = data.categories || [];
        setCategories(fetchedCategories);

        setForm((current) => ({
          ...current,
          category: fetchedCategories.some(
            (cat) => cat.name === current.category
          )
            ? current.category
            : fetchedCategories.length > 0
            ? fetchedCategories[0].name
            : "",
        }));
      } catch (error) {
        console.error("Categories error:", error);
        window.alert(error.message || "Unable to load categories.");
      } finally {
        setCategoryLoading(false);
      }
    };

    fetchCategories();
  }, []);

  // Revoke temporary image preview URLs on unmount
  useEffect(() => {
    return () => {
      previewUrlsRef.current.forEach((url) => {
        URL.revokeObjectURL(url);
      });
    };
  }, []);

  // Close modal with Escape key
  useEffect(() => {
    const handleEscape = (event) => {
      if (event.key === "Escape" && !saving) {
        onClose?.();
      }
    };

    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [onClose, saving]);

  // Handle form inputs
  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  };

  // Handle three image uploads
  const handleImage = (event, field) => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      window.alert("Please select a valid image.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      window.alert("Image size must be less than 5 MB.");
      event.target.value = "";
      return;
    }

    const newPreview = URL.createObjectURL(file);
    previewUrlsRef.current.push(newPreview);

    setImages((current) => ({
      ...current,
      [field]: file,
    }));

    setPreviews((current) => ({
      ...current,
      [field]: newPreview,
    }));
  };

  // Save or update product
  const handleSave = async (event) => {
    event.preventDefault();

    if (!form.name.trim()) {
      window.alert("Please enter a product name.");
      return;
    }

    if (!form.category) {
      window.alert("Please select a category.");
      return;
    }

    const currentPrice = Number(form.price);
    const mrpPrice = Number(form.mrp);
    const stockValue = Number(form.stock || 0);

    if (!Number.isFinite(currentPrice) || currentPrice <= 0) {
      window.alert("Enter a valid current price.");
      return;
    }

    if (!Number.isFinite(mrpPrice) || mrpPrice <= 0) {
      window.alert("Enter a valid MRP.");
      return;
    }

    if (mrpPrice < currentPrice) {
      window.alert("MRP cannot be less than current price.");
      return;
    }

    if (!Number.isInteger(stockValue) || stockValue < 0) {
      window.alert("Stock must be a non-negative whole number.");
      return;
    }

    if (!isEditing && !images.image) {
      window.alert("Please upload a cover image.");
      return;
    }

    const token = localStorage.getItem("token");

    if (!token) {
      window.alert("Please log in again to save the product.");
      return;
    }

    setSaving(true);

    try {
      const formData = new FormData();

      formData.append("name", form.name.trim());
      formData.append("category", form.category);
      formData.append("price", String(currentPrice));
      formData.append("mrp", String(mrpPrice));
      formData.append("stock", String(stockValue));
      formData.append("pricingType", form.pricingType);
      formData.append("goodFor", form.goodFor.trim());
      formData.append("topNutrients", form.topNutrients.trim());
      formData.append("netQuantity", form.netQuantity.trim());
      formData.append("description", form.description.trim());
      formData.append("shelfLife", form.shelfLife.trim());

      // Append only newly selected images.
      // Existing images remain unchanged if no new file is selected.
      if (images.image) {
        formData.append("image", images.image);
      }

      if (images.image2) {
        formData.append("image2", images.image2);
      }

      if (images.image3) {
        formData.append("image3", images.image3);
      }

      const url = isEditing
        ? `${API_BASE}/api/products/${productToEdit.id}`
        : `${API_BASE}/api/products`;

      const response = await fetch(url, {
        method: isEditing ? "PUT" : "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || data.error || "Product could not be saved."
        );
      }

      await onProductAdded?.();

      window.alert(
        isEditing
          ? "Product updated successfully!"
          : "Product added successfully!"
      );

      onClose?.();
    } catch (error) {
      console.error("Product save error:", error);
      window.alert(error.message || "Something went wrong.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="modal-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) {
          onClose?.();
        }
      }}
    >
      <aside
        className="modal-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-product-title"
      >
        <div className="modal-head">
          <div>
            <h2 id="add-product-title">
              {isEditing ? "Edit Product" : "Add New Product"}
            </h2>
            <p>
              {isEditing
                ? "Update your product details and images"
                : "Add a new product to your store"}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSave}>
          {/* Product Images */}
          <div className="form-grid">
            {[
              { key: "image", label: "Cover Image *" },
              { key: "image2", label: "Additional Image 1" },
              { key: "image3", label: "Additional Image 2" },
            ].map((item) => (
              <div className="form-field" key={item.key}>
                <label className="label">{item.label}</label>

                <label className="upload-box">
                  {previews[item.key] ? (
                    <img
                      src={previews[item.key]}
                      alt={item.label}
                    />
                  ) : (
                    <>
                      <span>📷</span>
                      <strong>Click to upload</strong>
                      <small>PNG, JPG or WEBP · Maximum 5 MB</small>
                    </>
                  )}

                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={(event) =>
                      handleImage(event, item.key)
                    }
                  />
                </label>
              </div>
            ))}
          </div>

          <div className="form-grid">
            {/* Product Name */}
            <div className="form-field full-width">
              <label className="label" htmlFor="product-name">
                Product Name *
              </label>

              <input
                id="product-name"
                className="input"
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="Enter product name"
                required
              />
            </div>

            {/* Category */}
            <div className="form-field">
              <label className="label" htmlFor="product-category">
                Category *
              </label>

              <select
                id="product-category"
                className="input"
                name="category"
                value={form.category}
                onChange={handleChange}
                required
                disabled={categoryLoading || categories.length === 0}
              >
                <option value="">
                  {categoryLoading
                    ? "Loading categories..."
                    : "Select Category"}
                </option>

                {categories.map((category) => (
                  <option key={category.id} value={category.name}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Pricing Type */}
            <div className="form-field">
              <label className="label" htmlFor="product-pricing-type">
                Pricing Type
              </label>

              <select
                id="product-pricing-type"
                className="input"
                name="pricingType"
                value={form.pricingType}
                onChange={handleChange}
              >
                <option>Per Kg</option>
                <option>Per Piece</option>
                <option>Per Litre</option>
                <option>Per Pack</option>
              </select>
            </div>

            {/* MRP */}
            <div className="form-field">
              <label className="label" htmlFor="product-mrp">
                MRP (₹) *
              </label>

              <input
                id="product-mrp"
                className="input"
                type="number"
                min="0.01"
                step="0.01"
                name="mrp"
                value={form.mrp}
                onChange={handleChange}
                placeholder="Enter MRP"
                required
              />
            </div>

            {/* Current Price */}
            <div className="form-field">
              <label className="label" htmlFor="product-price">
                Current Price (₹) *
              </label>

              <input
                id="product-price"
                className="input"
                type="number"
                min="0.01"
                step="0.01"
                name="price"
                value={form.price}
                onChange={handleChange}
                placeholder="Enter current price"
                required
              />
            </div>

            {/* Automatic Discount */}
            <div className="form-field full-width">
              <label className="label">Discount</label>

              <strong>
                {discount > 0
                  ? `₹${discount.toFixed(2)} OFF`
                  : "No discount"}
              </strong>
            </div>

            {/* Stock */}
            <div className="form-field">
              <label className="label" htmlFor="product-stock">
                Stock Quantity
              </label>

              <input
                id="product-stock"
                className="input"
                type="number"
                min="0"
                step="1"
                name="stock"
                value={form.stock}
                onChange={handleChange}
                placeholder="Enter stock"
              />
            </div>

            {/* Good For */}
            <div className="form-field">
              <label className="label" htmlFor="product-good-for">
                Good For
              </label>

              <input
                id="product-good-for"
                className="input"
                name="goodFor"
                value={form.goodFor}
                onChange={handleChange}
                placeholder="e.g. Immunity, Digestion"
              />
            </div>

            {/* Top Nutrients */}
            <div className="form-field">
              <label className="label" htmlFor="product-nutrients">
                Top Nutrients
              </label>

              <input
                id="product-nutrients"
                className="input"
                name="topNutrients"
                value={form.topNutrients}
                onChange={handleChange}
                placeholder="e.g. Vitamin C, Fiber"
              />
            </div>

            {/* Net Quantity */}
            <div className="form-field">
              <label className="label" htmlFor="product-quantity">
                Net Quantity
              </label>

              <input
                id="product-quantity"
                className="input"
                name="netQuantity"
                value={form.netQuantity}
                onChange={handleChange}
                placeholder="e.g. 1 kg, 500 ml"
              />
            </div>

            {/* Shelf Life */}
            <div className="form-field">
              <label className="label" htmlFor="product-shelf-life">
                Shelf Life
              </label>

              <input
                id="product-shelf-life"
                className="input"
                name="shelfLife"
                value={form.shelfLife}
                onChange={handleChange}
                placeholder="e.g. 5-7 Days"
              />
            </div>

            {/* Description */}
            <div className="form-field full-width">
              <label className="label" htmlFor="product-description">
                Description
              </label>

              <textarea
                id="product-description"
                className="input"
                name="description"
                value={form.description}
                onChange={handleChange}
                placeholder="Enter product description"
                rows="4"
              />
            </div>
          </div>

          {/* Actions */}
          <div className="modal-actions">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving || categoryLoading || categories.length === 0}
            >
              {saving
                ? "Saving..."
                : isEditing
                ? "Update Product"
                : "Save Product"}
            </button>
          </div>
        </form>
      </aside>
    </div>
  );
}

export default AddProductModal;
