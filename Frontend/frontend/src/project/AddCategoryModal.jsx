import React, { useEffect, useState } from "react";

const API_BASE = process.env.REACT_APP_API_URL || "https://online-order-system-1.onrender.com";

const getCategoryImageUrl = (imagePath) => {
  if (!imagePath) return "";
  if (imagePath.startsWith("http")) return imagePath;
  return `${API_BASE}/${imagePath.replace(/^\/+/, "")}`;
};

function AddCategoryModal({ onClose, onCategoryAdded, categoryToEdit = null }) {
  const [form, setForm] = useState({
    name: categoryToEdit?.name || "",
    description: categoryToEdit?.description || "",
  });
  const [image, setImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(
    getCategoryImageUrl(categoryToEdit?.image_path)
  );
  const [saving, setSaving] = useState(false);
  const isEditing = Boolean(categoryToEdit);

  useEffect(() => {
    const handleEscape = (event) => {
      if (event.key === "Escape" && !saving) onClose?.();
    };
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [onClose, saving]);

  useEffect(() => {
    return () => {
      if (imagePreview.startsWith("blob:")) URL.revokeObjectURL(imagePreview);
    };
  }, [imagePreview]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleImageChange = (event) => {
    const selected = event.target.files?.[0];
    if (!selected) return;

    if (!selected.type.startsWith("image/")) {
      window.alert("Please select a valid image file.");
      event.target.value = "";
      return;
    }

    if (selected.size > 5 * 1024 * 1024) {
      window.alert("Image size must be 5 MB or less.");
      event.target.value = "";
      return;
    }

    setImage(selected);
    setImagePreview(URL.createObjectURL(selected));
  };

  const handleSave = async (event) => {
    event.preventDefault();

    if (!form.name.trim()) {
      window.alert("Please enter a category name.");
      return;
    }

    const token = localStorage.getItem("token");
    if (!token) {
      window.alert("Please log in again.");
      return;
    }

    setSaving(true);
    try {
      const url = isEditing
        ? `${API_BASE}/api/categories/${categoryToEdit.id}`
        : `${API_BASE}/api/categories`;

      const formData = new FormData();
      formData.append("name", form.name.trim());
      formData.append("description", form.description.trim());
      if (image) formData.append("image", image);

      const response = await fetch(url, {
        method: isEditing ? "PUT" : "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.success) {
        throw new Error(data.message || data.error || "Category could not be saved.");
      }

      await onCategoryAdded?.();
      window.alert(
        isEditing ? "Category updated successfully!" : "Category added successfully!"
      );
      onClose?.();
    } catch (error) {
      window.alert(error.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="modal-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) onClose?.();
      }}
    >
      <aside
        className="modal-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="category-modal-title"
      >
        <div className="modal-head">
          <div>
            <h2 id="category-modal-title">
              {isEditing ? "Edit Category" : "Add New Category"}
            </h2>
            <p>
              {isEditing
                ? "Update your category details and image"
                : "Add a new category with its image"}
            </p>
          </div>
          <button type="button" onClick={onClose} disabled={saving} aria-label="Close">
            ✕
          </button>
        </div>

        <form onSubmit={handleSave}>
          <div className="form-grid">
            <div className="form-field full-width">
              <label className="label" htmlFor="category-name">Category Name *</label>
              <input
                id="category-name"
                className="input"
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="Enter category name"
                maxLength="100"
                required
              />
            </div>

            <div className="form-field full-width">
              <label className="label" htmlFor="category-description">Description</label>
              <textarea
                id="category-description"
                className="input"
                name="description"
                value={form.description}
                onChange={handleChange}
                placeholder="Enter category description"
                rows="4"
              />
            </div>

            <div className="form-field full-width">
              <label className="label" htmlFor="category-image">Category Image / Logo</label>
              <input
                id="category-image"
                className="input"
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={handleImageChange}
              />
              <small>Upload JPG, PNG, WebP or GIF. Maximum size: 5 MB.</small>
              {imagePreview && (
                <div style={{ marginTop: 12 }}>
                  <img
                    src={imagePreview}
                    alt="Category preview"
                    style={{
                      width: 120,
                      height: 120,
                      objectFit: "cover",
                      borderRadius: 12,
                      border: "1px solid #e5e7eb",
                    }}
                  />
                </div>
              )}
            </div>
          </div>

          <div className="modal-actions">
            <button type="button" onClick={onClose} disabled={saving}>Cancel</button>
            <button type="submit" disabled={saving}>
              {saving ? "Saving..." : isEditing ? "Update Category" : "Save Category"}
            </button>
          </div>
        </form>
      </aside>
    </div>
  );
}

export default AddCategoryModal;
