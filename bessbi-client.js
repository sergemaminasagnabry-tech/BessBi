/* ==========================================================================
   BessBi — Compte Client, Suivi de Colis & Avis Vérifiés + Pourcentage ★
   Stockage local navigateur (localStorage). Prêt pour branchement backend
   (Firebase / Supabase) si vous voulez synchroniser entre plusieurs appareils.
   ========================================================================== */
(() => {
  "use strict";

  const KEYS = {
    users: "bessbi_users_v1",
    session: "bessbi_session_v1",
    orders: "bessbi_orders_v1",
    reviews: "bessbi_product_reviews_v2",
    catalog: "bessbi_catalog_v15",
    cart: "bessbi_cart_v1"
  };

  const STATUS_STEPS = [
    { id: "enregistree", label: "Enregistrée" },
    { id: "confirmee", label: "Confirmée" },
    { id: "en_livraison", label: "En livraison" },
    { id: "livree", label: "Livrée" }
  ];

  const REGIONS_LIST = [
    "Saint-Louis", "Dakar", "Thiès", "Diourbel", "Louga", "Kaolack", "Fatick",
    "Kaffrine", "Ziguinchor", "Sédhiou", "Kolda", "Tambacounda", "Kédougou", "Matam"
  ];

  const WA_NUMBER = "221765831606";

  const esc = (v) =>
    String(v ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");

  const readJSON = (key, fallback) => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  };

  const writeJSON = (key, value) => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* stockage plein ou bloqué */
    }
  };

  const formatFCFA = (n) => `${Math.round(Number(n) || 0).toLocaleString("fr-FR")} FCFA`;

  const formatDate = (ts) => {
    try {
      return new Date(ts).toLocaleDateString("fr-FR", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
      });
    } catch {
      return "";
    }
  };

  const starsText = (rating) => {
    const r = Math.max(0, Math.min(5, Math.round(Number(rating) || 0)));
    return "★".repeat(r) + "☆".repeat(5 - r);
  };

  // Hachage SHA-256 côté client pour ne jamais stocker de mot de passe en clair
  const hashPassword = async (password, salt) => {
    const text = `bessbi:${salt}:${password}`;
    if (window.crypto && crypto.subtle) {
      const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
      return Array.from(new Uint8Array(buf))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
    }
    // Fallback simple si WebCrypto indisponible (ex: file://)
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return `fnv-${(h >>> 0).toString(16)}`;
  };

  const getUsers = () => readJSON(KEYS.users, []);
  const saveUsers = (list) => writeJSON(KEYS.users, list);
  const getOrders = () => readJSON(KEYS.orders, []);
  const saveOrders = (list) => writeJSON(KEYS.orders, list);
  const getAllReviews = () => readJSON(KEYS.reviews, {});
  const saveAllReviews = (obj) => writeJSON(KEYS.reviews, obj);

  const getCurrentUser = () => {
    const session = readJSON(KEYS.session, null);
    if (!session || !session.id) return null;
    return getUsers().find((u) => u.id === session.id) || null;
  };

  const setCurrentUser = (user) => {
    if (user) writeJSON(KEYS.session, { id: user.id, at: Date.now() });
    else localStorage.removeItem(KEYS.session);
  };

  const getCatalog = () => readJSON(KEYS.catalog, []);
  const findProductByTitle = (title) => {
    const t = String(title || "").trim().toLowerCase();
    return getCatalog().find((p) => String(p.title || "").trim().toLowerCase() === t) || null;
  };
  const findProductById = (id) => getCatalog().find((p) => Number(p.id) === Number(id)) || null;

  const getImageUrl = (prod) => {
    const raw = prod?.images?.[0] || (prod ? `images/${prod.category}/${String(prod.sku || "").toLowerCase()}.jpg` : "");
    try {
      return new URL(raw, window.location.href).href;
    } catch {
      return raw;
    }
  };

  const showNoticeToast = (msg, type = "info") => {
    const wrap = document.getElementById("toast-container");
    if (!wrap) return;
    const el = document.createElement("div");
    el.className = `toast ${type}`;
    el.textContent = msg;
    wrap.appendChild(el);
    setTimeout(() => {
      el.style.opacity = "0";
      setTimeout(() => el.remove(), 260);
    }, 3200);
  };

  // Distribution réaliste de base alignée sur la note du produit + fusion des vrais avis clients
  const computeStarStats = (prod, productReviews) => {
    const baseTotal = Math.max(0, Number(prod?.reviews) || 0);
    const baseRating = Math.max(1, Math.min(5, Number(prod?.rating) || 4.8));

    const counts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };

    if (baseTotal > 0) {
      let weights;
      if (baseRating >= 4.85) weights = [0.88, 0.10, 0.02, 0, 0];
      else if (baseRating >= 4.65) weights = [0.74, 0.19, 0.05, 0.01, 0.01];
      else if (baseRating >= 4.3) weights = [0.58, 0.25, 0.11, 0.04, 0.02];
      else weights = [0.42, 0.28, 0.16, 0.09, 0.05];

      const stars = [5, 4, 3, 2, 1];
      let allocated = 0;
      stars.forEach((st, i) => {
        const c = Math.round(baseTotal * weights[i]);
        counts[st] = c;
        allocated += c;
      });
      counts[5] = Math.max(0, counts[5] + (baseTotal - allocated));
    }

    (productReviews || []).forEach((r) => {
      const st = Math.max(1, Math.min(5, Math.round(Number(r.rating) || 5)));
      counts[st] += 1;
    });

    const total = counts[5] + counts[4] + counts[3] + counts[2] + counts[1];
    const sum = counts[5] * 5 + counts[4] * 4 + counts[3] * 3 + counts[2] * 2 + counts[1] * 1;
    const avg = total > 0 ? sum / total : 5;
    const pct = {
      5: total ? Math.round((counts[5] / total) * 100) : 0,
      4: total ? Math.round((counts[4] / total) * 100) : 0,
      3: total ? Math.round((counts[3] / total) * 100) : 0,
      2: total ? Math.round((counts[2] / total) * 100) : 0,
      1: total ? Math.round((counts[1] / total) * 100) : 0
    };
    return { counts, pct, total, avg };
  };

  const userHasOrderedProduct = (user, productId) => {
    if (!user) return false;
    const pid = Number(productId);
    return getOrders().some(
      (o) => o.userId === user.id && Number(o.statusIdx) >= 3 && (o.items || []).some((it) => Number(it.id) === pid)
    );
  };

  // Remplit automatiquement les champs client du panier quand connecté
  const syncCheckoutFieldsFromUser = () => {
    const user = getCurrentUser();
    if (!user) return;
    const nameEl = document.getElementById("cart-customer-name");
    const phoneEl = document.getElementById("cart-customer-phone");
    const regionEl = document.getElementById("cart-region");
    if (nameEl && !nameEl.value.trim()) nameEl.value = user.name || "";
    if (phoneEl && !phoneEl.value.trim()) phoneEl.value = user.phone || "";
    if (regionEl && user.region) regionEl.value = user.region;
    nameEl?.dispatchEvent(new Event("input", { bubbles: true }));
    phoneEl?.dispatchEvent(new Event("input", { bubbles: true }));
  };

  const updateAccountButtons = () => {
    const user = getCurrentUser();
    const btn = document.getElementById("account-toggle-btn");
    if (btn) {
      btn.classList.toggle("is-logged", Boolean(user));
      const shortName = user ? String(user.name || "Compte").split(/\s+/)[0].slice(0, 12) : "Compte";
      btn.innerHTML = user
        ? `<span class="account-dot" aria-hidden="true"></span><span class="btn-label hide-sm">${esc(shortName)}</span><span aria-hidden="true">👤</span>`
        : `<span aria-hidden="true">👤</span><span class="btn-label hide-sm">Compte</span>`;
    }

    const mobBtn = document.getElementById("mob-account-btn");
    if (mobBtn) {
      const lbl = mobBtn.querySelector("small");
      if (lbl) lbl.textContent = user ? "Suivi" : "Compte";
    }

    const hint = document.getElementById("cart-login-hint");
    if (hint) {
      if (user) {
        hint.classList.add("hidden");
      } else {
        hint.classList.remove("hidden");
      }
    }
  };

  // Injecte le bouton Compte dans le header, la nav mobile et la modale Compte/Suivi
  let activeModalTab = "login"; // login | register | orders | profile
  let activeNotice = "";
  let pendingOrderAction = null;
  let trackFilterRef = "";
  let selectedReviewRating = 5;

  const injectUI = () => {
    // 1. Bouton header
    const actions = document.querySelector(".header-actions");
    if (actions && !document.getElementById("account-toggle-btn")) {
      const btn = document.createElement("button");
      btn.id = "account-toggle-btn";
      btn.type = "button";
      btn.className = "account-pill-btn";
      btn.setAttribute("aria-label", "Ouvrir mon compte et suivre mes commandes");
      btn.addEventListener("click", () => openAccountModal());
      actions.insertBefore(btn, actions.firstChild);
    }

    // 2. Bouton barre mobile
    const mobNav = document.getElementById("mobile-bottom-nav");
    if (mobNav && !document.getElementById("mob-account-btn")) {
      const mobBtn = document.createElement("button");
      mobBtn.id = "mob-account-btn";
      mobBtn.type = "button";
      mobBtn.className = "mob-tab";
      mobBtn.innerHTML = `<span>👤</span><small>Compte</small>`;
      mobBtn.addEventListener("click", () => openAccountModal());
      const waLink = mobNav.querySelector(".mob-tab.wa");
      if (waLink) mobNav.insertBefore(mobBtn, waLink);
      else mobNav.appendChild(mobBtn);
    }

    // 3. Rappel connexion dans le panier
    const checkoutBtn = document.getElementById("checkout-wa-btn");
    if (checkoutBtn && !document.getElementById("cart-login-hint")) {
      const hint = document.createElement("div");
      hint.id = "cart-login-hint";
      hint.className = "cart-login-hint hidden";
      hint.innerHTML = `
        <span>Connecte-toi avant de commander pour suivre ton colis.</span>
        <button type="button" class="btn-outline-sm" id="cart-open-login-btn">Me connecter</button>
      `;
      checkoutBtn.parentElement.insertBefore(hint, checkoutBtn);
      hint.querySelector("#cart-open-login-btn")?.addEventListener("click", () => {
        activeNotice = "Crée ton compte ou connecte-toi pour valider ta commande et suivre ton colis.";
        openAccountModal("login");
      });
    }

    // 4. Modale Compte & Suivi de colis
    if (!document.getElementById("account-modal")) {
      const modal = document.createElement("div");
      modal.id = "account-modal";
      modal.className = "modal hidden";
      modal.setAttribute("role", "dialog");
      modal.setAttribute("aria-modal", "true");
      modal.setAttribute("aria-labelledby", "account-modal-title");
      modal.innerHTML = `
        <div class="modal-backdrop" id="account-modal-backdrop"></div>
        <div class="modal-dialog account-modal-dialog">
          <button type="button" class="modal-close" id="account-modal-close" aria-label="Fermer">✕</button>
          <div id="account-modal-body"></div>
        </div>
      `;
      document.body.appendChild(modal);
      modal.querySelector("#account-modal-backdrop")?.addEventListener("click", closeAccountModal);
      modal.querySelector("#account-modal-close")?.addEventListener("click", closeAccountModal);
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && !modal.classList.contains("hidden")) closeAccountModal();
      });
    }

    updateAccountButtons();
  };

  const openAccountModal = (preferredTab) => {
    const modal = document.getElementById("account-modal");
    if (!modal) return;
    const user = getCurrentUser();
    if (user) activeModalTab = preferredTab === "profile" ? "profile" : "orders";
    else activeModalTab = preferredTab === "register" ? "register" : "login";
    renderAccountModal();
    modal.classList.remove("hidden");
    document.body.style.overflow = "hidden";
  };

  const closeAccountModal = () => {
    const modal = document.getElementById("account-modal");
    if (!modal) return;
    modal.classList.add("hidden");
    document.body.style.overflow = "";
    activeNotice = "";
  };

  const renderAccountModal = () => {
    const body = document.getElementById("account-modal-body");
    if (!body) return;
    const user = getCurrentUser();

    if (!user) {
      const regionOpts = REGIONS_LIST.map((r) => `<option value="${esc(r)}">${esc(r)}</option>`).join("");
      body.innerHTML = `
        <div class="account-head">
          <h2 id="account-modal-title">${activeModalTab === "register" ? "Créer un compte BessBi" : "Connexion client"}</h2>
          <p>Nécessaire pour commander, suivre ton colis et laisser un avis vérifié sur tes articles.</p>
        </div>
        ${activeNotice ? `<div class="account-notice">${esc(activeNotice)}</div>` : ""}
        <div class="acc-tabs">
          <button type="button" class="acc-tab ${activeModalTab === "login" ? "active" : ""}" data-acc-tab="login">Connexion</button>
          <button type="button" class="acc-tab ${activeModalTab === "register" ? "active" : ""}" data-acc-tab="register">Créer un compte</button>
        </div>
        ${
          activeModalTab === "login"
            ? `
            <form id="acc-login-form" class="acc-form">
              <div class="acc-field">
                <label for="acc-login-id">Téléphone ou e-mail</label>
                <input id="acc-login-id" type="text" placeholder="Ex : 77 000 00 00 ou nom@gmail.com" required />
              </div>
              <div class="acc-field">
                <label for="acc-login-pass">Mot de passe</label>
                <input id="acc-login-pass" type="password" placeholder="Ton mot de passe" required />
              </div>
              <p id="acc-form-error" class="acc-error hidden"></p>
              <button type="submit" class="btn-primary btn-lg">Se connecter</button>
            </form>
            `
            : `
            <form id="acc-register-form" class="acc-form">
              <div class="acc-field">
                <label for="acc-reg-name">Nom complet</label>
                <input id="acc-reg-name" type="text" placeholder="Prénom & Nom" required />
              </div>
              <div class="acc-form-row">
                <div class="acc-field">
                  <label for="acc-reg-phone">Téléphone WhatsApp</label>
                  <input id="acc-reg-phone" type="tel" placeholder="77 000 00 00" required />
                </div>
                <div class="acc-field">
                  <label for="acc-reg-region">Région</label>
                  <select id="acc-reg-region">${regionOpts}</select>
                </div>
              </div>
              <div class="acc-field">
                <label for="acc-reg-email">E-mail (optionnel)</label>
                <input id="acc-reg-email" type="email" placeholder="nom@gmail.com" />
              </div>
              <div class="acc-field">
                <label for="acc-reg-pass">Mot de passe (min. 6 caractères)</label>
                <input id="acc-reg-pass" type="password" minlength="6" placeholder="••••••" required />
              </div>
              <p id="acc-form-error" class="acc-error hidden"></p>
              <button type="submit" class="btn-primary btn-lg">Créer mon compte</button>
            </form>
            `
        }
        <p class="account-local-note">ℹ️ Ton compte et ton suivi de colis sont enregistrés sur ce navigateur (site statique sans serveur).</p>
      `;

      body.querySelectorAll("[data-acc-tab]").forEach((t) => {
        t.addEventListener("click", () => {
          activeModalTab = t.dataset.accTab;
          renderAccountModal();
        });
      });

      body.querySelector("#acc-login-form")?.addEventListener("submit", handleLoginSubmit);
      body.querySelector("#acc-register-form")?.addEventListener("submit", handleRegisterSubmit);
      return;
    }

    // Utilisateur connecté
    const allUserOrders = getOrders()
      .filter((o) => o.userId === user.id)
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

    const filteredOrders = trackFilterRef
      ? allUserOrders.filter((o) => o.ref.toUpperCase().includes(trackFilterRef.toUpperCase()))
      : allUserOrders;

    body.innerHTML = `
      <div class="account-head">
        <h2 id="account-modal-title">Mon espace client</h2>
        <p>Suis tes colis, consulte ton historique et évalue tes articles commandés.</p>
      </div>
      <div class="profile-card">
        <div class="profile-meta">
          <strong>${esc(user.name)}</strong>
          <span>📞 ${esc(user.phone)}${user.email ? ` • ${esc(user.email)}` : ""} • ${esc(user.region || "Saint-Louis")}</span>
        </div>
        <button type="button" class="btn-outline-sm" id="acc-logout-btn">Déconnexion</button>
      </div>

      <div class="acc-tabs">
        <button type="button" class="acc-tab ${activeModalTab === "orders" ? "active" : ""}" data-acc-tab="orders">Mes commandes &amp; Suivi (${allUserOrders.length})</button>
        <button type="button" class="acc-tab ${activeModalTab === "profile" ? "active" : ""}" data-acc-tab="profile">Mes infos</button>
      </div>

      ${
        activeModalTab === "profile"
          ? `
          <form id="acc-profile-form" class="acc-form">
            <div class="acc-field">
              <label for="acc-prof-name">Nom complet</label>
              <input id="acc-prof-name" type="text" value="${esc(user.name)}" required />
            </div>
            <div class="acc-form-row">
              <div class="acc-field">
                <label for="acc-prof-phone">Téléphone</label>
                <input id="acc-prof-phone" type="tel" value="${esc(user.phone)}" required />
              </div>
              <div class="acc-field">
                <label for="acc-prof-region">Région</label>
                <select id="acc-prof-region">
                  ${REGIONS_LIST.map((r) => `<option value="${esc(r)}" ${r === user.region ? "selected" : ""}>${esc(r)}</option>`).join("")}
                </select>
              </div>
            </div>
            <div class="acc-field">
              <label for="acc-prof-email">E-mail</label>
              <input id="acc-prof-email" type="email" value="${esc(user.email || "")}" />
            </div>
            <button type="submit" class="btn-primary">Enregistrer mes informations</button>
          </form>
          `
          : `
          <div class="track-search-row">
            <input id="track-ref-input" type="text" placeholder="Rechercher un n° de colis (ex : BB-1001)" value="${esc(trackFilterRef)}" />
            <button type="button" class="btn-dark-sm" id="track-ref-btn">Suivre</button>
            <button type="button" class="btn-outline-sm" id="track-refresh-btn" title="Actualiser le suivi depuis le serveur">↻</button>
          </div>
          ${
            filteredOrders.length === 0
              ? `<div class="empty-orders">${
                  trackFilterRef
                    ? `Aucune commande trouvée pour « ${esc(trackFilterRef)} ».`
                    : "Tu n'as pas encore passé de commande. Ajoute un article au panier pour créer ton premier suivi de colis !"
                }</div>`
              : `<div class="orders-list">${filteredOrders.map(renderOrderCard).join("")}</div>`
          }
          `
      }
      <p class="account-local-note">ℹ️ Pour connaître la position exacte d'un colis en temps réel, clique sur « Suivi WhatsApp » sur ta commande : BessBi te répond directement.</p>
    `;

    body.querySelectorAll("[data-acc-tab]").forEach((t) => {
      t.addEventListener("click", () => {
        activeModalTab = t.dataset.accTab;
        renderAccountModal();
      });
    });

    body.querySelector("#acc-logout-btn")?.addEventListener("click", () => {
      if (window.BessBiDB && window.BessBiDB.signOut) window.BessBiDB.signOut().catch(() => {});
      setCurrentUser(null);
      updateAccountButtons();
      showNoticeToast("Tu es déconnecté.", "info");
      renderAccountModal();
    });

    body.querySelector("#acc-profile-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const users = getUsers();
      const idx = users.findIndex((u) => u.id === user.id);
      if (idx === -1) return;
      users[idx].name = body.querySelector("#acc-prof-name").value.trim();
      users[idx].phone = body.querySelector("#acc-prof-phone").value.trim();
      users[idx].region = body.querySelector("#acc-prof-region").value;
      users[idx].email = body.querySelector("#acc-prof-email").value.trim().toLowerCase();
      saveUsers(users);
      syncCheckoutFieldsFromUser();
      updateAccountButtons();
      showNoticeToast("Profil mis à jour !", "success");
      renderAccountModal();
    });

    const refreshOrdersFromServer = (notify = false) => {
      if (!window.BessBiDB || !window.BessBiDB.getSession || !window.BessBiDB.getSession()) {
        if (notify) showNoticeToast("Suivi local affiché.", "info");
        return;
      }
      window.BessBiDB.getMyOrders()
        .then((rows) => {
          mergeRemoteOrders(rows, user);
          if (notify) showNoticeToast("Suivi de colis actualisé !", "success");
          const modalEl = document.getElementById("account-modal");
          if (modalEl && !modalEl.classList.contains("hidden") && activeModalTab === "orders") {
            renderAccountModal();
          }
        })
        .catch(() => {
          if (notify) showNoticeToast("Impossible d'actualiser pour le moment.", "info");
        });
    };

    const trackInput = body.querySelector("#track-ref-input");
    body.querySelector("#track-ref-btn")?.addEventListener("click", () => {
      trackFilterRef = (trackInput?.value || "").trim();
      refreshOrdersFromServer(true);
    });
    body.querySelector("#track-refresh-btn")?.addEventListener("click", () => {
      refreshOrdersFromServer(true);
    });
    trackInput?.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        trackFilterRef = trackInput.value.trim();
        refreshOrdersFromServer(true);
      }
    });

    body.querySelectorAll("[data-mark-delivered]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const ref = btn.dataset.markDelivered;
        const orders = getOrders();
        const ord = orders.find((o) => o.ref === ref && o.userId === user.id);
        if (!ord) return;
        ord.statusIdx = 3;
        ord.deliveredAt = Date.now();
        saveOrders(orders);
        showNoticeToast(`Commande ${ref} marquée comme livrée !`, "success");
        renderAccountModal();
      });
    });

    body.querySelectorAll("[data-review-product]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const pid = Number(btn.dataset.reviewProduct);
        closeAccountModal();
        // Ouvre la fiche produit pour déposer l'avis
        const card = document.querySelector(`.product-card[data-id="${pid}"]`);
        if (card) {
          card.click();
          setTimeout(() => {
            document.getElementById("bb-reviews-panel")?.scrollIntoView({ behavior: "smooth", block: "center" });
          }, 260);
        } else {
          showNoticeToast("Ouvre la fiche de cet article dans le catalogue pour laisser ton avis.", "info");
        }
      });
    });
  };

  const renderOrderCard = (order) => {
    const idx = Math.max(0, Math.min(3, Number(order.statusIdx) || 0));
    const currentLabel = STATUS_STEPS[idx].label;
    const waText = encodeURIComponent(
      `Bonjour BessBi ! Je souhaite connaître le suivi de ma commande ${order.ref} (${formatFCFA(order.total)}).`
    );

    return `
      <article class="order-card">
        <div class="order-card-top">
          <div>
            <span class="order-ref">Colis ${esc(order.ref)}</span>
            <span class="order-date">${esc(formatDate(order.createdAt))} • ${esc(order.region || "Saint-Louis")}</span>
          </div>
          <span class="order-status-pill ${idx >= 3 ? "delivered" : ""}">${esc(currentLabel)}</span>
        </div>

        <div class="track-steps" aria-label="Progression du colis">
          ${STATUS_STEPS.map((st, sIdx) => `
            <div class="track-step ${sIdx <= idx ? "done" : ""} ${sIdx === idx ? "current" : ""}">
              <div class="track-step-dot">${sIdx <= idx ? "✓" : sIdx + 1}</div>
              <span>${esc(st.label)}</span>
            </div>
          `).join("")}
        </div>

        <div class="order-items">
          ${(order.items || []).map((it) => `
            <div class="order-item-row">
              <div class="order-item-left">
                ${it.img ? `<img src="${esc(it.img)}" alt="" loading="lazy" />` : ""}
                <div>
                  <div class="order-item-title">${esc(it.title)}</div>
                  <div class="order-item-sub">${esc(it.size || "Unique")} / ${esc(it.color || "Standard")} • x${Number(it.qty) || 1} — ${formatFCFA((it.price || 0) * (it.qty || 1))}</div>
                </div>
              </div>
              <button type="button" class="btn-outline-sm" data-review-product="${Number(it.id)}">★ Avis</button>
            </div>
          `).join("")}
        </div>

        <div class="order-actions">
          <span class="order-total-text">Total : ${formatFCFA(order.total)}</span>
          <div class="order-btn-group">
            ${idx < 3 ? `<button type="button" class="btn-outline-sm" data-mark-delivered="${esc(order.ref)}">✓ Colis reçu</button>` : ""}
            <a class="btn-dark-sm" href="https://wa.me/${WA_NUMBER}?text=${waText}" target="_blank" rel="noopener noreferrer">Suivi WhatsApp</a>
          </div>
        </div>
      </article>
    `;
  };

  const mergeRemoteOrders = (remoteRows, user) => {
    if (!Array.isArray(remoteRows) || !remoteRows.length) return;
    const statusMap = { enregistree: 0, confirmee: 1, en_livraison: 2, livree: 3, annulee: 0 };
    const local = getOrders();
    const byRef = new Map(local.map((o) => [o.ref, o]));
    remoteRows.forEach((ro) => {
      const ref = ro.tracking_ref;
      if (!ref) return;
      const items = Array.isArray(ro.order_items)
        ? ro.order_items.map((it) => ({
            id: it.product_id,
            title: it.product_name,
            size: it.size || "Unique",
            color: it.color || "Standard",
            qty: Number(it.quantity) || 1,
            price: Number(it.unit_price) || 0,
            img: ""
          }))
        : [];
      byRef.set(ref, {
        ref,
        userId: user.id,
        userName: user.name,
        phone: user.phone,
        region: ro.region || user.region || "Saint-Louis",
        items,
        total: Number(ro.total) || 0,
        statusIdx: statusMap[ro.status] ?? 0,
        createdAt: ro.created_at ? new Date(ro.created_at).getTime() : Date.now(),
        synced: true
      });
    });
    saveOrders(Array.from(byRef.values()).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)));
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    const idVal = (document.getElementById("acc-login-id")?.value || "").trim().toLowerCase().replace(/\s+/g, "");
    const passVal = document.getElementById("acc-login-pass")?.value || "";
    const errEl = document.getElementById("acc-form-error");

    if (window.BessBiDB && window.BessBiDB.isConfigured && idVal.includes("@")) {
      try {
        const authRes = await window.BessBiDB.signIn({ email: idVal, password: passVal });
        if (authRes && authRes.user) {
          const profile = await window.BessBiDB.getProfile().catch(() => null);
          const sbUser = {
            id: authRes.user.id,
            name: (profile && profile.full_name) || (authRes.user.user_metadata && authRes.user.user_metadata.full_name) || "Client BessBi",
            phone: (profile && profile.phone) || (authRes.user.user_metadata && authRes.user.user_metadata.phone) || "",
            email: authRes.user.email || idVal,
            region: (profile && profile.region) || "Saint-Louis",
            supabaseSynced: true,
            createdAt: Date.now()
          };
          const users = getUsers();
          const idx = users.findIndex((u) => u.id === sbUser.id || (u.email && u.email === sbUser.email));
          if (idx >= 0) users[idx] = { ...users[idx], ...sbUser };
          else users.push(sbUser);
          saveUsers(users);
          setCurrentUser(sbUser);
          window.BessBiDB.getMyOrders().then((rows) => mergeRemoteOrders(rows, sbUser)).catch(() => {});
          updateAccountButtons();
          syncCheckoutFieldsFromUser();
          showNoticeToast(`Bienvenue ${sbUser.name} !`, "success");
          activeNotice = "";
          if (typeof pendingOrderAction === "function") {
            const fn = pendingOrderAction;
            pendingOrderAction = null;
            closeAccountModal();
            setTimeout(fn, 120);
          } else {
            activeModalTab = "orders";
            renderAccountModal();
          }
          return;
        }
      } catch (err) {
        const msg = String((err && err.message) || "");
        if (/invalid login|credentials/i.test(msg)) {
          if (errEl) {
            errEl.textContent = "E-mail ou mot de passe incorrect.";
            errEl.classList.remove("hidden");
          }
          return;
        }
        console.warn("[BessBi] Connexion Supabase indisponible, repli local :", msg);
      }
    }

    const users = getUsers();
    const user = users.find((u) => {
      const pNorm = String(u.phone || "").replace(/\s+/g, "").toLowerCase();
      const eNorm = String(u.email || "").trim().toLowerCase();
      return idVal && (idVal === pNorm || (eNorm && idVal === eNorm));
    });

    if (!user) {
      if (errEl) {
        errEl.textContent = "Aucun compte trouvé avec ce téléphone ou e-mail.";
        errEl.classList.remove("hidden");
      }
      return;
    }

    const hash = await hashPassword(passVal, user.salt);
    if (hash !== user.passHash) {
      if (errEl) {
        errEl.textContent = "Mot de passe incorrect.";
        errEl.classList.remove("hidden");
      }
      return;
    }

    setCurrentUser(user);
    updateAccountButtons();
    syncCheckoutFieldsFromUser();
    showNoticeToast(`Bienvenue ${user.name} !`, "success");
    activeNotice = "";

    if (typeof pendingOrderAction === "function") {
      const fn = pendingOrderAction;
      pendingOrderAction = null;
      closeAccountModal();
      setTimeout(fn, 120);
    } else {
      activeModalTab = "orders";
      renderAccountModal();
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    const name = (document.getElementById("acc-reg-name")?.value || "").trim();
    const phone = (document.getElementById("acc-reg-phone")?.value || "").trim();
    const region = document.getElementById("acc-reg-region")?.value || "Saint-Louis";
    const email = (document.getElementById("acc-reg-email")?.value || "").trim().toLowerCase();
    const passVal = document.getElementById("acc-reg-pass")?.value || "";
    const errEl = document.getElementById("acc-form-error");

    let sbUserId = null;
    let sbSynced = false;
    let needsEmailConfirm = false;
    if (window.BessBiDB && window.BessBiDB.isConfigured && email) {
      try {
        const authRes = await window.BessBiDB.signUp({
          email,
          password: passVal,
          full_name: name,
          phone,
          region
        });
        if (authRes && authRes.user) {
          sbUserId = authRes.user.id;
          sbSynced = true;
          needsEmailConfirm = !authRes.access_token;
        }
      } catch (err) {
        const msg = String((err && err.message) || "");
        if (/already registered|exists/i.test(msg)) {
          if (errEl) {
            errEl.textContent = "Un compte existe déjà avec cet e-mail. Connecte-toi.";
            errEl.classList.remove("hidden");
          }
          return;
        }
        console.warn("[BessBi] Inscription Supabase indisponible, repli local :", msg);
      }
    }

    const phoneClean = phone.replace(/\s+/g, "");
    const users = getUsers();
    const exists = !sbSynced && users.some(
      (u) => String(u.phone || "").replace(/\s+/g, "") === phoneClean || (email && u.email === email)
    );
    if (exists) {
      if (errEl) {
        errEl.textContent = "Un compte existe déjà avec ce numéro ou cet e-mail.";
        errEl.classList.remove("hidden");
      }
      return;
    }

    const salt = sbSynced ? "" : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    const passHash = sbSynced ? "" : await hashPassword(passVal, salt);
    const newUser = {
      id: sbUserId || `u_${Date.now().toString(36)}`,
      name,
      phone,
      email,
      region,
      ...(sbSynced ? {} : { salt, passHash }),
      supabaseSynced: sbSynced,
      createdAt: Date.now()
    };

    const dupIdx = users.findIndex((u) => u.id === newUser.id || (email && u.email === email));
    if (dupIdx >= 0) users[dupIdx] = newUser;
    else users.push(newUser);
    saveUsers(users);
    setCurrentUser(newUser);
    updateAccountButtons();
    syncCheckoutFieldsFromUser();
    showNoticeToast(
      needsEmailConfirm
        ? "Compte créé ! Vérifie ton e-mail pour confirmer l'inscription."
        : "Compte créé avec succès !",
      "success"
    );
    activeNotice = "";

    if (typeof pendingOrderAction === "function") {
      const fn = pendingOrderAction;
      pendingOrderAction = null;
      closeAccountModal();
      setTimeout(fn, 120);
    } else {
      activeModalTab = "orders";
      renderAccountModal();
    }
  };

  // Sauvegarde une commande depuis le panier ou la commande rapide
  const recordCartOrder = (user) => {
    const cart = readJSON(KEYS.cart, []);
    if (!cart.length) return null;
    const catalog = getCatalog();
    const items = cart
      .map((it) => {
        const prod = catalog.find((p) => Number(p.id) === Number(it.id));
        if (!prod) return null;
        return {
          id: prod.id,
          title: prod.title,
          size: it.size || "Unique",
          color: it.color || "Standard",
          qty: Number(it.qty) || 1,
          price: Number(prod.price) || 0,
          img: getImageUrl(prod)
        };
      })
      .filter(Boolean);

    if (!items.length) return null;
    const totalText = document.getElementById("cart-total")?.textContent || "0";
    const parsedTotal = Number(totalText.replace(/[^\d]/g, "")) || items.reduce((s, x) => s + x.price * x.qty, 0);
    const ref = `BB-${Math.floor(1000 + Math.random() * 9000)}`;
    const order = {
      ref,
      userId: user.id,
      userName: user.name,
      phone: user.phone,
      region: document.getElementById("cart-region")?.value || user.region || "Saint-Louis",
      items,
      total: parsedTotal,
      statusIdx: 0,
      createdAt: Date.now()
    };

    const orders = getOrders();
    orders.unshift(order);
    saveOrders(orders);
    showNoticeToast(`Commande ${ref} ajoutée à ton suivi de colis !`, "success");
    if (window.BessBiDB && window.BessBiDB.getSession()) {
      const subTotal = items.reduce((s, x) => s + x.price * x.qty, 0);
      window.BessBiDB.createOrder({
        customer_name: user.name,
        customer_phone: user.phone,
        region: order.region,
        subtotal: subTotal,
        discount: 0,
        delivery_fee: Math.max(0, parsedTotal - subTotal),
        total: parsedTotal,
        items: items.map((x) => ({
          product_id: x.id,
          product_name: x.title,
          product_image_url: x.img,
          size: x.size,
          color: x.color,
          quantity: x.qty,
          unit_price: x.price
        }))
      }).then((remoteOrder) => {
        if (remoteOrder && remoteOrder.tracking_ref) {
          const cur = getOrders();
          const found = cur.find((o) => o.ref === ref);
          if (found) {
            found.ref = remoteOrder.tracking_ref;
            found.synced = true;
            saveOrders(cur);
          }
        }
      }).catch((err) => console.warn("[BessBi] Sync commande Supabase :", err && err.message));
    }
    return order;
  };

  const recordQuickOrder = (user) => {
    const title = document.getElementById("modal-title")?.textContent?.trim();
    const prod = findProductByTitle(title);
    if (!prod) return null;
    const qty = Number(document.getElementById("modal-qty-val")?.textContent) || 1;
    const size = document.getElementById("modal-size-name")?.textContent?.trim() || "Unique";
    const color = document.getElementById("modal-color-name")?.textContent?.trim() || "Standard";
    const ref = `BB-${Math.floor(1000 + Math.random() * 9000)}`;

    const order = {
      ref,
      userId: user.id,
      userName: user.name,
      phone: user.phone,
      region: user.region || "Saint-Louis",
      items: [
        {
          id: prod.id,
          title: prod.title,
          size,
          color,
          qty,
          price: Number(prod.price) || 0,
          img: getImageUrl(prod)
        }
      ],
      total: (Number(prod.price) || 0) * qty,
      statusIdx: 0,
      createdAt: Date.now()
    };

    const orders = getOrders();
    orders.unshift(order);
    saveOrders(orders);
    showNoticeToast(`Commande ${ref} ajoutée à ton suivi de colis !`, "success");
    if (window.BessBiDB && window.BessBiDB.getSession()) {
      window.BessBiDB.createOrder({
        customer_name: user.name,
        customer_phone: user.phone,
        region: order.region,
        subtotal: order.total,
        discount: 0,
        delivery_fee: 0,
        total: order.total,
        items: [{
          product_id: prod.id,
          product_name: prod.title,
          product_image_url: getImageUrl(prod),
          size,
          color,
          quantity: qty,
          unit_price: Number(prod.price) || 0
        }]
      }).then((remoteOrder) => {
        if (remoteOrder && remoteOrder.tracking_ref) {
          const cur = getOrders();
          const found = cur.find((o) => o.ref === ref);
          if (found) {
            found.ref = remoteOrder.tracking_ref;
            found.synced = true;
            saveOrders(cur);
          }
        }
      }).catch((err) => console.warn("[BessBi] Sync commande rapide Supabase :", err && err.message));
    }
    return order;
  };

  // Intercepte les boutons de commande en phase capture pour rendre le compte obligatoire
  const attachOrderGuards = () => {
    document.addEventListener(
      "click",
      (e) => {
        const cartBtn = e.target.closest?.("#checkout-wa-btn");
        if (cartBtn) {
          const user = getCurrentUser();
          if (!user) {
            e.preventDefault();
            e.stopImmediatePropagation();
            activeNotice = "Connecte-toi ou crée un compte pour commander et suivre ton colis.";
            pendingOrderAction = () => {
              syncCheckoutFieldsFromUser();
              cartBtn.click();
            };
            openAccountModal("login");
            return;
          }
          syncCheckoutFieldsFromUser();
          recordCartOrder(user);
          return;
        }

        const quickBtn = e.target.closest?.("#modal-wa-buy");
        if (quickBtn) {
          const user = getCurrentUser();
          if (!user) {
            e.preventDefault();
            e.stopImmediatePropagation();
            activeNotice = "Connecte-toi ou crée un compte pour commander cet article et suivre ton colis.";
            pendingOrderAction = () => {
              quickBtn.click();
            };
            openAccountModal("login");
            return;
          }
          recordQuickOrder(user);
        }
      },
      true
    );
  };

  // ==========================================================================
  // Section Avis & Pourcentage d'étoiles dans la modale produit
  // ==========================================================================
  const renderProductReviewsPanel = (prod) => {
    const details = document.getElementById("modal-details");
    if (!details || !prod) return;

    let panel = document.getElementById("bb-reviews-panel");
    if (!panel) {
      panel = document.createElement("section");
      panel.id = "bb-reviews-panel";
      panel.className = "bb-reviews-panel";
      details.appendChild(panel);
    }

    const allReviews = getAllReviews();
    const productReviews = Array.isArray(allReviews[prod.id]) ? allReviews[prod.id] : [];
    const stats = computeStarStats(prod, productReviews);
    const user = getCurrentUser();
    const canReview = userHasOrderedProduct(user, prod.id);
    selectedReviewRating = 5;

    // Met aussi à jour la ligne de note juste sous le titre
    const ratingEl = document.getElementById("modal-rating");
    if (ratingEl) {
      ratingEl.innerHTML = `<span class="stars-gold">${esc(starsText(stats.avg))}</span> <strong>${stats.avg.toFixed(1).replace(".", ",")}</strong> (${stats.total} avis)`;
    }

    panel.innerHTML = `
      <div class="bb-reviews-head">
        <h3>Avis clients &amp; notes</h3>
        <span class="active-filter-tag">${stats.total} évaluation${stats.total > 1 ? "s" : ""}</span>
      </div>

      <div class="rating-breakdown">
        <div class="rating-avg-box">
          <span class="rating-avg-num">${stats.avg.toFixed(1).replace(".", ",")}</span>
          <span class="rating-avg-stars">${esc(starsText(stats.avg))}</span>
          <span class="rating-avg-count">sur 5 étoiles</span>
        </div>
        <div class="rating-bars">
          ${[5, 4, 3, 2, 1].map((st) => `
            <div class="rating-bar-row">
              <span>${st} ★</span>
              <div class="rating-bar-track">
                <div class="rating-bar-fill" style="width:${stats.pct[st]}%"></div>
              </div>
              <span class="rating-bar-pct">${stats.pct[st]}%</span>
            </div>
          `).join("")}
        </div>
      </div>

      <div class="review-form-box">
        ${
          canReview
            ? `
            <h4>Donner mon avis sur cet article</h4>
            <form id="bb-review-form" class="acc-form">
              <div class="star-picker" role="radiogroup" aria-label="Note en étoiles">
                ${[1, 2, 3, 4, 5].map((st) => `
                  <button type="button" class="star-pick-btn active" data-star="${st}" aria-label="${st} étoile${st > 1 ? "s" : ""}">★</button>
                `).join("")}
              </div>
              <div class="acc-field">
                <textarea id="bb-review-text" rows="2" placeholder="Partage ton avis sur la qualité, la taille, la livraison..." required></textarea>
              </div>
              <button type="submit" class="btn-primary">Publier mon avis</button>
            </form>
            `
            : `
            <div class="review-lock-note">
              <span>${
                user
                  ? "🔒 Commande cet article pour pouvoir laisser un avis vérifié."
                  : "🔒 Connecte-toi et commande cet article pour laisser un avis vérifié."
              }</span>
              ${!user ? `<button type="button" class="btn-outline-sm" id="bb-review-login-btn">Me connecter</button>` : ""}
            </div>
            `
        }
      </div>

      <div class="product-reviews-list">
        ${
          productReviews.length
            ? productReviews
                .slice()
                .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
                .map(
                  (r) => `
                  <article class="product-review-item">
                    <div class="product-review-top">
                      <span class="product-review-author">${esc(r.author)}<span class="verified-badge">Client vérifié</span></span>
                      <span class="product-review-stars">${esc(starsText(r.rating))}</span>
                    </div>
                    <p class="product-review-text">${esc(r.text)}</p>
                    <span class="product-review-date">${esc(formatDate(r.createdAt))}</span>
                  </article>
                `
                )
                .join("")
            : `<p class="product-review-text" style="color:var(--bb-muted)">Aucun commentaire écrit pour le moment. Sois le premier acheteur à partager ton retour !</p>`
        }
      </div>
    `;

    panel.querySelector("#bb-review-login-btn")?.addEventListener("click", () => {
      activeNotice = "Connecte-toi pour accéder à tes commandes et laisser un avis.";
      openAccountModal("login");
    });

    const starBtns = panel.querySelectorAll(".star-pick-btn");
    const paintStars = (val) => {
      starBtns.forEach((b) => {
        b.classList.toggle("active", Number(b.dataset.star) <= val);
      });
    };
    starBtns.forEach((b) => {
      b.addEventListener("click", () => {
        selectedReviewRating = Number(b.dataset.star) || 5;
        paintStars(selectedReviewRating);
      });
    });

    panel.querySelector("#bb-review-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const text = (panel.querySelector("#bb-review-text")?.value || "").trim();
      if (!text || !user) return;
      const store = getAllReviews();
      if (!Array.isArray(store[prod.id])) store[prod.id] = [];
      store[prod.id].push({
        userId: user.id,
        author: user.name,
        rating: selectedReviewRating,
        text,
        createdAt: Date.now()
      });
      saveAllReviews(store);
      if (window.BessBiDB && window.BessBiDB.getSession()) {
        window.BessBiDB.submitReview({
          product_id: prod.id,
          rating: selectedReviewRating,
          comment: text
        }).catch((err) => console.warn("[BessBi] Sync avis Supabase :", err && err.message));
      }
      showNoticeToast("Merci ! Ton avis vérifié a été publié.", "success");
      renderProductReviewsPanel(prod);
    });
  };

  const fetchAndMergeRemoteReviews = async (prod) => {
    if (!prod || !window.BessBiDB || typeof window.BessBiDB.getProductReviews !== "function") return;
    try {
      const remote = await window.BessBiDB.getProductReviews(prod.id);
      if (!Array.isArray(remote) || !remote.length) return;
      const store = getAllReviews();
      const existing = Array.isArray(store[prod.id]) ? store[prod.id] : [];
      const seen = new Set(
        existing.map((r) => `${Number(r.rating) || 5}|${String(r.text || "").trim().toLowerCase()}`)
      );
      let changed = false;
      remote.forEach((r) => {
        const rating = Number(r.rating) || 5;
        const text = String(r.comment || "").trim();
        if (!text) return;
        const key = `${rating}|${text.toLowerCase()}`;
        if (seen.has(key)) return;
        seen.add(key);
        existing.push({
          userId: r.id || "remote",
          author: "Client BessBi",
          rating,
          text,
          createdAt: r.created_at ? new Date(r.created_at).getTime() : Date.now()
        });
        changed = true;
      });
      if (changed) {
        existing.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        store[prod.id] = existing;
        saveAllReviews(store);
        const modal = document.getElementById("product-modal");
        const titleEl = document.getElementById("modal-title");
        if (modal && !modal.classList.contains("hidden") && titleEl) {
          const curProd = findProductByTitle(titleEl.textContent.trim());
          if (curProd && curProd.id === prod.id) {
            renderProductReviewsPanel(prod);
          }
        }
      }
    } catch (err) {
      console.warn("[BessBi] Chargement avis Supabase :", err && err.message);
    }
  };

  // Observe l'ouverture de la modale produit pour injecter les avis & pourcentages
  const observeProductModal = () => {
    const modal = document.getElementById("product-modal");
    const titleEl = document.getElementById("modal-title");
    if (!modal || !titleEl) return;

    let lastTitle = "";
    const refresh = () => {
      if (modal.classList.contains("hidden")) {
        lastTitle = "";
        return;
      }
      const curTitle = titleEl.textContent.trim();
      if (!curTitle || curTitle === lastTitle) return;
      lastTitle = curTitle;
      const prod = findProductByTitle(curTitle);
      if (prod) {
        renderProductReviewsPanel(prod);
        fetchAndMergeRemoteReviews(prod);
      }
    };

    const obs = new MutationObserver(refresh);
    obs.observe(modal, { attributes: true, attributeFilter: ["class"] });
    obs.observe(titleEl, { childList: true, characterData: true, subtree: true });
  };

  const initFreeShippingBar = () => {
    const totals = document.querySelector(".cart-totals");
    const subtotalEl = document.getElementById("cart-subtotal");
    if (!totals || !subtotalEl || document.getElementById("bb-free-shipping-bar")) return;

    const threshold = 25000;
    const bar = document.createElement("div");
    bar.id = "bb-free-shipping-bar";
    bar.style.cssText = "margin:0 0 12px;padding:10px 12px;border-radius:10px;background:#faf5f6;border:1px solid #ead8db;font-size:0.86rem;color:#3d2b2e;";
    bar.innerHTML = `
      <div id="bb-fs-text" style="margin-bottom:6px;font-weight:600;"></div>
      <div style="height:7px;border-radius:99px;background:#e8dfe0;overflow:hidden;">
        <div id="bb-fs-fill" style="height:100%;width:0%;border-radius:99px;background:linear-gradient(90deg,#7a1626,#b83a4d);transition:width .25s ease;"></div>
      </div>
    `;
    const firstRow = subtotalEl.closest(".totals-row") || subtotalEl.parentElement;
    if (firstRow && firstRow.parentNode === totals) {
      totals.insertBefore(bar, firstRow);
    } else {
      totals.prepend(bar);
    }

    const update = () => {
      const raw = String(subtotalEl.textContent || "").replace(/[^\d]/g, "");
      const amount = Number(raw) || 0;
      const remaining = Math.max(0, threshold - amount);
      const pct = Math.min(100, Math.round((amount / threshold) * 100));
      const textEl = document.getElementById("bb-fs-text");
      const fillEl = document.getElementById("bb-fs-fill");
      if (!textEl || !fillEl) return;
      fillEl.style.width = `${pct}%`;
      if (remaining === 0 && amount > 0) {
        textEl.textContent = "Livraison offerte à Saint-Louis débloquée !";
        textEl.style.color = "#166534";
        fillEl.style.background = "#16a34a";
      } else {
        const fmt = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " FCFA";
        textEl.textContent = `Plus que ${fmt(remaining)} pour la livraison offerte à Saint-Louis`;
        textEl.style.color = "#3d2b2e";
        fillEl.style.background = "linear-gradient(90deg,#7a1626,#b83a4d)";
      }
    };

    const obs = new MutationObserver(update);
    obs.observe(subtotalEl, { childList: true, characterData: true, subtree: true });
    update();
  };

  const init = () => {
    injectUI();
    attachOrderGuards();
    observeProductModal();
    initFreeShippingBar();
    syncCheckoutFieldsFromUser();
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
