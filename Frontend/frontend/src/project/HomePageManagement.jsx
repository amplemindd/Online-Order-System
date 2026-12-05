
import React, { useCallback, useEffect, useMemo, useState } from "react";
import "../projectCss/HomePageManagement.css";

const API_BASE =
  process.env.REACT_APP_API_URL ||
  "https://online-order-system-1.onrender.com";

const TYPES = [
  { id: "banner", label: "Banners" },
  { id: "offer", label: "Offers & Deals" },
  { id: "advertisement", label: "Advertisements" },
];

// const GUIDES = {
//   banner: ["Homepage Banner", "1800 ├ù 600 px", "3:1"],
//   offer: ["Promotional Offer", "900 ├ù 500 px", "1.8:1"],
//   advertisement: ["Full-width Advertisement", "1800 ├ù 600 px", "3:1"],
// };

const EMPTY = {
  content_type: "banner",
  target_url: "",
  ends_at: "",
  sort_order: 1,
  is_active: true,
  image: null,
  image_path: "",
};

const token = () => localStorage.getItem("token");

const imageUrl = (path) =>
  !path ? "" : /^https?:\/\//i.test(path)
    ? path
    : `${API_BASE}/${path.replace(/^\/+/, "")}`;

const localDate = (value) => {
  if (!value) return "";
  const d = new Date(value);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString().slice(0, 16);
};

