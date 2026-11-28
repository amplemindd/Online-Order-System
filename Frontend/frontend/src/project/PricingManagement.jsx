import React, { useCallback, useEffect, useState } from "react";
import "./PricingManagement.css";

const API = process.env.REACT_APP_API_URL || "https://online-order-system-1.onrender.com";
const request = async (path, options = {}) => {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {})
    }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || "Request failed.");
  return data;
};
const initialSettings = {
  free_delivery_threshold: 499, delivery_fee: 30, small_cart_threshold: 0,
  small_cart_fee: 0, handling_fee: 0, platform_fee: 0,
  service_fee_gst_rate: 0, service_fee_gst_enabled: 0
};
const money = (n) => `₹${Number(n || 0).toFixed(2)}`;

export default function PricingManagement() {
  const [tab, setTab] = useState("fees");
  const [settings, setSettings] = useState(initialSettings);
  const [products, setProducts] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [coupon, setCoupon] = useState({
    code: "", discount_type: "percent", discount_value: "", min_cart_value: "0",
    max_discount: "", usage_limit: "", starts_at: "", expires_at: "", is_active: true
  });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setBusy(true); setError("");
    try {
      const [s, p, c] = await Promise.all([
        request("/api/admin/pricing/settings"),
        request("/api/admin/pricing/products"),
        request("/api/admin/pricing/coupons")
      ]);
      setSettings({ ...initialSettings, ...(s.settings || {}) });
      setProducts(p.products || []);
      setCoupons(c.coupons || []);
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const saveSettings = async (e) => {
    e.preventDefault(); setBusy(true); setMessage(""); setError("");
    try {
      const result = await request("/api/admin/pricing/settings", {
        method: "PUT", body: JSON.stringify(settings)
      });
      setSettings({ ...initialSettings, ...result.settings });
      setMessage("Pricing settings saved successfully.");
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  };

  const saveProduct = async (product) => {
    setError(""); setMessage("");
    try {
      await request(`/api/admin/pricing/products/${product.id}`, {
        method: "PUT",
        body: JSON.stringify({
          hsn_code: product.hsn_code || "",
          gst_rate: product.gst_rate,
          tax_inclusive: Number(product.tax_inclusive) === 1
        })
      });
      setMessage(`Tax settings saved for ${product.name}.`);
    } catch (e) { setError(e.message); }
  };

  const createCoupon = async (e) => {
    e.preventDefault(); setBusy(true); setError(""); setMessage("");
    try {
      await request("/api/admin/pricing/coupons", { method: "POST", body: JSON.stringify(coupon) });
      setCoupon({ code: "", discount_type: "percent", discount_value: "", min_cart_value: "0",
        max_discount: "", usage_limit: "", starts_at: "", expires_at: "", is_active: true });
      setMessage("Coupon created successfully."); await load();
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  };

  const toggleCoupon = async (item) => {
    try {
      await request(`/api/admin/pricing/coupons/${item.id}`, {
        method: "PUT", body: JSON.stringify({ is_active: !Number(item.is_active) })
      });
      await load();
    } catch (e) { setError(e.message); }
  };

  return <section className="pricing-page">
    <div className="pricing-intro">
      <div><span className="pricing-eyebrow">STORE CONFIGURATION</span>
        <h2>Pricing &amp; Offers</h2>
        <p>Manage checkout fees, product GST and promotional coupons.</p></div>
      <button className="pricing-refresh" onClick={load} disabled={busy}>↻ Refresh</button>
    </div>
    {error && <div className="pricing-alert error">{error}</div>}
    {message && <div className="pricing-alert success">{message}</div>}
    <div className="pricing-tabs">
      <button className={tab === "fees" ? "active" : ""} onClick={() => setTab("fees")}>Fees &amp; GST</button>
      <button className={tab === "products" ? "active" : ""} onClick={() => setTab("products")}>Product Tax</button>
      <button className={tab === "coupons" ? "active" : ""} onClick={() => setTab("coupons")}>Coupons</button>
    </div>

    {tab === "fees" && <form className="pricing-panel" onSubmit={saveSettings}>
      <div className="pricing-panel-heading"><div><h3>Checkout charges</h3><p>These values are applied by the backend during checkout.</p></div></div>
      <div className="pricing-form-grid">
        {[
          ["free_delivery_threshold", "Free delivery above (₹)"],
          ["delivery_fee", "Delivery fee (₹)"],
          ["small_cart_threshold", "Small cart threshold (₹)"],
          ["small_cart_fee", "Small cart fee (₹)"],
          ["handling_fee", "Handling fee (₹)"],
          ["platform_fee", "Platform fee (₹)"],
          ["service_fee_gst_rate", "GST on service fees (%)"]
        ].map(([key, label]) => <label key={key}>{label}
          <input type="number" min="0" step="0.01" value={settings[key] ?? 0}
            onChange={e => setSettings(v => ({ ...v, [key]: e.target.value }))} />
        </label>)}
      </div>
      <label className="pricing-switch"><input type="checkbox"
        checked={Number(settings.service_fee_gst_enabled) === 1}
        onChange={e => setSettings(v => ({ ...v, service_fee_gst_enabled: e.target.checked ? 1 : 0 }))} />
        Apply GST to service fees</label>
      <button className="pricing-primary" disabled={busy}>{busy ? "Saving..." : "Save pricing settings"}</button>
    </form>}

    {tab === "products" && <div className="pricing-panel">
      <div className="pricing-panel-heading"><div><h3>Product-wise GST</h3>
        <p>Set HSN and GST for each product. Prices are marked inclusive or exclusive of GST.</p></div></div>
      <div className="pricing-table-wrap"><table className="pricing-table">
        <thead><tr><th>Product</th><th>Price</th><th>HSN</th><th>GST %</th><th>Price includes GST</th><th>Save</th></tr></thead>
        <tbody>{products.map(p => <tr key={p.id}>
          <td><strong>{p.name}</strong><small>#{p.id}</small></td><td>{money(p.price)}</td>
          <td><input value={p.hsn_code || ""} placeholder="HSN code"
            onChange={e => setProducts(list => list.map(x => x.id === p.id ? { ...x, hsn_code: e.target.value } : x))} /></td>
          <td><input type="number" min="0" max="100" step="0.01" value={p.gst_rate ?? 0}
            onChange={e => setProducts(list => list.map(x => x.id === p.id ? { ...x, gst_rate: e.target.value } : x))} /></td>
          <td><input type="checkbox" checked={Number(p.tax_inclusive) === 1}
            onChange={e => setProducts(list => list.map(x => x.id === p.id ? { ...x, tax_inclusive: e.target.checked ? 1 : 0 } : x))} /></td>
          <td><button className="pricing-save-small" onClick={() => saveProduct(p)}>Save</button></td>
        </tr>)}</tbody>
      </table></div>
      {!products.length && <p className="pricing-empty">{busy ? "Loading products..." : "No products found."}</p>}
    </div>}

    {tab === "coupons" && <div className="pricing-coupon-layout">
      <form className="pricing-panel pricing-coupon-form" onSubmit={createCoupon}>
        <h3>Create coupon</h3>
        <label>Coupon code<input required maxLength="40" value={coupon.code}
          onChange={e => setCoupon(v => ({ ...v, code: e.target.value.toUpperCase() }))} placeholder="WELCOME10" /></label>
        <div className="pricing-form-grid two">
          <label>Discount type<select value={coupon.discount_type} onChange={e => setCoupon(v => ({ ...v, discount_type: e.target.value }))}>
            <option value="percent">Percentage</option><option value="fixed">Fixed amount</option></select></label>
          <label>Discount value<input required type="number" min="0.01" step="0.01" value={coupon.discount_value}
            onChange={e => setCoupon(v => ({ ...v, discount_value: e.target.value }))} /></label>
          <label>Minimum cart (₹)<input type="number" min="0" step="0.01" value={coupon.min_cart_value}
            onChange={e => setCoupon(v => ({ ...v, min_cart_value: e.target.value }))} /></label>
          <label>Maximum discount (₹)<input type="number" min="0" step="0.01" value={coupon.max_discount}
            onChange={e => setCoupon(v => ({ ...v, max_discount: e.target.value }))} placeholder="No cap" /></label>
          <label>Usage limit<input type="number" min="1" step="1" value={coupon.usage_limit}
            onChange={e => setCoupon(v => ({ ...v, usage_limit: e.target.value }))} placeholder="Unlimited" /></label>
          <label>Expiry date<input type="datetime-local" value={coupon.expires_at}
            onChange={e => setCoupon(v => ({ ...v, expires_at: e.target.value }))} /></label>
        </div>
        <button className="pricing-primary" disabled={busy}>{busy ? "Saving..." : "Create coupon"}</button>
      </form>
      <div className="pricing-panel"><h3>Existing coupons</h3>
        <div className="pricing-coupon-list">{coupons.map(c => <div className="pricing-coupon-row" key={c.id}>
          <div><strong>{c.code}</strong><small>{c.discount_type === "percent" ? `${c.discount_value}% off` : `${money(c.discount_value)} off`} · Used {c.used_count}{c.usage_limit ? ` / ${c.usage_limit}` : ""}</small></div>
          <button className={Number(c.is_active) ? "coupon-active" : "coupon-inactive"} onClick={() => toggleCoupon(c)}>
            {Number(c.is_active) ? "Active" : "Inactive"}</button>
        </div>)}</div>
        {!coupons.length && <p className="pricing-empty">No coupons created yet.</p>}
      </div>
    </div>}
    <p className="pricing-footnote">Tax rates and invoice treatment must be verified for your products and business by your tax professional before production use.</p>
  </section>;
}
