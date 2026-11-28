import React, { useCallback, useEffect, useState } from "react";
import "../projectCss/Admin.css";

const API_BASE = process.env.REACT_APP_API_URL || "https://online-order-system-1.onrender.com";
const money = (v) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(Number(v || 0));

async function request(path, options = {}) {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || "Request failed.");
  return data;
}

export default function AdminOrders({ searchTerm = "" }) {
  const [orders, setOrders] = useState([]);
  const [selected, setSelected] = useState(null);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await request("/api/admin/orders");
      setOrders(data.orders || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadOrders(); }, [loadOrders]);

  const normalizedSearch = searchTerm.trim().toLowerCase();
  const filteredOrders = orders.filter((order) => {
    const searchableValues = [
      order.id,
      order.user_id,
      order.customer_name,
      order.customer_email,
      order.customer_phone,
      order.status,
      order.payment_status,
      order.payment_method,
    ];

    return !normalizedSearch || searchableValues.some((value) =>
      String(value ?? "").toLowerCase().includes(normalizedSearch)
    );
  });

  const viewOrder = async (id) => {
    setSelected({ id });
    setItems([]);
    setDetailLoading(true);
    setError("");
    try {
      const data = await request(`/api/admin/orders/${id}`);
      setSelected(data.order || { id });
      setItems(data.items || []);
    } catch (err) {
      setSelected(null);
      setError(err.message);
    } finally {
      setDetailLoading(false);
    }
  };

  const updateStatus = async (id, status) => {
    setSaving(true);
    try {
      await request(`/api/admin/orders/${id}/status`, {
        method: "PUT",
        body: JSON.stringify({ status }),
      });
      await loadOrders();
      if (selected?.id === id) setSelected((old) => ({ ...old, status }));
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="admin-card products-card">
      <div className="prod-header">
        <div><h2>Orders Management</h2><p>View customer orders and update fulfilment status.</p></div>
        <button className="add-product-btn" type="button" onClick={loadOrders}>↻ Refresh Orders</button>
      </div>
      {error && <div className="admin-error">{error}</div>}
      {loading ? <p className="admin-loading">Loading orders...</p> : (
        <div className="table-responsive">
          <table className="recent-table product-table">
            <thead><tr><th>Order</th><th>Customer</th><th>Date</th><th>Amount</th><th>Payment</th><th>Order Status</th><th>Details</th></tr></thead>
            <tbody>
              {filteredOrders.length ? filteredOrders.map((order) => (
                <tr key={order.id}>
                  <td className="order-id">#{order.id}</td>
                  <td>{order.customer_name}<br /><small>{order.customer_email}</small></td>
                  <td>{new Date(order.created_at).toLocaleDateString("en-IN")}</td>
                  <td>{money(order.total_amount)}</td>
                  <td>{String(order.payment_method || "—").toUpperCase()}<br /><small>{order.payment_status}</small></td>
                  <td>
                    <select value={order.status} disabled={saving}
                      onChange={(e) => updateStatus(order.id, e.target.value)}>
                      {["pending", "placed", "processing", "shipped", "delivered", "cancelled"].map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </td>
                  <td><button type="button" className="add-product-btn" onClick={() => viewOrder(order.id)}>View</button></td>
                </tr>
              )) : <tr><td colSpan="7" className="empty-cell">{normalizedSearch ? "No matching orders found." : "No orders found."}</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      {selected && (
        <div className="gb-order-modal-overlay" onMouseDown={(event) => {
          if (event.target === event.currentTarget && !detailLoading) setSelected(null);
        }}>
          <section className="gb-order-modal" role="dialog" aria-modal="true" aria-labelledby="gb-order-title">
            <header className="gb-order-modal-header">
              <div>
                <span className="gb-order-eyebrow">ORDER DETAILS</span>
                <h2 id="gb-order-title">Order #{selected.id}</h2>
                {!detailLoading && <p>Placed on {selected.created_at ? new Date(selected.created_at).toLocaleString("en-IN") : "—"}</p>}
              </div>
              <button type="button" className="gb-order-close" onClick={() => setSelected(null)} disabled={detailLoading} aria-label="Close">×</button>
            </header>

            {detailLoading ? <div className="gb-order-loading">Loading order details...</div> : <>
              <div className="gb-order-detail-grid">
                <div className="gb-order-info-card">
                  <h3>Customer Information</h3>
                  <p><span>Name</span><strong>{selected.customer_name || "—"}</strong></p>
                  <p><span>Email</span><strong>{selected.customer_email || "—"}</strong></p>
                  <p><span>Phone</span><strong>{selected.customer_phone || "—"}</strong></p>
                  <p><span>Customer ID</span><strong>{selected.user_id || "—"}</strong></p>
                </div>
                <div className="gb-order-info-card">
                  <h3>Delivery Information</h3>
                  <p className="gb-order-address">{[
                    selected.address || selected.address_line1 || selected.full_address,
                    selected.apartment || selected.address_line2,
                    selected.landmark, selected.city, selected.state,
                    selected.postal_code || selected.zip_code, selected.country
                  ].filter(Boolean).join(", ") || "Delivery address not available."}</p>
                </div>
                <div className="gb-order-info-card">
                  <h3>Payment Information</h3>
                  <p><span>Method</span><strong>{selected.payment_method || "—"}</strong></p>
                  <p><span>Payment Status</span><strong>{selected.payment_status || "—"}</strong></p>
                  <p><span>Order Status</span><strong>{selected.status || "—"}</strong></p>
                  <p><span>Currency</span><strong>{selected.currency || "INR"}</strong></p>
                </div>
              </div>

              <div className="gb-order-items-section">
                <h3>Ordered Items ({items.length})</h3>
                <div className="table-responsive">
                  <table className="recent-table">
                    <thead><tr><th>Product</th><th>Variant</th><th>Unit Price</th><th>Quantity</th><th>Subtotal</th></tr></thead>
                    <tbody>
                      {items.length ? items.map((item, index) => (
                        <tr key={`${item.product_id || item.product_name}-${index}`}>
                          <td><strong>{item.product_name || "—"}</strong></td>
                          <td>{[item.product_size, item.product_color].filter(Boolean).join(" / ") || "—"}</td>
                          <td>{money(item.price)}</td><td>{item.quantity}</td><td>{money(item.subtotal)}</td>
                        </tr>
                      )) : <tr><td colSpan="5" className="empty-cell">No item details available for this order.</td></tr>}
                    </tbody>
                  </table>
                </div>
              </div>
              <div className="gb-order-total-row">
                <span>Order Total</span><strong>{money(selected.total_amount)}</strong>
              </div>
            </>}
          </section>
        </div>
      )}

      <style>{`
        .gb-order-modal-overlay{position:fixed;inset:0;z-index:1200;display:flex;align-items:center;justify-content:center;padding:24px;background:rgba(15,23,42,.58);backdrop-filter:blur(3px)}
        .gb-order-modal{width:min(980px,100%);max-height:90vh;overflow-y:auto;background:#fff;border-radius:18px;box-shadow:0 24px 80px rgba(15,23,42,.25);padding:26px}
        .gb-order-modal-header{display:flex;justify-content:space-between;gap:18px;padding-bottom:20px;border-bottom:1px solid #e8eee9;margin-bottom:20px}
        .gb-order-eyebrow{color:#16a34a;font-size:11px;font-weight:800;letter-spacing:1.2px}
        .gb-order-modal-header h2{margin:5px 0;color:#17231b;font-size:24px}
        .gb-order-modal-header p{margin:0;color:#718078;font-size:13px}
        .gb-order-close{width:36px;height:36px;flex:0 0 36px;border:0;border-radius:50%;background:#f1f5f2;color:#33443a;font-size:25px;cursor:pointer}
        .gb-order-detail-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}
        .gb-order-info-card{min-width:0;padding:16px;border:1px solid #e7eee8;border-radius:12px;background:#fbfdfb}
        .gb-order-info-card h3,.gb-order-items-section h3{margin:0 0 14px;color:#26382c;font-size:15px}
        .gb-order-info-card p{display:flex;justify-content:space-between;gap:12px;margin:10px 0 0;font-size:12px}
        .gb-order-info-card p span{color:#78857d}.gb-order-info-card p strong{color:#26382c;text-align:right;overflow-wrap:anywhere}
        .gb-order-info-card .gb-order-address{display:block;color:#39483e;line-height:1.7}
        .gb-order-items-section{margin-top:24px}.gb-order-total-row{display:flex;justify-content:space-between;gap:20px;max-width:300px;margin:18px 0 0 auto;padding:16px;border-radius:12px;background:#f2faf4;color:#516157;font-size:14px}
        .gb-order-total-row strong{color:#166534;font-size:17px}.gb-order-loading{min-height:180px;display:grid;place-items:center;color:#64736a;font-weight:600}
        @media(max-width:760px){.gb-order-modal-overlay{padding:10px}.gb-order-modal{padding:18px;border-radius:14px}.gb-order-detail-grid{grid-template-columns:1fr}.gb-order-modal-header h2{font-size:20px}}
      `}</style>
    </section>
  );
}