async function request(url, options = {}) {
  const response = await fetch(`${API_BASE}${url}`, {
    ...options,
    headers: {
      ...(options.headers || {}),
      ...(token() ? { Authorization: `Bearer ${token()}` } : {}),
    },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || "Request failed.");
  return data;
}

export default function HomePageManagement() {
  const [activeType, setActiveType] = useState("banner");
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadItems = useCallback(async () => {
    setLoading(true);
    try {
      const data = await request("/api/admin/homepage-content");
      setItems(data.items || []);
      setError("");
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  const visibleItems = useMemo(
    () => items.filter((x) => x.content_type === activeType),
    [items, activeType]
  );

  const update = (key, value) =>
    setForm((old) => ({ ...old, [key]: value }));

  const resetForm = () => {
    setForm({ ...EMPTY, content_type: activeType });
    setEditingId(null);
  };

  const editItem = (item) => {
    setEditingId(item.id);
    setForm({
      ...EMPTY,
      content_type: item.content_type,
      target_url: item.target_url || "",
      ends_at: localDate(item.ends_at),
      sort_order: Number(item.sort_order || 1),
      is_active: Boolean(Number(item.is_active)),
      image_path: item.image_path || "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");

    try {
      const body = new FormData();
      body.append("content_type", activeType);
      body.append("target_url", form.target_url || "");
      body.append("ends_at", form.ends_at || "");
      body.append("sort_order", String(activeType === "offer" ? form.sort_order : 0));
      body.append("is_active", form.is_active ? "1" : "0");
      if (form.image) body.append("image", form.image);

      await request(
        editingId
          ? `/api/admin/homepage-content/${editingId}`
          : "/api/admin/homepage-content",
        { method: editingId ? "PUT" : "POST", body }
      );

      setNotice(editingId ? "Image updated successfully." : "Image added successfully.");
      resetForm();
      await loadItems();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (item) => {
    const body = new FormData();
    body.append("content_type", item.content_type);
    body.append("target_url", item.target_url || "");
    body.append("ends_at", item.ends_at ? String(item.ends_at).replace("T", " ").slice(0, 19) : "");
    body.append("sort_order", String(item.sort_order || 0));
    body.append("is_active", Number(item.is_active) ? "0" : "1");

    try {
      await request(`/api/admin/homepage-content/${item.id}`, {
        method: "PUT",
        body,
      });
      await loadItems();
    } catch (e) {
      setError(e.message);
    }
  };

  const removeItem = async (item) => {
    if (!window.confirm("Delete this homepage image?")) return;
    try {
      await request(`/api/admin/homepage-content/${item.id}`, {
        method: "DELETE",
      });
      setNotice("Image deleted successfully.");
      await loadItems();
    } catch (e) {
      setError(e.message);
    }
  };

  const changeType = (type) => {
    setActiveType(type);
    setForm({ ...EMPTY, content_type: type });
    setEditingId(null);
    setError("");
    setNotice("");
  };

  // const guide = GUIDES[activeType];

  return (
    <section className="hpm-wrap">
      <div className="hpm-intro">
        <div>
          <span className="hpm-eyebrow">STORE CONTENT</span>
          <h2>Home Page Management</h2>
          <p>Manage homepage banners, offers and advertisements.</p>
        </div>
        <button className="hpm-refresh" type="button" onClick={loadItems}>
          Γå╗ Refresh
        </button>
      </div>

      <div className="hpm-tabs" role="tablist">
        {TYPES.map((type) => (
          <button
            key={type.id}
            type="button"
            className={activeType === type.id ? "active" : ""}
            onClick={() => changeType(type.id)}
          >
            {type.label}
            <span>{items.filter((x) => x.content_type === type.id).length}</span>
          </button>
        ))}
      </div>

      {(error || notice) && (
        <div className={`hpm-message ${error ? "error" : "success"}`}>
          {error || notice}
          <button type="button" onClick={() => {
            setError("");
            setNotice("");
          }}>├ù</button>
        </div>
      )}

      <div className="hpm-layout">
        <form className="hpm-form" onSubmit={save}>
          <div className="hpm-form-heading">
            <div>
              <h3>{editingId ? "Edit Image" : "Add New Image"}</h3>
              <p>{editingId ? `Editing item #${editingId}` : `Add a ${activeType} to your homepage`}</p>
            </div>
            {editingId && (
              <button type="button" className="hpm-cancel" onClick={resetForm}>
                Cancel edit
              </button>
            )}
          </div>

          {/* <div className="hpm-image-guide">
            <strong>{guide[0]}</strong>
            <div className="hpm-image-size">Recommended: {guide[1]}</div>
            <small>Aspect Ratio: {guide[2]}</small>
            <p>Use an image matching the recommended dimensions.</p>
          </div> */}

          {activeType === "offer" && (
            <label>
              Offer Position
              <select
                value={String(form.sort_order || 1)}
                onChange={(e) => update("sort_order", e.target.value)}
              >
                <option value="1">Offer 1 - Left Block</option>
                <option value="2">Offer 2 - Right Block</option>
              </select>
            </label>
          )}

          <label>
            Upload Image
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              required={!editingId && !form.image_path}
              onChange={(e) => update("image", e.target.files?.[0] || null)}
            />
            {form.image_path && !form.image && (
              <small>Existing image will be kept unless replaced.</small>
            )}
            {form.image && <small>Selected: {form.image.name}</small>}
          </label>

          <label>
            Destination URL (Optional)
            <input
              type="text"
              value={form.target_url}
              onChange={(e) => update("target_url", e.target.value)}
              placeholder="/products/123 or https://example.com"
            />
            <small>Internal path or external website URL. Leave blank for no action.</small>
          </label>

          <label>
            End Date &amp; Time (Optional)
            <input
              type="datetime-local"
              value={form.ends_at}
              onChange={(e) => update("ends_at", e.target.value)}
            />
            <small>Countdown appears on the homepage only when an end date is set.</small>
          </label>

          <label className="hpm-active">
            <input
              type="checkbox"
              checked={Boolean(form.is_active)}
              onChange={(e) => update("is_active", e.target.checked)}
            />
            Visible on homepage
          </label>

          <button className="hpm-save" type="submit" disabled={saving}>
            {saving ? "Saving..." : editingId ? "Save changes" : "Add to homepage"}
          </button>
        </form>

        <div className="hpm-list-panel">
          <div className="hpm-list-heading">
            <div>
              <h3>{TYPES.find((x) => x.id === activeType)?.label}</h3>
              <p>{visibleItems.length} item(s)</p>
            </div>
          </div>

          {loading ? (
            <div className="hpm-empty">Loading content...</div>
          ) : visibleItems.length === 0 ? (
            <div className="hpm-empty">
              <div className="hpm-empty-icon">Γûº</div>
              <strong>No content added yet</strong>
              <span>Add your first image using the form.</span>
            </div>
          ) : (
            <div className="hpm-items">
              {visibleItems.map((item) => (
                <article className="hpm-item" key={item.id}>
                  {item.image_path ? (
                    <img className="hpm-thumb" src={imageUrl(item.image_path)} alt="Homepage image" />
                  ) : (
                    <div className="hpm-thumb hpm-no-image">No image</div>
                  )}

                  <div className="hpm-item-copy">
                    <div className="hpm-item-title">
                      {/* {activeType === "offer" ? `Offer ${item.sort_order}` : guide[0]} */}
                      <span className={Number(item.is_active) ? "live" : "off"}>
                        {Number(item.is_active) ? "Active" : "Inactive"}
                      </span>
                    </div>
                    <p>{item.target_url || "No destination URL"}</p>
                    <small>
                      {item.ends_at
                        ? `Ends: ${new Date(item.ends_at).toLocaleString()}`
                        : "No end date / countdown"}
                    </small>
                  </div>

                  <div className="hpm-actions">
                    <button type="button" onClick={() => editItem(item)}>Edit</button>
                    <button type="button" onClick={() => toggleStatus(item)}>
                      {Number(item.is_active) ? "Hide" : "Show"}
                    </button>
                    <button type="button" className="delete" onClick={() => removeItem(item)}>
                      Delete
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
