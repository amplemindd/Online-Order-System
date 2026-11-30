import React, { useCallback, useEffect, useState } from "react";
import "../projectCss/RiderManagement.css";

const API_BASE = process.env.REACT_APP_API_URL || "https://online-order-system-1.onrender.com";

const request = async (url, options = {}) => {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_BASE}${url}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || "Request failed");
  return data;
};

const fullName = (r) =>
  `${r.first_name || ""} ${r.last_name || ""}`.trim() || "Rider";

const dateTime = (value) =>
  value ? new Date(value).toLocaleString("en-IN") : "Not received yet";

const displayStatus = (status) =>
  (status || "offline").replaceAll("_", " ");

export default function RiderManagement() {
  const [riders, setRiders] = useState([]);
  const [selected, setSelected] = useState(null);
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    first_name: "",
    last_name: "",
    email: "",
    phone: "",
    password: "",
    vehicle_type: "",
    license_number: "",
  });

  const loadRiders = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await request("/api/admin/riders");
      setRiders(data.riders || []);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRiders();
  }, [loadRiders]);

  const openDetails = async (rider) => {
    setSelected(rider);
    setDetails(null);
    setDetailLoading(true);
    try {
      setDetails(await request(`/api/admin/riders/${rider.id}`));
    } catch (e) {
      setError(e.message);
    } finally {
      setDetailLoading(false);
    }
  };

  const updateStatus = async (id, status) => {
    try {
      await request(`/api/admin/riders/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      await loadRiders();
      if (selected?.id === id) {
        const updatedRider = { ...selected, status };
        setSelected(updatedRider);
        const updated = await request(`/api/admin/riders/${id}`);
        setDetails(updated);
      }
    } catch (e) {
      setError(e.message);
    }
  };

  const createRider = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      await request("/api/admin/riders", {
        method: "POST",
        body: JSON.stringify(form),
      });
      setForm({
        first_name: "",
        last_name: "",
        email: "",
        phone: "",
        password: "",
        vehicle_type: "",
        license_number: "",
      });
      setShowForm(false);
      await loadRiders();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const counts = {
    total: riders.length,
    available: riders.filter((r) => r.status === "available").length,
    delivery: riders.filter((r) => r.status === "on_delivery").length,
    offline: riders.filter((r) => (r.status || "offline") === "offline").length,
  };

  const updateField = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  return (
    <section className="admin-card products-card rider-management">
      <div className="prod-header rider-prod-header">
        <div>
          <h2>Rider Management</h2>
          <p>Monitor delivery riders, latest GPS updates and recorded actions.</p>
        </div>
        <div className="rider-header-actions">
          <button
            type="button"
            className="admin-refresh rider-refresh"
            onClick={loadRiders}
            disabled={loading}
            title="Refresh riders"
            aria-label="Refresh riders"
          >
            ↻
          </button>
          <button
            type="button"
            className="add-product-btn"
            onClick={() => setShowForm((value) => !value)}
          >
            {showForm ? "Cancel" : "+ Add Rider"}
          </button>
        </div>
      </div>

      {error && (
        <div className="admin-error rider-error" role="alert">
          <span>{error}</span>
          <button type="button" onClick={() => setError("")}>×</button>
        </div>
      )}

      <div className="prod-stats rider-stats">
        <div className="prod-stat">
          <span>👥</span>
          <div><small>Total Riders</small><strong>{counts.total}</strong></div>
        </div>
        <div className="prod-stat">
          <span>🟢</span>
          <div><small>Available</small><strong>{counts.available}</strong></div>
        </div>
        <div className="prod-stat">
          <span>🛵</span>
          <div><small>On Delivery</small><strong>{counts.delivery}</strong></div>
        </div>
        <div className="prod-stat">
          <span>⚫</span>
          <div><small>Offline</small><strong>{counts.offline}</strong></div>
        </div>
      </div>

      {showForm && (
        <form className="rider-form" onSubmit={createRider}>
          <div className="rider-form-heading">
            <h3>Add New Rider</h3>
            <p>Enter the rider's account and vehicle details.</p>
          </div>
          <div className="rider-form-grid">
            {[
              ["first_name", "First name", "text"],
              ["last_name", "Last name", "text"],
              ["email", "Email address", "email"],
              ["phone", "Phone number", "tel"],
              ["password", "Temporary password", "password"],
              ["vehicle_type", "Vehicle type", "text"],
              ["license_number", "License number", "text"],
            ].map(([key, label, type]) => (
              <label key={key}>
                {label}
                <input
                  name={key}
                  type={type}
                  required
                  minLength={key === "password" ? 8 : undefined}
                  value={form[key]}
                  onChange={updateField}
                  placeholder={`Enter ${label.toLowerCase()}`}
                />
              </label>
            ))}
          </div>
          <div className="rider-form-actions">
            <button
              type="button"
              className="rider-cancel-btn"
              onClick={() => setShowForm(false)}
            >
              Cancel
            </button>
            <button className="add-product-btn" disabled={saving}>
              {saving ? "Saving..." : "Create Rider"}
            </button>
          </div>
        </form>
      )}

      <div className="table-responsive rider-table-wrap">
        <table className="recent-table product-table rider-table">
          <thead>
            <tr>
              <th>Rider</th>
              <th>Contact</th>
              <th>Vehicle</th>
              <th>Status</th>
              <th>Latest Location</th>
              <th>Last GPS Update</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan="7" className="empty-cell">Loading riders...</td></tr>
            ) : riders.length ? (
              riders.map((rider) => (
                <tr key={rider.id}>
                  <td>
                    <strong>{fullName(rider)}</strong>
                    <small className="rider-muted">ID: #{rider.id}</small>
                  </td>
                  <td>
                    {rider.phone || "—"}
                    <small className="rider-muted">{rider.email}</small>
                  </td>
                  <td>
                    {rider.vehicle_type || "—"}
                    <small className="rider-muted">{rider.license_number || "—"}</small>
                  </td>
                  <td>
                    <span className={`rider-status ${rider.status || "offline"}`}>
                      {displayStatus(rider.status)}
                    </span>
                  </td>
                  <td>
                    {rider.latitude != null && rider.longitude != null ? (
                      <a
                        className="rider-map-link"
                        href={`https://www.google.com/maps?q=${rider.latitude},${rider.longitude}`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        View map ↗
                      </a>
                    ) : "No GPS data"}
                  </td>
                  <td>{dateTime(rider.location_updated_at)}</td>
                  <td>
                    <button
                      type="button"
                      className="edit-category-btn"
                      onClick={() => openDetails(rider)}
                    >
                      Activity & Details
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="7" className="empty-cell">
                  No riders registered yet. Add your first rider.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {selected && (
        <div
          className="rider-detail-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelected(null);
          }}
        >
          <div className="rider-detail-modal" role="dialog" aria-modal="true">
            <div className="rider-detail-title">
              <div>
                <h3>{fullName(selected)}</h3>
                <p>Rider ID: #{selected.id}</p>
              </div>
              <button type="button" onClick={() => setSelected(null)} aria-label="Close">
                ×
              </button>
            </div>

            {detailLoading ? (
              <p className="rider-detail-loading">Loading rider history...</p>
            ) : details?.rider ? (
              <>
                <div className="rider-profile-grid">
                  <div><small>Email</small><strong>{details.rider.email || "—"}</strong></div>
                  <div><small>Phone</small><strong>{details.rider.phone || "—"}</strong></div>
                  <div>
                    <small>Vehicle</small>
                    <strong>
                      {[details.rider.vehicle_type, details.rider.license_number]
                        .filter(Boolean).join(" · ") || "—"}
                    </strong>
                  </div>
                  <div>
                    <small>Current status</small>
                    <strong className={`rider-status ${details.rider.status || "offline"}`}>
                      {displayStatus(details.rider.status)}
                    </strong>
                  </div>
                </div>

                <div className="rider-status-control">
                  <label htmlFor="rider-status-select">Update status</label>
                  <select
                    id="rider-status-select"
                    value={selected.status || "offline"}
                    onChange={(event) => updateStatus(selected.id, event.target.value)}
                  >
                    <option value="available">Available</option>
                    <option value="on_delivery">On Delivery</option>
                    <option value="offline">Offline</option>
                  </select>
                </div>

                <h4>Latest GPS History</h4>
                {details.locations?.length ? (
                  <div className="rider-location-list">
                    {details.locations.map((location, index) => (
                      <div key={`${location.recorded_at}-${index}`}>
                        <strong>
                          {Number(location.latitude).toFixed(6)}, {Number(location.longitude).toFixed(6)}
                        </strong>
                        <small>
                          {dateTime(location.recorded_at)} · Accuracy: {location.accuracy ?? "—"} m ·{" "}
                          <a
                            href={`https://www.google.com/maps?q=${location.latitude},${location.longitude}`}
                            target="_blank"
                            rel="noreferrer"
                          >
                            Map
                          </a>
                        </small>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="rider-muted">No GPS points have been received from this rider yet.</p>
                )}

                <h4>Rider Activity History</h4>
                {details.activities?.length ? (
                  <div className="rider-timeline">
                    {details.activities.map((item) => (
                      <div className="rider-timeline-item" key={item.id}>
                        <span />
                        <div>
                          <strong>{displayStatus(item.event_type)}</strong>
                          <p>{item.description || "—"}</p>
                          <small>
                            {dateTime(item.created_at)}
                            {item.order_id ? ` · Order #${item.order_id}` : ""}
                          </small>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="rider-muted">No rider actions have been recorded yet.</p>
                )}
              </>
            ) : (
              <p className="rider-muted">Rider details could not be loaded.</p>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
