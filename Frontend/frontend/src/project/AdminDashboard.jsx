import React, { useCallback, useEffect, useState } from "react";
import "../projectCss/Admin.css";
import "../projectCss/CustomerManagement.css";
import AddProductModal from "./AddProductModal";
import AdminOrders from "./AdminOrders";
import AddCategoryModal from "./AddCategoryModal";
import RiderManagement from "./RiderManagement";
import PricingManagement from "./PricingManagement";

import HomePageManagement from "./HomePageManagement";


const API_BASE = process.env.REACT_APP_API_URL || "https://online-order-system-1.onrender.com";

const getToken = () => localStorage.getItem("token");

async function apiRequest(url, options = {}) {
  const token = getToken();

  const response = await fetch(`${API_BASE}${url}`, {
    ...options,
    headers: {
      ...(options.headers || {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || data.error || "Request failed.");
  }

  return data;
}

const money = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));

const getImageUrl = (product) => {
  const image = product.image_path || product.imageUrl || product.image;
  if (!image) return "";
  if (image.startsWith("http")) return image;
  return `${API_BASE}/${image.replace(/^\/+/, "")}`;
};

const Icons = {
  Dashboard: () => (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <rect x="14" y="14" width="7" height="7" rx="1" />
    </svg>
  ),
  Orders: () => (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M7 3h10v3H7zM5 6h14v15H5z" />
      <path d="M8 11h8M8 15h8" />
    </svg>
  ),
  Products: () => (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="m12 2 9 5v10l-9 5-9-5V7z" />
      <path d="m3 7 9 5 9-5M12 22V12" />
    </svg>
  ),
  Categories: () => (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 5h16M4 12h16M4 19h16" />
      <path d="M2 5h.01M2 12h.01M2 19h.01" />
    </svg>
  ),
  Riders: () => (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="5" r="3" />
      <path d="M5 21v-2a7 7 0 0 1 14 0v2M8 12h8M7 15h10" />
    </svg>
  ),
  Customers: () => (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="9" cy="8" r="4" />
      <path d="M2 21v-2a7 7 0 0 1 14 0v2M17 4a4 4 0 0 1 0 8M19 15a5 5 0 0 1 3 4v2" />
    </svg>
  ),
  Reports: () => (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 20V10M12 20V4M19 20v-7" />
    </svg>
  ),
  Settings: () => (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="3" />
      <path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.6a8 8 0 0 1-1.5.9l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.5-.9l-1.7.6-1.4-2.4 1.4-1.1a7 7 0 0 1 0-1.8l-1.4-1.1 1.4-2.4 1.7.6a8 8 0 0 1 1.5-.9l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.5.9l1.7-.6 1.4 2.4-1.4 1.1a7 7 0 0 1 0 1.8z" />
    </svg>
  ),
};

const menuItems = [
  { id: "dashboard", label: "Dashboard", Icon: Icons.Dashboard },
  { id: "orders", label: "Orders", Icon: Icons.Orders, badge: "" },
  { id: "products", label: "Products", Icon: Icons.Products },
  { id: "categories", label: "Categories", Icon: Icons.Categories },
  { id: "customers", label: "Customers", Icon: Icons.Customers },
  { id: "riders", label: "Riders", Icon: Icons.Riders },
  { id: "reports", label: "Reports", Icon: Icons.Reports },
  { id: "pricing", label: "Pricing & Offers", Icon: Icons.Settings },

  { id: "home-content", label: "Home Page Management", Icon: Icons.Settings },

  { id: "settings", label: "Settings", Icon: Icons.Settings },
];

function AdminDashboard() {
  const [page, setPage] = useState("dashboard");
  const [products, setProducts] = useState([]);
  const [stats, setStats] = useState({
    orderStatusCounts: {},
    salesOverview: [],
    totalProducts: 0,
    totalOrders: 0,
    totalCustomers: 0,
    totalRevenue: 0,
    recentOrders: [],
    topProducts: [],
  });
  const [showAdd, setShowAdd] = useState(false);
  const [productToEdit, setProductToEdit] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [categories, setCategories] = useState([]);
const [showCategoryModal, setShowCategoryModal] = useState(false);
const [categoryToEdit, setCategoryToEdit] = useState(null);
const [categoryLoading, setCategoryLoading] = useState(false);

  const [customers, setCustomers] = useState([]);
  const [customerLoading, setCustomerLoading] = useState(false);
  const [globalSearch, setGlobalSearch] = useState("");
  const [selectedCustomer, setSelectedCustomer] = useState(null);

  const [salesPeriod, setSalesPeriod] = useState("month");

  const fetchProducts = useCallback(async () => {
    try {
      const data = await apiRequest("/api/products");
      setProducts(Array.isArray(data) ? data : data.products || []);
    } catch (err) {
      setError(err.message);
    }
  }, []);

  const fetchCategories = useCallback(async () => {
  setCategoryLoading(true);

  try {
    const data = await apiRequest("/api/categories");

    setCategories(
      Array.isArray(data) ? data : data.categories || []
    );
  } catch (err) {
    setError(err.message);
  } finally {
    setCategoryLoading(false);
  }
}, []);

  const fetchCustomers = useCallback(async () => {
    setCustomerLoading(true);
    try {
      const data = await apiRequest("/api/admin/customers");
      setCustomers(data.customers || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setCustomerLoading(false);
    }
  }, []);

  const fetchDashboard = useCallback(async () => {
    setError("");
    try {
      const [dashboardData, productData] = await Promise.all([
        apiRequest(`/api/admin/dashboard-stats?period=${salesPeriod}`),
        apiRequest("/api/products"),
      ]);

      setStats({
        totalProducts: Number(dashboardData.totalProducts || 0),
        totalOrders: Number(dashboardData.totalOrders || 0),
        totalCustomers: Number(dashboardData.totalCustomers || 0),
        totalRevenue: Number(dashboardData.totalRevenue || 0),
        recentOrders: dashboardData.recentOrders || [],
        topProducts: dashboardData.topProducts || [],
        orderStatusCounts: dashboardData.orderStatusCounts || {},
        salesOverview: dashboardData.salesOverview || [],
      });

      setProducts(
        Array.isArray(productData) ? productData : productData.products || [],
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [salesPeriod]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  // Load categories whenever the Categories page is opened.
  useEffect(() => {
    if (page === "categories") {
      fetchCategories();
    }
  }, [page, fetchCategories]);

  useEffect(() => {
    if (page === "customers") {
      setError("");
      fetchCustomers();
    }
  }, [page, fetchCustomers]);

  const handleDeleteProduct = async (id) => {
    if (!window.confirm("Are you sure you want to delete this product?"))
      return;

    try {
      await apiRequest(`/api/products/${id}`, { method: "DELETE" });
      await fetchDashboard();
    } catch (err) {
      window.alert(err.message);
    }
  };


  const handleDeleteCategory = async (id) => {
  const confirmed = window.confirm(
    "Are you sure you want to delete this category?"
  );

  if (!confirmed) return;

  try {
    await apiRequest(`/api/categories/${id}`, {
      method: "DELETE",
    });

    await fetchCategories();
    window.alert("Category deleted successfully!");
  } catch (err) {
    window.alert(err.message);
  }
};

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    sessionStorage.removeItem("greenbee_token");
    sessionStorage.removeItem("greenbee_user");
    window.location.href = "/login";
  };


  const salesData = stats.salesOverview || [];
  const searchQuery = globalSearch.trim().toLowerCase();
  const matchesSearch = (...values) =>
    !searchQuery || values.some((value) =>
      String(value ?? "").toLowerCase().includes(searchQuery)
    );

  const filteredProducts = products.filter((product) =>
    matchesSearch(
      product.id,
      product.name,
      product.category,
      product.description,
      product.pricing_type,
      product.stock
    )
  );

  const filteredCategories = categories.filter((category) =>
    matchesSearch(category.id, category.name, category.description)
  );

  const filteredCustomers = customers.filter((customer) =>
    matchesSearch(
      customer.id,
      `${customer.first_name || ""} ${customer.last_name || ""}`,
      customer.email,
      customer.phone
    )
  );

  const filteredRecentOrders = (stats.recentOrders || []).filter((order) =>
    matchesSearch(order.id, order.customer_name, order.status, order.payment_status)
  );

  const filteredTopProducts = (stats.topProducts || []).filter((product) =>
    matchesSearch(product.id, product.name)
  );

  const chartPoints = salesData.map((item, index) => {
    const maxRevenue = Math.max(
      ...salesData.map((entry) => Number(entry.revenue || 0)),
      1,
    );

    const x =
      salesData.length <= 1 ? 250 : (index / (salesData.length - 1)) * 480;

    const y = 140 - (Number(item.revenue || 0) / maxRevenue) * 120;

    return {
      x,
      y,
      label: item.label,
      revenue: Number(item.revenue || 0),
    };
  });

  const chartLine = chartPoints.length
    ? chartPoints.map((point) => `${point.x},${point.y}`).join(" ")
    : "";

  const chartArea = chartPoints.length
    ? `M ${chartPoints[0].x},160 L ${chartLine} L ${chartPoints[chartPoints.length - 1].x},160 Z`
    : "";

  const statusCounts = stats.orderStatusCounts || {};

  const completedCount = Number(statusCounts.delivered || 0);

  const processingCount =
    Number(statusCounts.processing || 0) + Number(statusCounts.shipped || 0);

  const pendingCount =
    Number(statusCounts.pending || 0) + Number(statusCounts.placed || 0);

  const otherCount = Object.entries(statusCounts)
    .filter(
      ([status]) =>
        !["delivered", "processing", "shipped", "pending", "placed"].includes(
          status,
        ),
    )
    .reduce((total, [, count]) => total + Number(count || 0), 0);
const handleToggleProductStatus = async (product) => {
  const newStatus =
    Number(product.is_active) === 1 ? 0 : 1;

  try {
    await apiRequest(`/api/products/${product.id}/status`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        is_active: newStatus
      })
    });

    await fetchDashboard();

  } catch (error) {
    alert(error.message);
  }
};
  const donutTotal =
    completedCount + processingCount + pendingCount + otherCount;

  const completedPercent = donutTotal ? (completedCount / donutTotal) * 100 : 0;
  const processingPercent = donutTotal
    ? (processingCount / donutTotal) * 100
    : 0;
  const pendingPercent = donutTotal ? (pendingCount / donutTotal) * 100 : 0;
  const otherPercent = donutTotal ? (otherCount / donutTotal) * 100 : 0;

  const donutStyle = {
    background: `conic-gradient(
    #22c55e 0% ${completedPercent}%,
    #a78bfa ${completedPercent}% ${completedPercent + processingPercent}%,
    #fbbf24 ${completedPercent + processingPercent}% ${completedPercent + processingPercent + pendingPercent}%,
    #94a3b8 ${completedPercent + processingPercent + pendingPercent}% 100%
  )`,
  };

  return (
    <div className="admin-layout">
      <aside className="admin-sidebar">
        <div className="admin-logo">
          <div className="admin-logo-icon">
            <span aria-hidden="true">🌿</span>
          </div>
          <div className="admin-logo-copy">
            <h3>GreenBee</h3>
            <span>Online Order System</span>
          </div>
        </div>

        <nav className="admin-nav" aria-label="Admin navigation">
  {menuItems.map(({ id, label, Icon }) => (
    <button
      key={id}
      type="button"
      className={`admin-nav-item ${page === id ? "active" : ""}`}
      onClick={() => setPage(id)}
    >
      <Icon />
      <span>{label}</span>
    </button>
  ))}
</nav>

        <div className="admin-basket">
          <img
            src="https://cdn-icons-png.flaticon.com/512/3081/3081648.png"
            alt="Shopping basket"
          />
          <h4>GreenBee</h4>
          <p>
            Manage your online
            <br />
            store efficiently.
          </p>
        </div>

        <div className="admin-user">
          <div className="admin-user-avatar">👤</div>
          <div className="admin-user-copy">
            <strong>Admin</strong>
            <span>Administrator</span>
          </div>
          <span className="admin-online-dot" />
          <button
            type="button"
            className="admin-logout"
            onClick={handleLogout}
            title="Logout"
            aria-label="Logout"
          >
            ↪
          </button>
        </div>
      </aside>

      <main className="admin-content">
        <header className="admin-top">
          <div className="admin-page-heading">
            <h2>
              {page === "dashboard"
                ? "Admin Dashboard"
                : page === "pricing"
                  ? "Pricing & Offers"

                  : page === "home-content"
                    ? "Home Page Management"

                  : `${page.charAt(0).toUpperCase()}${page.slice(1)} Management`}
            </h2>
            <p>Welcome back, Admin 👋</p>
          </div>
          <div className="admin-top-actions">
            <label className="admin-search">
              <span aria-hidden="true">⌕</span>
              <input
                type="search"
                value={globalSearch}
                onChange={(event) => setGlobalSearch(event.target.value)}
                placeholder={page === "dashboard" ? "Search dashboard records..." : `Search ${page} by name, ID or details...`}
                aria-label={`Search ${page}`}
              />
            </label>
            <button
              className="admin-refresh"
              type="button"
              onClick={fetchDashboard}
              title="Refresh dashboard"
            >
              ↻
            </button>
          </div>
        </header>

        {error && (
          <div className="admin-error">
            <span>{error}</span>
            <button type="button" onClick={() => setError("")}>
              ✕
            </button>
          </div>
        )}

        {loading ? (
          <div className="admin-loading">Loading dashboard...</div>
        ) : (
          <>
            {page === "dashboard" && (
              <>
                <section className="admin-cards">
                  <div className="stat-card">
                    <div className="stat-icon stat-green">🛒</div>
                    <div>
                      <h4>Total Orders</h4>
                      <h2>{stats.totalOrders.toLocaleString("en-IN")}</h2>
                      <p>All customer orders</p>
                    </div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-icon stat-purple">📦</div>
                    <div>
                      <h4>Total Products</h4>
                      <h2>{stats.totalProducts.toLocaleString("en-IN")}</h2>
                      <p>Live products in store</p>
                    </div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-icon stat-blue">👥</div>
                    <div>
                      <h4>Total Customers</h4>
                      <h2>{stats.totalCustomers.toLocaleString("en-IN")}</h2>
                      <p>Registered customers</p>
                    </div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-icon stat-yellow">₹</div>
                    <div>
                      <h4>Total Revenue</h4>
                      <h2>{money(stats.totalRevenue)}</h2>
                      <p>Revenue from paid orders</p>
                    </div>
                  </div>
                </section>

                <section className="admin-grid2">
                  <div className="admin-card">
                    <div className="admin-card-heading">
                      <strong>Sales Overview</strong>

                      <select
                        aria-label="Sales period"
                        value={salesPeriod}
                        onChange={(e) => setSalesPeriod(e.target.value)}
                      >
                        <option value="week">This Week</option>
                        <option value="month">This Month</option>
                        <option value="year">This Year</option>
                      </select>
                    </div>

                    <div className="chart-wrap">
                      <svg
                        viewBox="0 0 500 160"
                        role="img"
                        aria-label="Sales revenue chart"
                      >
                        <defs>
                          <linearGradient
                            id="salesFill"
                            x1="0"
                            x2="0"
                            y1="0"
                            y2="1"
                          >
                            <stop
                              offset="0%"
                              stopColor="#22c55e"
                              stopOpacity=".22"
                            />
                            <stop
                              offset="100%"
                              stopColor="#22c55e"
                              stopOpacity="0"
                            />
                          </linearGradient>
                        </defs>

                        {[35, 75, 115, 150].map((y) => (
                          <line
                            key={y}
                            x1="0"
                            y1={y}
                            x2="500"
                            y2={y}
                            stroke="#edf1ed"
                            strokeDasharray="4 5"
                          />
                        ))}

                        {chartPoints.length > 1 && (
                          <>
                            <path d={chartArea} fill="url(#salesFill)" />
                            <polyline
                              points={chartLine}
                              fill="none"
                              stroke="#22c55e"
                              strokeWidth="3"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </>
                        )}

                        {chartPoints.map((point, index) => (
                          <circle
                            key={index}
                            cx={point.x}
                            cy={point.y}
                            r="4"
                            fill="#22c55e"
                          >
                            <title>
                              {point.label}: {money(point.revenue)}
                            </title>
                          </circle>
                        ))}
                      </svg>

                      <div className="chart-labels">
                        {chartPoints.length ? (
                          chartPoints
  .filter((point, index) => {
    const lastIndex = chartPoints.length - 1;
    return (
      index === 0 ||
      index === lastIndex ||
      index === Math.floor(lastIndex / 4) ||
      index === Math.floor(lastIndex / 2) ||
      index === Math.floor((lastIndex * 3) / 4)
    );
  })
  .map((point, index) => (
    <span key={`${point.label}-${index}`}>{point.label}</span>
  ))
                        ) : (
                          <span>No paid sales in this period</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="admin-card">
                    <div className="admin-card-heading">
                      <strong>Orders by Status</strong>
                    </div>

                    <div className="orders-donut">
                      <div className="donut-chart" style={donutStyle}>
                        <div className="donut-hole">
                          <strong>{donutTotal}</strong>
                          <span>Total Orders</span>
                        </div>
                      </div>

                      <div className="donut-legend">
                        <span>
                          <i className="legend-completed" />
                          Completed ({completedCount})
                        </span>

                        <span>
                          <i className="legend-processing" />
                          Processing ({processingCount})
                        </span>

                        <span>
                          <i className="legend-pending" />
                          Pending ({pendingCount})
                        </span>

                        {otherCount > 0 && (
                          <span>
                            <i style={{ background: "#94a3b8" }} />
                            Other ({otherCount})
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </section>

                <section className="admin-grid3">
                  <div className="admin-card">
                    <div className="admin-card-heading">
                      <strong>Recent Orders</strong>
                      <button type="button" onClick={() => setPage("orders")}>
                        View All →
                      </button>
                    </div>
                    <div className="table-responsive">
                      <table className="recent-table">
                        <thead>
                          <tr>
                            <th>Order ID</th>
                            <th>Customer</th>
                            <th>Amount</th>
                            <th>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredRecentOrders.length ? (
                            filteredRecentOrders.slice(0, 5).map((order) => (
                              <tr key={order.id}>
                                <td className="order-id">#{order.id}</td>
                                <td>{order.customer_name || "Customer"}</td>
                                <td>{money(order.total_amount)}</td>
                                <td>
                                  <span
                                    className={`status ${String(order.status || "Pending").toLowerCase()}`}
                                  >
                                    {order.status || "Pending"}
                                  </span>
                                </td>
                              </tr>
                            ))
                          ) : (
                            <tr>
                              <td colSpan="4" className="empty-cell">
                                {searchQuery ? "No matching orders found." : "No orders found."}
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="admin-card">
                    <div className="admin-card-heading">
                      <strong>Top Selling Products</strong>
                    </div>
                    <div className="top-products">
                      {filteredTopProducts.length ? (
                        filteredTopProducts.slice(0, 4).map((product, index) => (
                          <div
                            className="top-product"
                            key={product.id || index}
                          >
                            {getImageUrl(product) ? (
                              <img
                                src={getImageUrl(product)}
                                alt={product.name}
                              />
                            ) : (
                              <span className="top-product-placeholder">
                                🍎
                              </span>
                            )}
                            <div className="top-product-info">
                              <strong>{product.name}</strong>
                              <small>
                                {product.total_sold || 0} units sold
                              </small>
                            </div>
                            <div className="progress">
                              <div
                                style={{
                                  width: `${Math.max(12, 90 - index * 16)}%`,
                                }}
                              />
                            </div>
                          </div>
                        ))
                      ) : (
                        <p className="empty-note">{searchQuery ? "No matching products found." : "No products available yet."}</p>
                      )}
                    </div>
                  </div>

                  <div className="admin-card">
                    <div className="admin-card-heading">
                      <strong>Quick Actions</strong>
                    </div>
                    <div className="quick-grid">
                      <button
                        className="quick-btn green"
                        type="button"
                        onClick={() => {
                          setProductToEdit(null);
                          setShowAdd(true);
                        }}
                      >
                        <span>＋</span>Add Product
                      </button>
                      <button
                        className="quick-btn purple"
                        type="button"
                        onClick={() => setPage("categories")}
                      >
                        <span>▦</span>Add Category
                      </button>
                      <button
                        className="quick-btn orange"
                        type="button"
                        onClick={() => setPage("products")}
                      >
                        <span>◇</span>Manage Products
                      </button>
                      <button
                        className="quick-btn blue"
                        type="button"
                        onClick={() => setPage("reports")}
                      >
                        <span>▤</span>View Reports
                      </button>
                    </div>
                  </div>
                </section>
              </>
            )}

            {page === "products" && (
              <section className="admin-card products-card">
                <div className="prod-header">
                  <div>
                    <h2>Product Management</h2>
                    <p>Manage your store products here.</p>
                  </div>
                  <button
                    className="add-product-btn"
                    type="button"
                    onClick={() => {
                      setProductToEdit(null);
                      setShowAdd(true);
                    }}
                  >
                    ＋ Add Product
                  </button>
                </div>
                <div className="prod-stats">
                  <div className="prod-stat">
                    <span>📦</span>
                    <div>
                      <small>Total Products</small>
                      <strong>{products.length}</strong>
                    </div>
                  </div>
                  <div className="prod-stat">
                    <span>🟢</span>
                    <div>
                      <small>In Stock</small>
                      <strong>
                        {products.filter((p) => Number(p.stock) > 0).length}
                      </strong>
                    </div>
                  </div>
                </div>
                <div className="table-responsive">
                  <table className="recent-table product-table">
                    <thead>
                      <tr>
                        <th>Product</th>
                        <th>Category</th>
                        <th>Price</th>
                        <th>Stock</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredProducts.length ? (
                        filteredProducts.map((product) => (
                          <tr key={product.id}>
                            <td>
                              <div className="product-cell">
                                {getImageUrl(product) ? (
                                  <img
                                    src={getImageUrl(product)}
                                    alt={product.name}
                                  />
                                ) : (
                                  <span className="product-placeholder">
                                    🍎
                                  </span>
                                )}
                                <strong>{product.name}</strong>
                              </div>
                            </td>
                            <td>{product.category || "Uncategorized"}</td>
                            <td>{money(product.price)}</td>
                            <td>
  <button
    type="button"
    className={`stock-toggle ${
      Number(product.is_active) === 1
        ? "active"
        : "inactive"
    }`}
    onClick={() => handleToggleProductStatus(product)}
  >
    {Number(product.is_active) === 1
      ? "Active"
      : "Inactive"}
  </button>
</td>
                            <td>
                              <button
                                type="button"
                                className="edit-category-btn"
                                onClick={() => {
                                  setProductToEdit(product);
                                  setShowAdd(true);
                                }}
                              >
                                Edit
                              </button>
                              <button
                                className="delete-product-btn"
                                type="button"
                                onClick={() => handleDeleteProduct(product.id)}
                              >
                                Delete
                              </button>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan="5" className="empty-cell">
                            {searchQuery ? "No matching products found." : "No products found. Add your first product."}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {page === "orders" && <AdminOrders searchTerm={globalSearch} />}

            



{page === "categories" && (
  <section className="admin-card products-card">
    <div className="prod-header">
      <div>
        <h2>Category Management</h2>
        <p>Organize and manage your store categories.</p>
      </div>

      <button
        className="add-product-btn"
        type="button"
        onClick={() => {
          setCategoryToEdit(null);
          setShowCategoryModal(true);
        }}
      >
        ＋ Add Category
      </button>
    </div>

    <div className="prod-stats">
      <div className="prod-stat">
        <span>📂</span>
        <div>
          <small>Total Categories</small>
          <strong>{categories.length}</strong>
        </div>
      </div>

      <div className="prod-stat">
        <span>📦</span>
        <div>
          <small>Total Products</small>
          <strong>
            {categories.reduce(
              (total, category) =>
                total + Number(category.product_count || 0),
              0
            )}
          </strong>
        </div>
      </div>
    </div>

    {error && <p className="error-message">{error}</p>}

    <div className="table-responsive">
      <table className="recent-table product-table">
        <thead>
          <tr>
            <th>Image</th>
            <th>Category Name</th>
            <th>Description</th>
            <th>Products</th>
            <th>Created Date</th>
            <th>Actions</th>
          </tr>
        </thead>

        <tbody>
          {categoryLoading ? (
            <tr>
              <td colSpan="6" className="empty-cell">
                Loading categories...
              </td>
            </tr>
          ) : filteredCategories.length > 0 ? (
            filteredCategories.map((category) => (
              <tr key={category.id}>
                <td>
                  {category.image_path ? (
                    <img
                      src={getImageUrl({ image_path: category.image_path })}
                      alt={category.name}
                      style={{
                        width: 52,
                        height: 52,
                        objectFit: "cover",
                        borderRadius: 10,
                      }}
                    />
                  ) : (
                    <span className="product-placeholder">📂</span>
                  )}
                </td>
                <td>
                  <strong>{category.name}</strong>
                </td>

                <td>
                  {category.description || "—"}
                </td>

                <td>
                  {category.product_count || 0}
                </td>

                <td>
                  {category.created_at
                    ? new Date(category.created_at).toLocaleDateString()
                    : "—"}
                </td>

                <td>
                  <button
  className="edit-category-btn"
  onClick={() => {
    setCategoryToEdit(category);
    setShowCategoryModal(true);
  }}
>
  Edit
</button>

                  <button
                    className="delete-product-btn"
                    type="button"
                    onClick={() => handleDeleteCategory(category.id)}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan="6" className="empty-cell">
                {searchQuery ? "No matching categories found." : "No categories found. Add your first category."}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  </section>
)}

{page === "customers" && (
  <section className="admin-card products-card">
    <div className="prod-header">
      <div>
        <h2>Customer Management</h2>
        <p>View and manage your registered customers.</p>
      </div>
      <button
        className="add-product-btn"
        type="button"
        onClick={fetchCustomers}
        disabled={customerLoading}
      >
        {customerLoading ? "Refreshing..." : "↻ Refresh"}
      </button>
    </div>

    <div className="prod-stats">
      <div className="prod-stat">
        <span>👥</span>
        <div>
          <small>Total Customers</small>
          <strong>{customers.length.toLocaleString("en-IN")}</strong>
        </div>
      </div>
      <div className="prod-stat">
        <span>🆕</span>
        <div>
          <small>Joined This Month</small>
          <strong>{customers.filter((customer) => {
            if (!customer.created_at) return false;
            const joined = new Date(customer.created_at);
            const now = new Date();
            return joined.getMonth() === now.getMonth() &&
              joined.getFullYear() === now.getFullYear();
          }).length.toLocaleString("en-IN")}</strong>
        </div>
      </div>
    </div>

    <div className="table-responsive">
      <table className="recent-table product-table">
        <thead>
          <tr>
            <th>Customer</th>
            <th>Email</th>
            <th>Phone</th>
            <th>Registered Date</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {customerLoading ? (
            <tr>
              <td colSpan="5" className="empty-cell">Loading customers...</td>
            </tr>
          ) : filteredCustomers.length > 0 ? (
            filteredCustomers.map((customer) => (
              <tr key={customer.id}>
                <td>
                  <strong>{`${customer.first_name || ""} ${customer.last_name || ""}`.trim() || "Customer"}</strong>
                  <small className="customer-id-label"> ID: #{customer.id}</small>
                </td>
                <td>{customer.email || "—"}</td>
                <td>{customer.phone || "—"}</td>
                <td>{customer.created_at ? new Date(customer.created_at).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—"}</td>
                <td>
                  <button
                    type="button"
                    className="edit-category-btn"
                    onClick={() => setSelectedCustomer(customer)}
                  >
                    View Details
                  </button>
                </td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan="5" className="empty-cell">
                {searchQuery ? "No matching customers found." : "No customers found."}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>

    {selectedCustomer && (
      <div className="customer-detail-overlay" onMouseDown={(event) => {
        if (event.target === event.currentTarget) setSelectedCustomer(null);
      }}>
        <div className="customer-detail-panel" role="dialog" aria-modal="true" aria-labelledby="customer-detail-title">
          <div className="customer-detail-header">
            <div>
              <h3 id="customer-detail-title">Customer Details</h3>
              <p>Customer ID: #{selectedCustomer.id}</p>
            </div>
            <button type="button" onClick={() => setSelectedCustomer(null)} aria-label="Close">×</button>
          </div>
          <div className="customer-profile-summary">
            <div className="customer-detail-avatar">{(selectedCustomer.first_name || "C").charAt(0).toUpperCase()}</div>
            <h3 className="customer-detail-name">{`${selectedCustomer.first_name || ""} ${selectedCustomer.last_name || ""}`.trim() || "Customer"}</h3>
          </div>
          <div className="customer-detail-list">
            <div><span>Email address</span><strong>{selectedCustomer.email || "—"}</strong></div>
            <div><span>Phone number</span><strong>{selectedCustomer.phone || "—"}</strong></div>
            <div><span>Registration date</span><strong>{selectedCustomer.created_at ? new Date(selectedCustomer.created_at).toLocaleString("en-IN") : "—"}</strong></div>
          </div>
          <div className="customer-detail-footer">
            <button type="button" onClick={() => setSelectedCustomer(null)}>Close</button>
          </div>
        </div>
      </div>
    )}
  </section>
)}

{page === "riders" && <RiderManagement />}

            {page === "pricing" && <PricingManagement />}


            {page === "home-content" && <HomePageManagement />}


{["reports", "settings"].includes(page) && (
  <section className="admin-card module-placeholder">
    <h3>{page.charAt(0).toUpperCase() + page.slice(1)} Management</h3>
    <p>This section is ready for its module integration.</p>

  </section>
)}
          </>
        )}
      </main>

      {showAdd && (
        <AddProductModal
          productToEdit={productToEdit}
          onClose={() => {
            setShowAdd(false);
            setProductToEdit(null);
          }}
          onProductAdded={async () => {
            await fetchDashboard();
          }}
        />
      )}

      {showCategoryModal && (
  <AddCategoryModal
    categoryToEdit={categoryToEdit}
    onClose={() => {
      setShowCategoryModal(false);
      setCategoryToEdit(null);
    }}
    onCategoryAdded={fetchCategories}
  />
)}
    </div>
  );
}

export default AdminDashboard;
