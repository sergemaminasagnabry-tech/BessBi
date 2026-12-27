/* ==========================================================================
   BessBi — Connecteur Supabase (BessBi-db)
   Utilise uniquement la clé publique (publishable) protégée par RLS.
   Aucune clé secrète / service_role n'est présente dans ce fichier.
   ========================================================================== */
(() => {
  "use strict";

  const SUPABASE_URL = "https://hwjcjklurnjtaqpcotci.supabase.co";
  const SUPABASE_KEY = "sb_publishable_jeC4qw_atxJ7qU52CU9TZw_tvAmLWof";
  const SESSION_KEY = "bessbi_sb_session_v1";

  const readSession = () => {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  };

  const writeSession = (session) => {
    try {
      if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
      else localStorage.removeItem(SESSION_KEY);
    } catch {
      /* stockage plein ou bloqué */
    }
  };

  const authHeaders = (accessToken) => {
    const headers = {
      apikey: SUPABASE_KEY,
      "Content-Type": "application/json"
    };
    if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
    return headers;
  };

  const request = async (path, options = {}) => {
    const session = readSession();
    const token = options.token || (session && session.access_token) || null;
    const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), 15000) : null;
    let res;
    try {
      res = await fetch(`${SUPABASE_URL}${path}`, {
        method: options.method || "GET",
        headers: {
          ...authHeaders(token),
          ...(options.headers || {})
        },
        body: options.body ? JSON.stringify(options.body) : undefined,
        signal: controller ? controller.signal : undefined
      });
    } finally {
      if (timer) clearTimeout(timer);
    }

    const text = await res.text();
    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = text;
    }

    if (!res.ok) {
      const msg = (data && (data.msg || data.message || data.error_description || data.error)) || `HTTP ${res.status}`;
      const err = new Error(String(msg).slice(0, 200));
      err.status = res.status;
      throw err;
    }
    return data;
  };

  const BessBiDB = {
    url: SUPABASE_URL,
    isConfigured: Boolean(SUPABASE_URL && SUPABASE_KEY),

    getSession: () => readSession(),

    async signUp({ email, password, full_name, phone, region }) {
      const data = await request("/auth/v1/signup", {
        method: "POST",
        body: {
          email: String(email || "").trim().toLowerCase(),
          password: String(password || ""),
          data: {
            full_name: String(full_name || "").trim(),
            phone: String(phone || "").trim(),
            region: String(region || "Saint-Louis").trim()
          }
        }
      });
      if (data && data.access_token) {
        writeSession({
          access_token: data.access_token,
          refresh_token: data.refresh_token || "",
          user: data.user || null,
          saved_at: Date.now()
        });
      }
      return data;
    },

    async signIn({ email, password }) {
      const data = await request("/auth/v1/token?grant_type=password", {
        method: "POST",
        body: {
          email: String(email || "").trim().toLowerCase(),
          password: String(password || "")
        }
      });
      if (data && data.access_token) {
        writeSession({
          access_token: data.access_token,
          refresh_token: data.refresh_token || "",
          user: data.user || null,
          saved_at: Date.now()
        });
      }
      return data;
    },

    async signOut() {
      const session = readSession();
      if (session && session.access_token) {
        try {
          await request("/auth/v1/logout", { method: "POST" });
        } catch {
          /* ignore network/expired token on logout */
        }
      }
      writeSession(null);
    },

    async getProfile() {
      const session = readSession();
      if (!session || !session.user || !session.user.id) return null;
      const rows = await request(
        `/rest/v1/profiles?id=eq.${encodeURIComponent(session.user.id)}&select=id,full_name,phone,email,region,address,role,created_at`
      );
      return Array.isArray(rows) && rows[0] ? rows[0] : null;
    },

    async getProducts() {
      return request(
        "/rest/v1/products?is_published=eq.true&select=id,name,category,price,old_price,stock,image_url,description,base_rating,base_review_count&order=id.asc"
      );
    },

    async getProductRatingStats(productId) {
      const q = productId
        ? `?product_id=eq.${encodeURIComponent(productId)}`
        : "";
      return request(`/rest/v1/product_rating_stats${q}`);
    },

    async getProductReviews(productId) {
      return request(
        `/rest/v1/product_reviews?product_id=eq.${encodeURIComponent(productId)}&select=id,product_id,rating,comment,verified_purchase,created_at&order=created_at.desc`
      );
    },

    async submitReview({ product_id, rating, comment }) {
      const session = readSession();
      if (!session || !session.user || !session.user.id) {
        throw new Error("Connecte-toi avec ton compte BessBi pour laisser un avis.");
      }
      const rows = await request("/rest/v1/product_reviews", {
        method: "POST",
        headers: { Prefer: "return=representation" },
        body: {
          product_id: Number(product_id),
          user_id: session.user.id,
          rating: Number(rating),
          comment: String(comment || "").trim()
        }
      });
      return Array.isArray(rows) && rows[0] ? rows[0] : rows;
    },

    async createOrder({ customer_name, customer_phone, region, address, delivery_mode, payment_method, promo_code, subtotal, discount, delivery_fee, total, notes, items }) {
      const session = readSession();
      if (!session || !session.user || !session.user.id) {
        throw new Error("Connecte-toi avant de passer commande.");
      }
      const insertedOrders = await request("/rest/v1/orders", {
        method: "POST",
        headers: { Prefer: "return=representation" },
        body: {
          user_id: session.user.id,
          customer_name: String(customer_name || "").trim(),
          customer_phone: String(customer_phone || "").trim(),
          region: String(region || "Saint-Louis").trim(),
          address: String(address || "").trim(),
          delivery_mode: String(delivery_mode || "standard"),
          payment_method: String(payment_method || "Wave"),
          promo_code: promo_code || null,
          subtotal: Math.round(Number(subtotal) || 0),
          discount: Math.round(Number(discount) || 0),
          delivery_fee: Math.round(Number(delivery_fee) || 0),
          total: Math.round(Number(total) || 0),
          notes: String(notes || "").trim()
        }
      });
      const order = Array.isArray(insertedOrders) ? insertedOrders[0] : insertedOrders;
      if (!order || !order.id) throw new Error("Impossible de créer la commande.");

      if (Array.isArray(items) && items.length > 0) {
        const orderItems = items.map((it) => ({
          order_id: order.id,
          product_id: it.product_id ? Number(it.product_id) : null,
          product_name: String(it.product_name || "Article BessBi"),
          product_image_url: it.product_image_url || null,
          size: it.size || null,
          color: it.color || null,
          quantity: Math.max(1, Math.round(Number(it.quantity) || 1)),
          unit_price: Math.max(0, Math.round(Number(it.unit_price) || 0))
        }));
        await request("/rest/v1/order_items", {
          method: "POST",
          body: orderItems
        });
      }
      return order;
    },

    async getMyOrders() {
      const session = readSession();
      if (!session || !session.user || !session.user.id) return [];
      return request(
        `/rest/v1/orders?user_id=eq.${encodeURIComponent(session.user.id)}&select=id,tracking_ref,status,total,subtotal,delivery_fee,region,payment_method,created_at,order_items(product_id,product_name,quantity,unit_price,size,color),order_status_history(status,created_at)&order=created_at.desc`
      );
    }
  };

  window.BessBiDB = BessBiDB;
})();
