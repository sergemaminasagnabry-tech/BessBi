/* ==========================================================================
   BESSBI — ÉDITION LUXE (SCRIPT.JS COMPLET)
   Aligné sur style.css : 4 palettes • Carrousel 3D • Panier WhatsApp
   14 régions • Codes promo • Mode Vendeur • Catalogue BessBi
   ========================================================================== */

(() => {
  "use strict";

  document.addEventListener("error", (e) => {
    const img = e.target;
    if (!img || img.tagName !== "IMG") return;
    const mode = img.getAttribute("data-img-fallback");
    if (mode === "hide") img.style.display = "none";
    else if (mode === "invisible") img.style.visibility = "hidden";
    else if (mode === "dim") img.style.opacity = "0.2";
  }, true);

  /* ------------------------------------------------------------------------
     1. CONFIGURATION GÉNÉRALE & CLÉS DE STOCKAGE
     ------------------------------------------------------------------------ */
  const CONFIG = {
    brandName: "BessBi",
    brandTag: "Sénégal • Luxe accessible",
    whatsappNumber: "221765831606",
    whatsappDisplay: "76 583 16 06",
    orangeMoneyNumber: "788962019",
    orangeMoneyDisplay: "78 896 20 19",
    currency: "FCFA",
    freeShippingThreshold: 25000, // Livraison Saint-Louis offerte dès 25 000 FCFA
    flashDurationHours: 6,
    heroIntervalMs: 6500,
    lowStockThreshold: 3,
    maxRecent: 6
  };

  const STORAGE_KEYS = {
    catalog: "bessbi_catalog_v14",
    cart: "bessbi_cart_v1",
    favs: "bessbi_favs_v1",
    recent: "bessbi_recent_v1",
    palette: "bessbi_palette_v1",
    promo: "bessbi_promo_v1",
    checkout: "bessbi_checkout_v1",
    sellerUnlocked: "bessbi_seller_unlocked_v1"
  };

  const PALETTES = [
    {
      id: "bessbi",
      label: "BessBi Royal",
      swatch: "linear-gradient(135deg, #0e3b49 50%, #9e1b3a 50%)"
    },
    {
      id: "emeraude",
      label: "Émeraude & Or",
      swatch: "linear-gradient(135deg, #0b3f37 50%, #c7a148 50%)"
    },
    {
      id: "saphir",
      label: "Saphir & Champagne",
      swatch: "linear-gradient(135deg, #14284c 50%, #96294a 50%)"
    },
    {
      id: "obsidienne",
      label: "Obsidienne (Nuit)",
      swatch: "linear-gradient(135deg, #0e1418 50%, #d9b45c 50%)"
    }
  ];

  const PROMO_CODES = {
    BESSBI10: { type: "percent", value: 10, label: "-10 % sur le panier", minSubtotal: 0 },
    BESSBI5: { type: "percent", value: 5, label: "-5 % immédiat", minSubtotal: 0 },
    CAMPUS500: { type: "fixed", value: 500, label: "-500 FCFA dès 5 000 FCFA", minSubtotal: 5000 }
  };

  const CATEGORIES = [
    { id: "all", label: "Tout voir" },
    { id: "mode", label: "Mode" },
    { id: "chaussures", label: "Chaussures" },
    { id: "montres", label: "Montres" },
    { id: "tech", label: "Tech & Audio" },
    { id: "accessoires", label: "Accessoires" },
    { id: "maison", label: "Maison" }
  ];

  const CATEGORY_LABELS = {
    mode: "Mode",
    chaussures: "Chaussures",
    montres: "Montres",
    tech: "Tech & Audio",
    accessoires: "Accessoires",
    maison: "Maison"
  };

  const DELIVERY_MODES = [
    { id: "relais_ugb", label: "Point relais UGB / Campus (Saint-Louis)" },
    { id: "relais", label: "Point relais partenaire" },
    { id: "domicile", label: "Livraison à domicile" }
  ];

  // Les 14 régions du Sénégal (Saint-Louis : relais UGB 100 FCFA, relais 200 FCFA, domicile plafonné à 600 FCFA)
  const REGIONS = [
    { name: "Saint-Louis", relais_ugb: 100, relais: 200, domicile: 600, eta: "2 à 6 h" },
    { name: "Louga", relais_ugb: 1500, relais: 1500, domicile: 2000, eta: "24 h" },
    { name: "Thiès", relais_ugb: 1500, relais: 1500, domicile: 2500, eta: "24–48 h" },
    { name: "Dakar", relais_ugb: 1500, relais: 1500, domicile: 2500, eta: "24–48 h" },
    { name: "Diourbel", relais_ugb: 2000, relais: 2000, domicile: 2500, eta: "24–48 h" },
    { name: "Fatick", relais_ugb: 2000, relais: 2000, domicile: 3000, eta: "48 h" },
    { name: "Kaolack", relais_ugb: 2000, relais: 2000, domicile: 3000, eta: "48 h" },
    { name: "Kaffrine", relais_ugb: 2500, relais: 2500, domicile: 3500, eta: "48–72 h" },
    { name: "Matam", relais_ugb: 2500, relais: 2500, domicile: 3500, eta: "48–72 h" },
    { name: "Tambacounda", relais_ugb: 3000, relais: 3000, domicile: 4000, eta: "48–72 h" },
    { name: "Kolda", relais_ugb: 3000, relais: 3000, domicile: 4000, eta: "72 h" },
    { name: "Sédhiou", relais_ugb: 3000, relais: 3000, domicile: 4000, eta: "72 h" },
    { name: "Ziguinchor", relais_ugb: 3000, relais: 3000, domicile: 4000, eta: "72 h" },
    { name: "Kédougou", relais_ugb: 3500, relais: 3500, domicile: 4500, eta: "72–96 h" }
  ];

  const PAYMENT_METHODS = [
    {
      id: "wave",
      label: "Wave",
      info: "Envoi simple après confirmation de la disponibilité sur WhatsApp (76 583 16 06)."
    },
    {
      id: "om",
      label: "Orange Money",
      info: "Envoi au 78 896 20 19 puis confirmation sur WhatsApp (76 583 16 06) avant l'expédition."
    },
    {
      id: "cash",
      label: "Paiement à la livraison",
      info: "Disponible à Saint-Louis et autour du campus (vérification du produit à la remise)."
    }
  ];

  /* ------------------------------------------------------------------------
     2. OUTILS & HELPERS
     ------------------------------------------------------------------------ */
  const $ = (...selectors) => {
    let root = document;
    if (selectors.length >= 2 && selectors[selectors.length - 1] && typeof selectors[selectors.length - 1] !== "string") {
      root = selectors.pop();
    }
    for (const sel of selectors) {
      if (!sel || typeof sel !== "string") continue;
      const el = root.querySelector(sel);
      if (el) return el;
    }
    return null;
  };

  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const prefersReducedMotion = () =>
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const esc = (str) =>
    String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");

  const formatFCFA = (amount) => {
    const n = Math.round(Number(amount) || 0);
    return `${n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ")} ${CONFIG.currency}`;
  };

  const formatStars = (rating) => {
    const full = Math.round(Math.max(0, Math.min(5, Number(rating) || 0)));
    return "★".repeat(full) + "☆".repeat(5 - full);
  };

  const calcDiscount = (price, oldPrice) => {
    const p = Number(price) || 0;
    const o = Number(oldPrice) || 0;
    if (o <= p || o <= 0) return 0;
    return Math.round(((o - p) / o) * 100);
  };

  const calcNetMargin = (product) => {
    const sale = Number(product.price) || 0;
    const cost = Number(product.costPrice) || 0;
    const net = sale - cost - CONFIG.packagingCost;
    const pct = sale > 0 ? Math.round((net / sale) * 100) : 0;
    return { net, pct };
  };

  const readStorage = (key, fallback, useSession = false) => {
    try {
      const store = useSession ? sessionStorage : localStorage;
      const raw = store.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  };

  const writeStorage = (key, value, useSession = false) => {
    try {
      const store = useSession ? sessionStorage : localStorage;
      store.setItem(key, JSON.stringify(value));
    } catch {
      /* Stockage désactivé ou quota plein */
    }
  };

  const buildWaUrl = (message) =>
    `https://wa.me/${CONFIG.whatsappNumber}?text=${encodeURIComponent(message)}`;

  const renderBrandLogoInner = (uid = "h") => `
    <svg class="bb-brand-svg" viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="bbGoldGrad-${uid}" x1="4" y1="4" x2="44" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#edd494"/>
          <stop offset="50%" stop-color="#c9a24b"/>
          <stop offset="100%" stop-color="#fff4d1"/>
        </linearGradient>
        <linearGradient id="bbRubyGrad-${uid}" x1="8" y1="8" x2="40" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#be264a"/>
          <stop offset="100%" stop-color="#711127"/>
        </linearGradient>
      </defs>
      <circle cx="24" cy="24" r="22" fill="#06212a" stroke="url(#bbGoldGrad-${uid})" stroke-width="1.6"/>
      <circle class="bb-orbit" cx="24" cy="24" r="18.5" stroke="url(#bbGoldGrad-${uid})" stroke-width="1" stroke-dasharray="6 5" opacity="0.72"/>
      <path d="M16 14h8.5c3.6 0 6 1.8 6 4.7 0 2-1.1 3.5-2.9 4.2 2.4.6 3.9 2.3 3.9 4.8 0 3.4-2.7 5.6-6.9 5.6H16V14Z" fill="url(#bbRubyGrad-${uid})" stroke="url(#bbGoldGrad-${uid})" stroke-width="1.4" stroke-linejoin="round"/>
      <path d="M20.2 17.7v4.1h3.6c1.6 0 2.6-.7 2.6-2.1s-1-2-2.6-2h-3.6Zm0 7.4v4.4h4.2c1.8 0 2.9-.8 2.9-2.2 0-1.5-1.1-2.2-2.9-2.2h-4.2Z" fill="#fffbf2"/>
      <circle cx="36" cy="12" r="2.2" fill="#edd494"/>
    </svg>
    <span class="bb-brand-wordmark">
      <span class="bb-brand-name">${esc(CONFIG.brandName)}</span>
      <span class="bb-brand-tag">${esc(CONFIG.brandTag)}</span>
    </span>
  `;

  const renderBrandLogoMarkup = (uid = "f") => `<span class="bb-brand-logo">${renderBrandLogoInner(uid)}</span>`;

  const attachImgFallbacks = (root = document) => {
    $$("img.js-prod-img", root).forEach((img) => {
      img.addEventListener("error", () => {
        const wrap = document.createElement("div");
        wrap.className = "img-fallback";
        wrap.innerHTML = `<span style="font-size:1.85rem;color:var(--bb-gold-dark)">✦</span><strong style="font-size:0.84rem;color:var(--bb-ink)">${esc(img.dataset.fallbackCat || "BessBi")}</strong><code>${esc(img.dataset.fallbackPath || "")}</code>`;
        img.replaceWith(wrap);
      }, { once: true });
    });
  };

  const imgFallbackHtml = (product) => `
    <div class="img-fallback">
      <span style="font-size:1.85rem;color:var(--bb-gold-dark)">✦</span>
      <strong style="font-size:0.84rem;color:var(--bb-ink)">${esc(CATEGORY_LABELS[product.category] || "BessBi")}</strong>
      <code>${esc(product.images?.[0] || "images/produit.jpg")}</code>
    </div>
  `;

  const getProductImage = (product, idx = 0) =>
    product.images && product.images[idx] ? product.images[idx] : `images/${product.category}/${product.sku.toLowerCase()}.jpg`;

  const getProductImageUrl = (product, idx = 0) => {
    const raw = getProductImage(product, idx);
    try {
      return new URL(raw, window.location.href).href;
    } catch {
      return raw;
    }
  };

  /* ------------------------------------------------------------------------
     3. CATALOGUE PAR DÉFAUT — 57 ARTICLES ORGANISÉS PAR CATÉGORIE
        12 Mode + 10 Chaussures + 9 Montres + 10 Tech + 8 Accessoires + 8 Maison = 57
     ------------------------------------------------------------------------ */
  const C = {
    noir: { name: "Noir", hex: "#1c1f24" },
    blanc: { name: "Ivoire", hex: "#f7f3eb" },
    marine: { name: "Bleu pétrole", hex: "#0e3b49" },
    rubis: { name: "Rubis", hex: "#9e1b3a" },
    or: { name: "Or satiné", hex: "#c9a24b" },
    argent: { name: "Argent", hex: "#c6ccd2" },
    beige: { name: "Sable", hex: "#d6c09f" },
    kaki: { name: "Émeraude", hex: "#1e5b48" },
    brun: { name: "Marron cuir", hex: "#6e4228" },
    gris: { name: "Gris ardoise", hex: "#66707a" },
    bleu: { name: "Bleu ciel", hex: "#4a89bd" },
    rose: { name: "Rose poudré", hex: "#d48da1" }
  };

  function p(id, cat, title, price, oldPrice, costPrice, stock, rating, reviews, sizes, colors, badge, bestseller, desc, specs, confirmed = true, published = true) {
    const sku = `BB-${String(id).padStart(3, "0")}`;
    return {
      id,
      sku,
      title,
      category: cat,
      price,
      oldPrice,
      costPrice,
      stock,
      rating,
      reviews,
      sizes,
      colors,
      images: [`images/${cat}/${sku.toLowerCase()}.jpg`],
      desc,
      specs,
      badge: badge || "",
      bestseller: Boolean(bestseller),
      published,
      confirmed,
      supplier: "Fournisseur partenaire Sénégal",
      createdAt: Date.now() - (60 - id) * 3600000 * 6
    };
  }

  const DEFAULT_PRODUCTS = [
    // --- MODE (12 articles : 1 à 12) ---
    p(1, "mode", "TEBBY-Ensemble Africain Moderne 2 Pièces Homme (Beige & Marron)", 25000, 30000, 0, 7, 4.9, 34, ["S", "M", "L", "XL"], [C.brun, C.beige], "Tendance", true, "Ensemble 2 pièces moderne homme à rayures beige/marron avec pantalon marron coupe droite.", ["Ensemble 2 pièces assorti", "Finitions coutures propres", "Coupe droite moderne"]),
    p(2, "mode", "TEBBY-Ensemble 2 Pièces en Lin pour Homme", 34000, 40000, 0, 5, 4.8, 28, ["M", "L", "XL"], [C.blanc, C.beige], "-15%", true, "Chemise manches longues et pantalon fluide en lin écru respirant pour un style élégant.", ["Tissu lin léger respirant", "Pantalon taille élastiquée", "Style chic décontracté"]),
    p(3, "mode", "Dou-color T-shirt imprimé style niche épaissi pour homme- Blanc", 4900, 7900, 0, 9, 4.7, 46, ["M", "L", "XL"], [C.blanc], "Populaire", false, "T-shirt oversize blanc épais à imprimé dos style niche, coupe ample confortable.", ["Coupe ample oversize", "Tissu épais confortable", "Imprimé dos style niche"]),
    // doublon #3 retiré
    p(5, "mode", "Pantalon Kaki fit - Beige", 11900, 14500, 0, 6, 4.7, 19, ["32", "34", "36", "38", "40"], [C.beige], "Nouveau", false, "Pantalon kaki / chino fit beige confortable et élégant pour le quotidien ou le bureau.", ["Coupe fit moderne", "Tissu coton confortable", "Tailles 32 à 40"]),
    p(6, "mode", "Jeans larges bleu clair & bleu foncé", 9000, 14000, 0, 4, 4.6, 15, ["38", "40", "42", "44"], [C.marine, C.noir, C.gris], "", false, "Coupe slim équilibrée qui ne serre pas les genoux, teinte durable.", ["Denim élasthanne confortable", "Fermeture zip renforcée", "Pochette monnaie doublée"]),
    p(7, "mode", "Pull en jeans noir", 23000, 28500, 0, 3, 4.9, 12, ["L", "XL", "XXL"], [C.noir, C.blanc], "Stock limité", false, "Pull / veste en jeans noir avec capuche blanche contrastée et boutons pression métal.", ["Style urbain noir & blanc", "Boutons pression métal", "Capuche contrastée"]),
    p(8, "mode", "Robe longue rouge cérémonie", 8000, 17000, 0, 5, 4.9, 24, ["S", "M", "L"], [C.kaki, C.rubis, C.noir], "Coup de cœur", true, "Tissu fluide lumineux au tombé élégant pour cérémonies, dîners et fêtes.", ["Ceinture à nouer ajustable", "Doublure légère", "Éclat satiné non transparent"]),
    p(9, "mode", "Fashion Boutique Ensemble Femme Chic 2 Pièces - Tunique Cape Longue Asymétrique et Pantalon Palazzo Fluide - Orange Vif", 23000, 36000, 0, 2, 5.0, 18, ["Unique"], [C.rubis, C.or], "Édition Luxe", true, "Ensemble 2 pièces chic composé d'une tunique cape longue asymétrique et d'un pantalon palazzo fluide orange vif.", ["Tunique cape asymétrique", "Pantalon palazzo fluide", "Idéal cérémonies & soirées"]),
    // doublon #7 retiré
    p(11, "mode", "Dou-color Ensemble 2 en 1 pour homme - T-shirt marron et short beige abricot", 6900, 10500, 0, 10, 4.6, 17, ["L", "XL", "XXL"], [C.brun, C.beige], "Campus", false, "Ensemble 2 en 1 pour homme composé d'un t-shirt marron et d'un short beige abricot assorti.", ["T-shirt + short assortis", "Coupe décontractée", "Tailles L à XXL"]),
    p(12, "mode", "Chemises manches longues unies (4 couleurs)", 9500, 12500, 0, 5, 4.8, 13, ["S", "M", "L", "XL"], [C.noir, C.rubis, C.blanc], "Soirée", false, "Reflet discret et coupe ajustée qui valorise immédiatement la silhouette.", ["Toucher soyeux anti-froisse", "Boutonnage dissimulé", "Poignets ajustables"]),

    // --- CHAUSSURES (10 articles : 13 à 22) ---
    p(13, "chaussures", "Chaussures Décontractées Classiques Pour Homme - Blanc", 8500, 10500, 0, 6, 4.9, 39, ["39", "40", "41", "42", "43", "44"], [C.blanc, C.noir], "Bestseller", true, "Ligne minimaliste intemporelle facile à associer avec un jean ou un ensemble lin.", ["Semelle extérieure antidérapante", "Intérieur matelassé", "Lacets plats coton"]),
    p(14, "chaussures", "ALagzi Chaussures hommes nouvelles - Sneakers respirantes, baskets décontractées - Blanc et noir", 8500, 12500, 0, 8, 4.7, 27, ["39", "40", "41", "42", "43", "44"], [C.noir, C.blanc], "Confort", true, "Sneakers respirantes bicolores blanc et noir avec semelle épaisse confortable au quotidien.", ["Tige respirante bicolore", "Semelle amortissante", "Style urbain décontracté"]),
    p(15, "chaussures", "Sneakers daim beige semelle blanche", 8500, 12500, 0, 4, 4.8, 16, ["40", "41", "42", "43", "44"], [C.beige, C.brun, C.noir], "Élégant", false, "Mocassins souples au détail métallique doré, parfaits pour les grands rendez-vous.", ["Finition suédine veloutée", "Semelle ergonomique", "Enfilage rapide"]),
    p(16, "chaussures", "Baskets / claquettes blanches", 7500, 10000, 0, 18, 4.8, 52, ["38", "39", "40", "41", "42", "43", "44"], [C.noir, C.beige, C.blanc], "Prix mini", true, "Semelle épaisse moelleuse idéale en résidence universitaire ou à la maison.", ["Matière EVA lavable à l'eau", "Grip antidérapant", "Ne garde pas l'humidité"]),
    p(17, "chaussures", "Baskets basses bordeaux & noir", 9000, 12000, 0, 3, 4.9, 14, ["40", "41", "42", "43", "44"], [C.noir, C.brun], "Cérémonie", false, "Finition brillante propre pour costumes, mariages, soutenances et événements.", ["Bout amande classique", "Talon stable renforcé", "Doublure respirante"]),
    p(18, "chaussures", "Baskets beiges semelle plate", 8000, 13000, 0, 6, 4.7, 20, ["39", "40", "41", "42", "43", "44"], [C.brun, C.noir, C.beige], "Local", false, "Style sénégalais modernisé avec brides souples et semelle cuir cousue.", ["Cuir souple durable", "Maintien agréable du pied", "Finition cousue main"]),
    p(19, "chaussures", "ALagzi Baskets Pour Hommes - Multicolore", 7500, 10500, 0, 5, 4.8, 23, ["39", "40", "41", "42", "43", "44"], [C.marine, C.beige, C.noir], "Nouveau", false, "Baskets ALagzi multicolores tendance à lacets cordes et semelle contrastée confortable.", ["Lacets épais style corde", "Semelle extérieure antidérapante", "Confort longue durée"]),
    // doublon #13 retiré
    p(21, "chaussures", "GALUIN Baskets Casuales Confortables Classiques pour Hommes - Basses - Blanc", 7900, 10900, 0, 4, 4.9, 43, ["41", "42", "43"], [C.blanc], "Bestseller", true, "Baskets basses blanches classiques confortables, faciles à associer avec toutes vos tenues.", ["Semelle épaisse confortable", "Style minimaliste blanc", "Finition soignée"]),
    // doublon #19 retiré

    // --- MONTRES (9 articles : 23 à 31) ---
    p(23, "montres", "Opk OPK Montre à Quartz Lumineuse", 5500, 11500, 0, 5, 4.9, 41, ["Unique"], [C.marine, C.argent, C.or], "Bestseller", true, "Montre homme OPK à quartz lumineuse, bracelet bicolore acier argenté & doré avec cadran bleu chronographe et date.", ["Aiguilles lumineuses", "Affichage date", "Bracelet acier bicolore"]),
    p(24, "montres", "Montre dorée bracelet cuir marron", 6000, 10500, 0, 7, 4.8, 29, ["Unique"], [C.brun, C.noir], "Classique", true, "Cadran épuré ultra-fin pensé pour les chemises habillées comme les t-shirts.", ["Épaisseur fine 7 mm", "Bracelet simili-cuir souple", "Résistante éclaboussures"]),
    p(25, "montres", "Amazing Montre en acier inoxydable avec dessus en cristal pour femmes", 5000, 7500, 0, 6, 4.9, 32, ["Unique"], [C.or, C.argent, C.rose], "Cadeau", true, "Montre femme élégante en acier inoxydable avec verre à facettes effet cristal.", ["Acier inoxydable", "Verre effet cristal", "Style chic cadeau"]),
    p(26, "montres", "Bolun Montre BLEUE", 10500, 15000, 0, 8, 4.7, 38, ["Unique"], [C.bleu, C.argent], "Tendance", true, "Montre homme Bolun bracelet bleu et cadran blanc au design mécanique original.", ["Bracelet bleu", "Cadran blanc original", "Fermoir boucle classique"]),
    p(27, "montres", "Montre Bracelet Unisexe En Acier De Luxe Avec Date", 6500, 9500, 0, 10, 4.6, 25, ["Unique"], [C.noir, C.argent], "Solide", false, "Montre bracelet unisexe en acier noir de luxe avec guichet de date.", ["Acier de luxe", "Affichage date", "Style unisexe élégant"]),
    p(28, "montres", "Coffret duo montres femme doré rose", 7500, 10000, 0, 3, 5.0, 19, ["Unique"], [C.or, C.noir, C.argent], "Idée cadeau", false, "Paire assortie présentée dans un écrin rigide, parfaite pour couples et cadeaux.", ["2 montres assorties", "Bracelets acier ajustables", "Écrin double velours"]),
    p(29, "montres", "Montre Bolun noire chic — Édition cadeau", 7900, 10000, 0, 2, 4.9, 13, ["Unique"], [C.noir, C.argent], "Idée cadeau", false, "Montre Bolun noire chic au style chronographe élégant, idéale pour offrir.", ["Style chronographe chic", "Bracelet noir confortable", "Boîtier argenté"]),
    p(30, "montres", "Ensemble de 5 pièces/ensemble de montres à quartz pour femmes avec bracelet en acier inoxydable et bijoux papillon", 6900, 9900, 0, 5, 4.8, 19, ["Unique"], [C.or], "Pack x5", false, "Ensemble 5 pièces femme comprenant montre dorée quartz, bracelet, collier, bague et boucles papillon (boîte cadeau non incluse).", ["5 pièces assorties", "Motif papillon strass", "Boîte cadeau non incluse"]),
    // doublon #30 retiré

    // --- TECH & AUDIO (10 articles : 32 à 41) ---
    p(32, "tech", "GtyGo Casque sans fil Bluetooth 5.4, écouteurs sport, écouteurs, affichage LED, forme de caméra orange", 5000, 7900, 0, 12, 4.8, 71, ["Unique"], [C.rubis, C.beige], "Bestseller", true, "Écouteurs sans fil Bluetooth 5.4 au boîtier compact forme caméra orange avec écran LED et autonomie jusqu'à 36 h.", ["Bluetooth 5.4 stable", "Écran LED niveau batterie", "Autonomie 6h / 36h boîtier"]),
    p(33, "accessoires", "VIP BLACK Lot de 2 Déodorant Bille ROLL ON VIP BLACK 50 ML", 1900, 6500, 0, 9, 4.9, 228, ["Unique"], [C.noir], "Lot x2", true, "Lot de 2 déodorants bille roll-on VIP Black 50 ml protection 48h.", ["Lot de 2 x 50 ml", "Protection 48h", "Format bille pratique"]),
    p(34, "tech", "Table de séchage pliant", 17500, 19000, 0, 6, 4.7, 29, ["Unique"], [C.noir, C.beige, C.rubis], "Promo Flash", true, "Coussinets confort mémoire de forme pour révisions, musique et appels.", ["Mode filaire jack inclus", "Micro intégré net", "Pliable pour le sac"]),
    p(35, "tech", "Chauffage Électrique Multifonction 500W, Chauffe-café - Noir", 7000, 10500, 0, 8, 4.8, 33, ["Unique"], [C.noir], "Pratique", false, "Mini plaque chauffante électrique multifonction 500W noire, pratique pour café, thé ou petits récipients.", ["Puissance 500W", "Format compact portable", "Température réglable"]),
    p(36, "tech", "Boîtier de câble de charge rapide multifonctionnel 60W 7 en 1 - BLEU FONCÉ", 4900, 7500, 0, 25, 4.8, 124, ["Unique"], [C.marine], "7-en-1", false, "Boîtier 7 en 1 avec câble charge rapide 60W, adaptateurs, rangement SIM, broche, support téléphone et miroir.", ["Charge rapide 60W", "Rangement carte SIM + broche", "Support téléphone & miroir intégrés"]),
    p(37, "tech", "Câble SATA vers USB - Adaptateur de Disque Dur USB 3.0 vers 2.5\" SATA III - Convertisseur Externe pour Transfert de Données SSD/HDD", 8500, 11900, 0, 15, 4.8, 36, ["Unique"], [C.noir], "Campus", false, "Adaptateur USB 3.0 vers SATA III pour brancher un disque dur ou SSD 2.5\" en externe sur PC.", ["USB 3.0 haute vitesse", "Compatible SSD/HDD 2.5\"", "Plug & Play"]),
    p(38, "tech", "Support de téléphone rotatif à 360° - Noir", 4000, 7500, 0, 12, 4.7, 51, ["Unique"], [C.noir], "Créateurs", false, "Support de bureau pliable et rotatif à 360° pour smartphone et tablette, base antidérapante.", ["Rotation 360°", "Inclinaison réglable", "Base stable antidérapante"]),
    p(39, "tech", "Accessoire / brosse nettoyage blanche", 5000, 7000, 0, 11, 4.8, 28, ["Unique"], [C.noir, C.blanc, C.gris], "Études", false, "Clic ultra-discret parfait pour travailler à la BU ou tard le soir.", ["Double mode Bluetooth / USB", "Batterie rechargeable USB-C", "Design plat nomade"], true, false),
    p(40, "mode", "Ensemble Tailleur Pantalon et Veste Sans Manches Élégant pour Femme - Marron / Camel", 23000, 28000, 0, 4, 4.9, 31, ["S", "M", "L", "XL"], [C.brun, C.beige], "Nouveau", false, "Ensemble tailleur élégant marron/camel comprenant un pantalon fluide et une veste sans manches ceinturée.", ["Veste gilet sans manches ceinturée", "Pantalon large fluide", "Style bureau & cérémonie"]),
    // doublon #39 retiré

    // --- ACCESSOIRES (8 articles : 42 à 49) ---
    p(42, "accessoires", "casquettes pour hommes, casquette de tennis pour hommes, casquette hip-hop", 11500, 18000, 0, 10, 4.8, 35, ["Unique"], [C.noir, C.bleu], "Tendance", true, "Casquette style denim vintage pour homme, coupe tennis / hip-hop réglable.", ["Style denim effiloché", "Coupe réglable", "Look streetwear"]),
    p(43, "accessoires", "Coussin appui-tête pour voiture – Toucher doux, noir, 1 pièce, Oreiller de voiture", 5500, 7500, 0, 10, 4.9, 42, ["Unique"], [C.noir], "Confort Auto", true, "Coussin appui-tête doux pour siège voiture, soulage la nuque pendant les trajets.", ["Toucher doux confortable", "Fixation rapide sur appui-tête", "Noir universel (1 pièce)"]),
    p(44, "accessoires", "Sacoche bandoulière cuir synthétique", 8500, 11500, 0, 7, 4.7, 23, ["Unique"], [C.noir, C.brun], "Pratique", false, "Range téléphone, chargeur, portefeuille et cahier A5 sans encombrement.", ["Bandoulière réglable large", "Zips métal fluides", "Doublure intérieure propre"]),
    p(45, "accessoires", "Portefeuille slim porte-cartes RFID", 4500, 6500, 0, 13, 4.8, 30, ["Unique"], [C.noir, C.brun, C.marine], "Prix mini", false, "Format poche discret avec compartiment billets et accès rapide aux cartes.", ["Fermeture magnétique discrète", "6 à 8 emplacements cartes", "Coutures contrastées"]),
    // doublon #1 retiré
    // doublon #42 retiré
    p(48, "maison", "ensemble 6 verres coupe de verre", 8900, 12900, 0, 11, 4.8, 21, ["Unique"], [C.or, C.argent], "Maison", false, "Ensemble de 6 verres coupe en verre au design élégant pour boissons et réceptions.", ["Lot de 6 pièces", "Verre épais élégant", "Idéal réception & maison"]),
    p(49, "accessoires", "Flacon / verre déco transparent", 5000, 7000, 0, 8, 4.7, 14, ["Unique"], [C.noir, C.marine], "Nomade", false, "Organise chargeurs, écouteurs, clés ou produits de soin dans un seul étui.", ["Coque déperlante", "Filets internes zippés", "Poignée latérale"]),

    // --- MAISON & LIFESTYLE (8 articles : 50 à 57) ---
    p(50, "maison", "Lampe / support courbe déco table", 7500, 10000, 0, 7, 4.8, 27, ["Unique"], [C.blanc, C.noir], "Études", true, "Éclairage doux anti-fatigue pour réviser la nuit avec variateur tactile.", ["3 températures de lumière", "Batterie intégrée rechargeable", "Bras orientable"]),
    p(51, "maison", "Gourde / verre rouge vif", 4000, 8500, 0, 10, 4.9, 34, ["500 ml", "750 ml"], [C.noir, C.marine, C.rubis, C.beige], "Bestseller", true, "Garde l'eau fraîche jusqu'à 18 h et le thé ou café chaud jusqu'à 10 h.", ["Acier inox double paroi", "Bouchon étanche anti-fuite", "Revêtement mat antidérapant"]),
    // doublon #50 retiré
    p(53, "maison", "tasse d'eau jus en verre avec couvercle avec paille raffiné", 6500, 8900, 0, 5, 4.8, 20, ["Unique"], [C.beige, C.blanc], "Déco", false, "Tasse en verre raffinée pour eau et jus, livrée avec couvercle en bambou et paille en verre.", ["Couvercle en bambou", "Paille en verre incluse", "Idéal jus & boissons fraîches"]),
    p(54, "maison", "Bouilloire Électrique 2L - XH-FTG06", 6500, 8900, 0, 12, 4.7, 137, ["2 L"], [C.argent, C.noir], "Essentiel", false, "Bouilloire électrique 2L en inox brossé et poignée noire, chauffe rapide pour thé, café et eau chaude.", ["Capacité 2 litres", "Corps inox robuste", "Voyant lumineux d'arrêt"]),
    p(55, "maison", "SMART TECHNOLOGY Machine à Café à Capsules Nespresso Automatique 0.6L – STPE-2540A", 39900, 45000, 0, 4, 4.7, 15, ["Unique"], [C.noir], "Prestige", false, "Machine à café à capsules Nespresso automatique 0.6L Smart Technology STPE-2540A, format compact et rapide.", ["Réservoir 0.6 L", "Compatible capsules Nespresso", "Extraction automatique rapide"]),
    p(56, "maison", "Éclairage / accessoire bureau voiture", 2500, 4500, 0, 9, 4.9, 24, ["80×30 cm", "90×40 cm"], [C.noir, C.marine], "Bureau", false, "Glisse fluide pour le travail ou le gaming, protège le bureau des rayures.", ["Base caoutchouc antidérapante", "Bords cousus durables", "Surface lavable"]),
    p(57, "maison", "Ensemble Théière + Tasse en Verre détachable 5pcs", 6900, 12000, 0, 5, 4.6, 12, ["Unique"], [C.noir, C.gris], "Pratique", false, "Ensemble théière et tasses en verre détachable 5 pièces, facile à nettoyer et élégant à table.", ["Ensemble 5 pièces", "Verre détachable", "Service thé & café"], false, true),

    // --- AJOUTS NOUVEAUX PRODUITS (58 à 59) ---
    p(58, "mode", "Pack de 5 Pantalons Kaki pour Homme - Rouge / Gris / Noir / Beige / Bleu", 39900, 49000, 0, 5, 4.8, 24, ["EU 30", "EU 32", "EU 34", "EU 36"], [C.rubis, C.gris, C.noir, C.beige, C.bleu], "Pack x5", true, "Lot complet de 5 pantalons chino/kaki homme assortis (rouge, gris, noir, beige, bleu) pour renouveler toute la garde-robe.", ["5 couleurs incluses", "Coupe chino moderne", "100 % coton confortable"]),
    p(59, "mode", "Ensemble Tailleur Pantalon et Veste Sans Manches Élégant pour Femme - Bleu Ciel", 23000, 28000, 0, 4, 4.9, 15, ["S", "M", "L", "XL"], [C.bleu], "Nouveau", true, "Ensemble tailleur élégant bleu ciel comprenant un pantalon fluide et une veste sans manches ceinturée.", ["Veste gilet sans manches ceinturée", "Pantalon large fluide", "Style bureau & cérémonie"]),
    p(60, "mode", "Ensemble pantalon avec bodi", 10900, 14500, 0, 3, 4.8, 11, ["Unique"], [C.rose], "Nouveau", false, "Ensemble femme rose 2 pièces composé d'un haut imprimé étoiles et d'un pantalon large assorti.", ["Taille unique confortable", "Pantalon large fluide", "Motif étoiles tendance"]),
    p(61, "mode", "TEBBY-ensemble blazer", 17500, 25000, 0, 2, 4.9, 14, ["S", "M", "L", "XL"], [C.beige, C.noir], "Chic", true, "Ensemble femme chic composé d'un gilet blazer sans manches beige boutonné et d'un pantalon large noir.", ["Gilet sans manches boutonné", "Pantalon palazzo noir", "Style bureau & sortie"]),
    p(62, "mode", "TEBBY-Ensemble Africain Moderne 2 Pièces Homme (Bleu Marine)", 25000, 30000, 0, 3, 4.9, 16, ["M", "L", "XL"], [C.marine, C.blanc], "Tendance", true, "Ensemble 2 pièces moderne homme à rayures bleu marine et blanc avec pantalon assorti.", ["Ensemble 2 pièces assorti", "Motif rayé élégant", "Coupe droite moderne"]),
    p(63, "tech", "Support Téléphone Pliable - Noir", 2900, 6500, 0, 15, 4.7, 60, ["Unique"], [C.noir], "Prix mini", false, "Support téléphone pliable format poche noir, inclinable et pratique pour le bureau ou les déplacements.", ["Format ultra-compact pliable", "Multi-angles d'inclinaison", "Compatible tous smartphones"]),
    p(64, "tech", "Casque de jeu à conduction osseuse avec clip d'oreille", 5900, 9500, 0, 6, 4.6, 6, ["Unique"], [C.blanc, C.noir], "Nouveau", false, "Écouteurs sans fil à clip d'oreille style conduction osseuse, légers et confortables pour sport et jeu.", ["Design clip oreille ouverte", "Réduction passive du bruit", "Boîtier de charge compact"]),

    // --- AJOUTS NOUVEAUX PRODUITS (65 à 104 — 40 articles) ---
    p(65, "montres", "BINBOND Montre à Quartz Homme Imperméable (Cadran Vert)", 9500, 13900, 0, 5, 4.9, 28, ["Unique"], [C.kaki, C.argent], "Nouveau", true, "Montre homme BINBOND à quartz fonctionnelle et imperméable avec cadran vert profond et bracelet en acier inoxydable.", ["Mouvement quartz précis", "Résistante aux éclaboussures", "Bracelet acier inoxydable"]),
    p(66, "montres", "FNGEEN Montre Quartz Homme Business Casual (Cadran Bleu)", 7500, 10900, 0, 6, 4.8, 34, ["Unique"], [C.marine, C.argent, C.or], "Tendance", true, "Montre FNGEEN style business casual avec cadran bleu lumineux et bracelet maillons bicolore acier/doré.", ["Style business casual", "Cadran bleu multifonction", "Bracelet bicolore acier & or"]),
    p(67, "montres", "Curren Montre de Sport à Quartz Homme (Cadran Blanc, Cuir)", 13900, 18900, 0, 4, 4.9, 41, ["Unique"], [C.blanc, C.noir], "Premium", true, "Montre sport Curren tendance à quartz avec grand cadran blanc chronographe et bracelet cuir noir surpiqué.", ["Marque Curren originale", "Style sport chronographe", "Bracelet cuir confortable"]),
    p(68, "montres", "WOKAI Montre à Quartz en Cuir Homme - Noir", 5500, 7900, 0, 7, 4.7, 22, ["Unique"], [C.noir, C.brun], "Prix mini", false, "Montre WOKAI élégante à quartz avec bracelet en cuir noir et cadran à chiffres romains.", ["Bracelet cuir noir souple", "Cadran chic chiffres romains", "Légère au poignet"]),
    p(69, "montres", "Montre de Luxe Homme Acier Inoxydable Étanche (Cadran Bleu)", 8500, 12900, 0, 5, 4.9, 31, ["Unique"], [C.marine, C.argent, C.or], "Bestseller", true, "Montre de luxe pour homme en acier inoxydable bicolore argent/or, étanche et lumineuse avec cadran bleu et affichage date.", ["Acier inoxydable bicolore", "Aiguilles lumineuses", "Affichage jour & date"]),
    p(70, "montres", "BINBOND Mode Rétro Homme Lumière Nocturne Étanche (Carrée)", 8500, 12500, 0, 5, 4.8, 25, ["Unique"], [C.marine, C.argent], "Nouveau", false, "Montre BINBOND mode rétro au boîtier carré-coussin élégant, cadran bleu texturé lumineux et bracelet acier.", ["Design rétro boîtier carré", "Lumière nocturne", "Bracelet acier ajustable"]),
    p(71, "montres", "Montre Homme Lumineuse en Cuir avec Date & Quartz (Marron)", 6900, 9900, 0, 6, 4.8, 19, ["Unique"], [C.brun, C.noir], "Classique", false, "Montre homme à quartz lumineuse avec bracelet en cuir marron, boîtier doré rose et guichet date.", ["Bracelet cuir marron", "Boîtier finition doré rose", "Affichage date pratique"]),
    p(72, "montres", "Montre Imperméable Acier Starry Sky Homme", 6500, 9500, 0, 6, 4.7, 24, ["Unique"], [C.noir, C.marine, C.argent], "Cadeau", false, "Montre imperméable Starry Sky avec cadran effet ciel étoilé sombre et bracelet en acier inoxydable.", ["Cadran effet ciel étoilé", "Bracelet acier durable", "Résistante aux éclaboussures"]),
    p(73, "montres", "CALLIARA Montre Homme Bicolore Multifonction Chrono", 6500, 9500, 0, 5, 4.8, 29, ["Unique"], [C.or, C.argent, C.blanc], "Élégant", false, "Montre homme bicolore argent & or CALLIARA au style d'affaires chronographe avec cadran blanc raffiné.", ["Bracelet bicolore argent & or", "Style d'affaires chrono", "Cadran blanc lisible"]),
    p(74, "montres", "Ensemble Homme Montre Quartz Décontractée + Bracelets Cuir PU", 5900, 8900, 0, 6, 4.9, 36, ["Unique"], [C.brun, C.noir], "Idée cadeau", true, "Coffret cadeau homme comprenant une montre à quartz cadran noir et des bracelets tressés en cuir PU assortis.", ["Montre quartz + bracelets assortis", "Présenté en coffret élégant", "Idéal cadeau homme"]),
    p(75, "montres", "Montre Homme Cadran Vert Fini Soleil Bracelet Acier", 10900, 15500, 0, 4, 4.9, 27, ["Unique"], [C.kaki, C.argent], "Prestige", true, "Montre homme au style soigné dotée d'un cadran vert émeraude fini soleil et d'un bracelet en acier brossé.", ["Cadran vert fini soleil", "Bracelet acier brossé", "Style habillé & quotidien"]),
    p(76, "montres", "BINBOND Montre Homme Quartz Bracelet Acier Lumineuse (Bleu)", 9500, 13500, 0, 5, 4.8, 33, ["Unique"], [C.marine, C.argent], "Tendance", false, "Montre homme BINBOND en quartz à cadran bleu nuit facetté, aiguilles lumineuses et bracelet acier.", ["Cadran bleu lumineux", "Bracelet acier maillons facettés", "Affichage jour & date"]),
    p(77, "montres", "FNGEEN Montre Mécanique de Luxe (Cadran Bleu)", 7500, 10500, 0, 5, 4.9, 30, ["Unique"], [C.marine, C.argent, C.or], "Luxe", false, "Montre FNGEEN style mécanique de luxe avec cadran bleu profond, détails dorés et bracelet acier bicolore.", ["Design luxe bicolore", "Cadran bleu sophistiqué", "Finition soignée"]),
    p(78, "accessoires", "3 Pommes Pack 7 pcs Cadeau Saint-Valentin pour Homme", 13900, 17900, 0, 4, 4.9, 18, ["Unique"], [C.noir, C.rubis], "Pack x7", true, "Pack cadeau homme 7 pièces prêt à offrir comprenant montre, ceinture, portefeuille et accessoires assortis.", ["Coffret complet 7 pièces", "Idéal anniversaire & Saint-Valentin", "Présentation soignée"]),
    p(79, "accessoires", "Coffret Cadeau Complet pour Homme", 19900, 25000, 0, 3, 4.9, 15, ["Unique"], [C.noir, C.brun], "Édition Luxe", true, "Grand coffret cadeau pour homme réunissant accessoires chics du quotidien dans un ensemble prêt à offrir.", ["Assortiment cadeau complet", "Finition élégante", "Stock limité"]),
    p(80, "accessoires", "Ceinture Automatique en Cuir Homme & Femme (Boucle B)", 4500, 6900, 0, 8, 4.8, 42, ["Unique"], [C.brun, C.noir], "Prix mini", false, "Ceinture automatique en cuir motif damier avec boucle dorée style lettre B, coupe ajustable mixte.", ["Boucle automatique dorée B", "Longueur ajustable", "Style chic mixte"]),
    p(81, "accessoires", "Ceinture d'Affaires Homme Boucle Automatique Lettre \"B\" - Marron", 5900, 8900, 0, 7, 4.9, 31, ["Unique"], [C.brun, C.or], "Bestseller", false, "Ceinture d'affaires marron à carreaux avec boucle automatique métallique dorée lettre B.", ["Style affaires élégant", "Boucle automatique robuste", "Finition marron & or"]),
    p(82, "accessoires", "Ceinture Dorée à Tête de Mort Strassée (Boucle 3D Cristaux)", 8900, 12500, 0, 4, 4.7, 17, ["Unique"], [C.or, C.argent], "Tendance", false, "Ceinture statement dorée entièrement ornée de strass avec boucle 3D tête de mort en cristaux.", ["Strass scintillants", "Boucle 3D cristaux", "Style streetwear / soirée"]),
    p(83, "accessoires", "Ensemble Cadeau Homme 7 Pièces (Montre, Ceinture, Boutons, Porte-clés, Stylo)", 9500, 14900, 0, 1, 4.8, 12, ["Unique"], [C.noir, C.brun], "Dernière pièce", true, "Coffret cadeau homme 7 pièces exquis : montre, ceinture, boutons de manchette, porte-clés et stylo signature.", ["Coffret 7 pièces complet", "Idéal cérémonie & fête", "Stock : 1 pièce restante"]),
    p(84, "mode", "TOUPHY Sweat à Capuche Homme NYC - Gris", 8500, 13900, 0, 6, 4.9, 38, ["M", "L", "XL", "XXL"], [C.gris], "Tendance", true, "Sweat à capuche oversize homme TOUPHY gris chiné imprimé NYC, manches longues, poche kangourou et cordon.", ["Imprimé NYC tendance", "Capuche avec cordon", "Coupe confortable"]),
    p(85, "mode", "Dou-color Short Jean Droit Homme - Noir Gris", 6500, 9900, 0, 6, 4.7, 21, ["M", "L", "XL", "XXL"], [C.gris, C.noir], "Campus", false, "Short en jean large coupe droite noir gris délavé style urbain, idéal pour les journées chaudes.", ["Denim souple délavé", "Coupe droite ample", "Style streetwear"]),
    p(86, "mode", "Lot de 4 Caleçons pour Homme - Multicolore", 5900, 9500, 0, 8, 4.8, 45, ["M", "L", "XL", "XXL"], [C.noir, C.rubis, C.marine], "Lot x4", false, "Lot économique de 4 boxers/caleçons pour homme extensibles et respirants en coloris assortis.", ["Pack de 4 pièces assorties", "Tissu doux respirant", "Ceinture élastique confortable"]),
    p(87, "mode", "Dou-color Ensemble 2-en-1 Chemise Hawaïenne & Short Homme", 6900, 10500, 0, 6, 4.8, 29, ["M", "L", "XL", "XXL"], [C.noir, C.beige], "Nouveau", false, "Ensemble décontracté 2-en-1 composé d'une chemise manches courtes imprimé feuillage et d'un short assorti beige.", ["Chemise + short assortis", "Tissu léger été", "Coupe décontractée"]),
    p(88, "mode", "Dou-color Ensemble 2-en-1 T-shirt & Short Homme (23) - Blanc & Vert", 6900, 10500, 0, 6, 4.8, 32, ["M", "L", "XL", "XXL"], [C.blanc, C.kaki], "Bestseller", true, "Ensemble sportif 2-en-1 homme comprenant un t-shirt blanc oversize imprimé 23 et un short vert foncé.", ["T-shirt oversize + short", "Imprimé campus 23", "Idéal sortie & sport"]),
    p(89, "mode", "Dou-color Jean à Jambes Droites Homme - Noir Gris", 7900, 11900, 0, 6, 4.8, 27, ["30", "32", "34", "36", "38"], [C.gris, C.noir], "Tendance", false, "Pantalon jean large coupe droite noir gris délavé style streetwear, facile à porter avec des sneakers.", ["Coupe droite ample", "Denim noir gris délavé", "Tailles 30 à 38"]),
    p(90, "mode", "Jean Homme Noir Uni Coupe Droite Classique Denim Souple", 10900, 14900, 0, 5, 4.8, 23, ["30", "32", "34", "36", "38"], [C.noir], "Essentiel", false, "Jean homme noir uni coupe droite classique en tissu denim souple et résistant pour bureau ou sortie.", ["Denim souple confortable", "Coupe droite classique", "Noir intense durable"]),
    p(91, "mode", "CALLIARA Jean Baggy Noir Homme Style Hip-Hop", 9500, 12900, 0, 5, 4.9, 26, ["M", "L", "XL", "XXL"], [C.noir, C.blanc], "Streetwear", true, "Pantalon jean baggy noir homme style hip-hop avec détails croix blanches brodées.", ["Coupe baggy large", "Motifs croix brodés", "Style hip-hop urbain"]),
    p(92, "mode", "Jean Droit Décontracté Homme - Bleu", 6900, 10500, 0, 6, 4.7, 20, ["M", "L", "XL", "XXL"], [C.bleu], "Nouveau", false, "Jean droit bleu décontracté avec cordon de serrage à la taille, look moderne et confortable.", ["Taille ajustable cordon", "Denim bleu tendance", "Coupe droite ample"]),
    p(93, "mode", "CALLIARA Pantalon Droit Classique Jean Stretch Noir Foncé", 7500, 10900, 0, 6, 4.8, 24, ["30", "32", "34", "36", "38"], [C.noir, C.marine], "Classique", false, "Pantalon jean droit classique long et léger en denim stretch noir foncé confortable toute la journée.", ["Denim stretch léger", "Coupe droite classique", "Facile à assortir"]),
    p(94, "mode", "BoutiqQila Jean Homme Business Coupe Droite Stretch", 9900, 14900, 0, 5, 4.9, 19, ["30", "32", "34", "36", "38"], [C.noir], "Business", false, "Jean homme business coupe droite stretch au fini élégant et motif poche discret.", ["Coupe business straight fit", "Tissu stretch confortable", "Finition élégante"]),
    p(95, "mode", "CALLIARA Pantalon Jean Classique Denim Stretch Noir", 7500, 10900, 0, 6, 4.8, 22, ["30", "32", "34", "36", "38"], [C.noir], "Essentiel", false, "Pantalon jean classique pour homme en denim stretch noir à la coupe sobre et confortable.", ["Denim stretch souple", "Noir classique", "Coupe droite polyvalente"]),
    p(96, "mode", "Banagat Pantalon Jogger Homme Été en Soie Glacée - Beige", 7900, 11500, 0, 6, 4.8, 28, ["M", "L", "XL", "XXL"], [C.beige, C.blanc], "Confort", false, "Pantalon jogger homme fluide en tissu effet soie glacée respirant, coupe droite large beige clair.", ["Tissu frais soie glacée", "Coupe droite large", "Cordon de serrage taille"]),
    p(97, "mode", "BoutiqQila Pantalon Décontracté Rétro à Fines Rayures", 9900, 14900, 0, 5, 4.9, 17, ["M", "L", "XL", "XXL"], [C.noir, C.blanc], "Tendance", false, "Pantalon large décontracté style américain rétro à fines rayures verticales, tombé fluide élégant.", ["Style rétro rayé", "Coupe large fluide", "Taille élastiquée confortable"]),
    p(98, "mode", "Pantalon Cargo Décontracté Homme 2-en-1 Convertible en Short", 9900, 13900, 0, 5, 4.8, 30, ["M", "L", "XL", "XXL"], [C.kaki], "2-en-1", true, "Pantalon cargo vert kaki 2-en-1 astucieux convertible facilement en short grâce aux zips amovibles.", ["Transformable pantalon / short", "Poches cargo pratiques", "Tissu résistant"]),
    p(99, "mode", "BoutiqQila Pantalon de Jogging Homme Imprimé Jambe Droite - Noir", 9500, 13900, 0, 5, 4.8, 21, ["M", "L", "XL", "XXL"], [C.noir, C.blanc], "Streetwear", false, "Pantalon de jogging noir jambe droite avec imprimé graphique contrasté style urbain.", ["Coupe droite jogging", "Imprimé graphique tendance", "Taille élastique à cordon"]),
    p(100, "mode", "Pantalon de Survêtement Décontracté Homme (Denim Bleu)", 7900, 11500, 0, 6, 4.7, 19, ["M", "L", "XL", "XXL"], [C.bleu], "Nouveau", false, "Pantalon ample décontracté style survêtement effet denim bleu texturé avec cordon blanc.", ["Effet denim bleu original", "Coupe ample décontractée", "Confort quotidien"]),
    p(101, "mode", "Dou-color Pantalon Large Teinté Effet Sombre - Noir", 8500, 11900, 0, 5, 4.8, 16, ["M", "L", "XL", "XXL"], [C.noir, C.gris], "Tendance", false, "Pantalon large teinté à effet sombre de qualité avec taille ajustable par cordon.", ["Effet délavé sombre", "Coupe large confortable", "Style urbain moderne"]),
    p(102, "mode", "ASHION Lot de 4 Boxers-Slips Homme Imprimé Totem Doré Vintage", 5900, 9500, 0, 8, 4.9, 22, ["XS", "S", "M", "L", "XL", "XXL"], [C.noir, C.or], "Lot x4", false, "Lot de 4 boxers-slips pour homme souples, respirants et extensibles à imprimé totem doré vintage (tailles XS à XXL).", ["Lot de 4 boxers assortis", "Tissu respirant extensible", "Imprimé doré vintage"]),
    p(103, "chaussures", "ALagzi Chaussures Mode Homme - Blanc Khaki", 8500, 12500, 0, 6, 4.9, 35, ["39", "40", "41", "42", "43", "44"], [C.blanc, C.beige, C.marine], "Bestseller", true, "Sneakers mode homme ALagzi tricolores blanc, khaki et bleu marine avec semelle extérieure adhérente.", ["Design tricolore moderne", "Semelle confortable amortissante", "Pointures 39 à 44"]),
    p(104, "chaussures", "ASHION KQ Crampons de Football Hauts FG Homme (38–47)", 11500, 15900, 0, 5, 4.8, 28, ["38", "39", "40", "41", "42", "43", "44", "45", "46", "47"], [C.bleu, C.noir], "Sport", true, "Chaussures à crampons de football montantes FG ASHION KQ grande pointure (38 à 47) pour terrain synthétique ou herbe.", ["Col montant maintien cheville", "Crampons FG adhérents", "Grandes pointures 38 à 47"])
  ];

  const HERO_SLIDES = [
    {
      kicker: "Collection Royale • 2026",
      title: "L'élégance du quotidien,<br>livrée chez toi.",
      text: "Mode, chaussures, montres et essentiels Tech sélectionnés avec soin. Commande en 1 clic sur WhatsApp, paiement Wave, Orange Money ou à la livraison.",
      ctaText: "Explorer le catalogue",
      ctaAction: "catalog",
      secondaryText: "Vente Flash -10 %",
      secondaryAction: "promo",
      productId: 1
    },
    {
      kicker: "Campus UGB & Saint-Louis",
      title: "Relais dès 100 FCFA,<br>domicile max 600 FCFA.",
      text: "Tarifs pensés pour les étudiants et habitants de Saint-Louis, et expédition suivie dans les 14 régions du Sénégal.",
      ctaText: "Estimer ma livraison",
      ctaAction: "delivery",
      secondaryText: "Voir la Tech",
      secondaryAction: "cat:tech",
      productId: 32
    },
    {
      kicker: "Horlogerie & Cadeaux",
      title: "Offres du moment<br>sur nos montres & packs.",
      text: "Utilise le code BESSBI10 au panier pour profiter immédiatement de -10 % sur ta sélection.",
      ctaText: "Découvrir les montres",
      ctaAction: "cat:montres",
      secondaryText: "Commander sur WhatsApp",
      secondaryAction: "whatsapp",
      productId: 23
    }
  ];

  const CUSTOMER_REVIEWS = [
    { name: "Aminata Diop", city: "Saint-Louis (UGB)", rating: 5, text: "Livré au campus le même après-midi pour 100 FCFA au relais. La montre OPK est identique aux photos et très élégante.", product: "Opk OPK Montre à Quartz Lumineuse" },
    { name: "Cheikh Ndiaye", city: "Dakar (Parcelles)", rating: 5, text: "Commande passée sur WhatsApp en 30 secondes, paiement Wave confirmé tout de suite. Baskets confortables et fidèles à la pointure.", product: "GALUIN Baskets Casuales Hommes - Blanc" },
    { name: "Moussa Fall", city: "Thiès", rating: 4.9, text: "Les écouteurs sans fil en forme de caméra orange sont super pratiques pour les révisions et les trajets. Service client réactif.", product: "GtyGo Casque sans fil Bluetooth 5.4" },
    { name: "Fatou Sow", city: "Ziguinchor (Bignona)", rating: 5, text: "J'ai pris l'ensemble 2 pièces en lin avec le code BESSBI10. Très bon rapport qualité-prix, je vous le recommande !", product: "TEBBY-Ensemble 2 Pièces en Lin pour Homme" }
  ];

  const FAQ_ITEMS = [
    {
      q: "Comment passer une commande sur BessBi ?",
      a: "Ajoute tes articles au panier, choisis ta région et ton mode de livraison, puis clique sur « Commander sur WhatsApp ». Le récapitulatif complet s'ouvre directement dans WhatsApp vers le 76 583 16 06."
    },
    {
      q: "Quels sont les tarifs de livraison à Saint-Louis et dans les régions ?",
      a: "À Saint-Louis : 100 FCFA en point relais UGB/campus, 200 FCFA en point relais partenaire, et 600 FCFA maximum à domicile (offerte dès 25 000 FCFA d'achat). Pour les 13 autres régions, le tarif exact s'affiche automatiquement dans l'estimateur."
    },
    {
      q: "Quels moyens de paiement acceptez-vous ?",
      a: "Nous acceptons Wave, Orange Money (78 896 20 19) et le paiement à la livraison (notamment à Saint-Louis et autour de l'UGB) après vérification du colis."
    },
    {
      q: "Comment utiliser le code promo BESSBI10 ?",
      a: "Ouvre ton panier, saisis BESSBI10 dans le champ « Code promo » puis valide : la remise de -10 % s'applique immédiatement au total."
    },
    {
      q: "Puis-je échanger une taille ou un modèle ?",
      a: "Oui, contacte-nous sur WhatsApp dans les 48 heures suivant la réception avec une photo du produit non porté dans son état d'origine pour organiser l'échange."
    },

  ];

  /* ------------------------------------------------------------------------
     4. ÉTAT GLOBAL
     ------------------------------------------------------------------------ */
  const state = {
    products: readStorage(STORAGE_KEYS.catalog, null),
    cart: readStorage(STORAGE_KEYS.cart, []),
    favs: readStorage(STORAGE_KEYS.favs, []),
    recent: readStorage(STORAGE_KEYS.recent, []),
    palette: readStorage(STORAGE_KEYS.palette, "bessbi"),
    promoCode: readStorage(STORAGE_KEYS.promo, ""),
    checkout: readStorage(STORAGE_KEYS.checkout, {
      name: "",
      phone: "",
      region: "Saint-Louis",
      mode: "relais_ugb",
      address: "",
      payment: "wave"
    }),
    sellerUnlocked: Boolean(readStorage(STORAGE_KEYS.sellerUnlocked, false, true)),
    sellerFilter: "all",
    category: "all",
    search: "",
    quickFilter: "all", // all | promo | instock | favs | bestseller
    maxPrice: 50000,
    sort: "featured",
    viewMode: "grid", // grid | compact
    heroIndex: 0,
    heroTimer: null,
    heroProgress: 0,
    heroProgressTimer: null,
    selectedSizes: {}, // productId -> size
    activeModalProductId: null,
    modalColorIdx: 0,
    modalSize: "",
    modalQty: 1,
    editingProductId: null
  };

  if (!Array.isArray(state.products) || state.products.length === 0) {
    state.products = structuredClone
      ? structuredClone(DEFAULT_PRODUCTS)
      : JSON.parse(JSON.stringify(DEFAULT_PRODUCTS));
  }

  /* ------------------------------------------------------------------------
     5. TOASTS & COPIE PRESSE-PAPIER
     ------------------------------------------------------------------------ */
  const showToast = (message, type = "info") => {
    let container = $("#toast-container", ".toast-container");
    if (!container) {
      container = document.createElement("div");
      container.className = "toast-container";
      container.id = "toast-container";
      document.body.appendChild(container);
    }
    const toast = document.createElement("div");
    toast.className = `toast ${type}`;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transform = "translateY(12px) scale(0.96)";
      toast.style.transition = "opacity 0.25s ease, transform 0.25s ease";
      setTimeout(() => toast.remove(), 260);
    }, 3200);
  };

  const copyText = async (text, successMsg = "Copié !") => {
    try {
      await navigator.clipboard.writeText(text);
      showToast(successMsg, "success");
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); showToast(successMsg, "success"); }
      catch { showToast("Impossible de copier automatiquement.", "error"); }
      ta.remove();
    }
  };

  /* ------------------------------------------------------------------------
     6. PALETTES, LOGO & MARQUEE
     ------------------------------------------------------------------------ */
  const applyPalette = (paletteId) => {
    const valid = PALETTES.some((x) => x.id === paletteId) ? paletteId : "bessbi";
    state.palette = valid;
    document.documentElement.setAttribute("data-palette", valid);
    writeStorage(STORAGE_KEYS.palette, valid);
    $$(".palette-dot").forEach((dot) => {
      dot.classList.toggle("active", dot.dataset.palette === valid);
    });
    $$(".popover-item").forEach((item) => {
      item.classList.toggle("active", item.dataset.palette === valid);
    });
  };

  const renderPaletteControls = () => {
    const dotsWrap = $(".palette-dots");
    if (dotsWrap) {
      dotsWrap.innerHTML = PALETTES.map((pl) => `
        <button type="button" class="palette-dot ${pl.id === state.palette ? "active" : ""}"
          data-palette="${pl.id}" title="${esc(pl.label)}" aria-label="${esc(pl.label)}"
          style="background:${pl.swatch}"></button>
      `).join("");
    }
    const popList = $(".popover-list");
    if (popList) {
      popList.innerHTML = PALETTES.map((pl) => `
        <button type="button" class="popover-item ${pl.id === state.palette ? "active" : ""}"
          data-palette="${pl.id}">
          <span class="popover-swatch" style="background:${pl.swatch}"></span>
          <span>${esc(pl.label)}</span>
        </button>
      `).join("");
    }
    applyPalette(state.palette);
  };

  const injectLogos = () => {
    $$(".footer-logo-slot, .header-logo-slot").forEach((slot, i) => {
      if (!slot.innerHTML.trim()) slot.innerHTML = renderBrandLogoMarkup(`s${i}`);
    });
    const headerBrand = $(".site-header .bb-brand-logo");
    if (headerBrand && !headerBrand.querySelector("svg")) {
      headerBrand.innerHTML = renderBrandLogoInner("h");
    }
  };

  const initMarquee = () => {
    const track = $(".marquee-track");
    if (!track || track.dataset.cloned === "true") return;
    const html = track.innerHTML;
    if (html.trim()) {
      track.innerHTML = html + `<span class="marquee-dot" aria-hidden="true">✦</span>` + html;
      track.dataset.cloned = "true";
    }
  };

  /* ------------------------------------------------------------------------
     7. HERO CARROUSEL + BARRE DE PROGRESSION + PARALLAXE ORBES
     ------------------------------------------------------------------------ */
  const renderHero = () => {
    const slidesWrap = $(".hero-slides");
    const dotsWrap = $(".hero-dots");
    if (!slidesWrap) return;

    slidesWrap.innerHTML = HERO_SLIDES.map((s, idx) => {
      const prod = state.products.find((x) => x.id === s.productId) || state.products[0];
      const img = prod ? getProductImage(prod) : "";
      const tag = idx === 0 ? "h1" : "h2";
      return `
        <article class="hero-slide ${idx === state.heroIndex ? "active" : ""}" data-slide="${idx}">
          ${img ? `<img class="hero-bg-auto-img" src="${esc(img)}" alt="" aria-hidden="true" data-img-fallback="hide">` : ""}
          <div class="hero-slide-content">
            <span class="hero-kicker">✦ ${esc(s.kicker)}</span>
            <${tag}>${s.title}</${tag}>
            <p>${esc(s.text)}</p>
            <div class="hero-actions">
              <button type="button" class="btn-primary btn-lg" data-hero-action="${esc(s.ctaAction)}">${esc(s.ctaText)}</button>
              <button type="button" class="btn-gold-outline" data-hero-action="${esc(s.secondaryAction)}">${esc(s.secondaryText)}</button>
            </div>
          </div>
          <div class="hero-slide-visual">
            ${prod ? `
              <img src="${esc(img)}" alt="${esc(prod.title)}" data-img-fallback="hide">
              <div class="hero-price-tag">
                À partir de
                <strong>${formatFCFA(prod.price)}</strong>
              </div>
            ` : ""}
          </div>
        </article>
      `;
    }).join("");

    if (dotsWrap) {
      dotsWrap.innerHTML = HERO_SLIDES.map((_, idx) => `
        <button type="button" class="hero-dot ${idx === state.heroIndex ? "active" : ""}"
          data-dot="${idx}" aria-label="Slide ${idx + 1}"></button>
      `).join("");
    }
  };

  const setHeroSlide = (index) => {
    const total = HERO_SLIDES.length;
    state.heroIndex = ((index % total) + total) % total;
    $$(".hero-slide").forEach((el, i) => el.classList.toggle("active", i === state.heroIndex));
    $$(".hero-dot").forEach((el, i) => el.classList.toggle("active", i === state.heroIndex));
    state.heroProgress = 0;
    const bar = $("#hero-progress-bar");
    if (bar) bar.style.width = "0%";
  };

  const startHeroAuto = () => {
    stopHeroAuto();
    if (prefersReducedMotion()) return;
    const stepMs = 120;
    const stepPct = (stepMs / CONFIG.heroIntervalMs) * 100;
    state.heroProgressTimer = setInterval(() => {
      if (document.hidden) return;
      state.heroProgress += stepPct;
      const bar = $("#hero-progress-bar");
      if (bar) bar.style.width = `${Math.min(100, state.heroProgress)}%`;
      if (state.heroProgress >= 100) setHeroSlide(state.heroIndex + 1);
    }, stepMs);
  };

  const stopHeroAuto = () => {
    if (state.heroProgressTimer) {
      clearInterval(state.heroProgressTimer);
      state.heroProgressTimer = null;
    }
  };

  const handleHeroAction = (action) => {
    if (!action) return;
    if (action === "catalog") {
      $("#products-grid", ".products-grid")?.scrollIntoView({ behavior: "smooth", block: "start" });
    } else if (action === "promo") {
      state.quickFilter = "promo";
      syncQuickFilterUI();
      renderCatalog();
      $(".filter-toolbar", ".products-grid")?.scrollIntoView({ behavior: "smooth" });
      showToast("Offres promotionnelles filtrées — code BESSBI10 prêt !", "info");
    } else if (action === "delivery") {
      $(".delivery-section")?.scrollIntoView({ behavior: "smooth" });
    } else if (action === "whatsapp") {
      window.open(buildWaUrl("Bonjour BessBi, je souhaite des conseils sur vos articles disponibles."), "_blank", "noopener");
    } else if (action.startsWith("cat:")) {
      state.category = action.slice(4);
      renderCategoryTabs();
      renderCatalog();
      $(".filter-toolbar", ".products-grid")?.scrollIntoView({ behavior: "smooth" });
    }
  };

  const initHeroParallax = () => {
    const hero = $(".hero-carousel");
    if (!hero || prefersReducedMotion()) return;
    const orbs = $$(".bb-orb", hero);
    if (!orbs.length) return;
    hero.addEventListener("mousemove", (e) => {
      const r = hero.getBoundingClientRect();
      const nx = (e.clientX - r.left) / r.width - 0.5;
      const ny = (e.clientY - r.top) / r.height - 0.5;
      orbs.forEach((orb, idx) => {
        const power = (idx + 1) * 14;
        orb.style.transform = `translate3d(${nx * power}px, ${ny * power}px, 0)`;
      });
    });
    hero.addEventListener("mouseleave", () => {
      orbs.forEach((orb) => (orb.style.transform = ""));
    });
  };

  /* ------------------------------------------------------------------------
     8. COMPTE À REBOURS VENTE FLASH
     ------------------------------------------------------------------------ */
  const initFlashCountdown = () => {
    const hEl = $("#flash-hours") || $$(".flash-timer .time-box span")[0];
    const mEl = $("#flash-minutes") || $$(".flash-timer .time-box span")[1];
    const sEl = $("#flash-seconds") || $$(".flash-timer .time-box span")[2];
    if (!hEl || !mEl || !sEl) return;

    const key = "bessbi_flash_end_v1";
    let end = Number(readStorage(key, 0));
    if (!end || end <= Date.now()) {
      end = Date.now() + CONFIG.flashDurationHours * 3600000;
      writeStorage(key, end);
    }

    const tick = () => {
      let diff = Math.max(0, end - Date.now());
      if (diff === 0) {
        end = Date.now() + CONFIG.flashDurationHours * 3600000;
        writeStorage(key, end);
        diff = end - Date.now();
      }
      const hrs = Math.floor(diff / 3600000);
      const mins = Math.floor((diff % 3600000) / 60000);
      const secs = Math.floor((diff % 60000) / 1000);
      hEl.textContent = String(hrs).padStart(2, "0");
      mEl.textContent = String(mins).padStart(2, "0");
      sEl.textContent = String(secs).padStart(2, "0");
    };
    tick();
    setInterval(tick, 1000);
  };

  /* ------------------------------------------------------------------------
     9. CATÉGORIES, RECHERCHE PRÉDICTIVE & FILTRAGE
     ------------------------------------------------------------------------ */
  const renderCategoryTabs = () => {
    const tabsWrap = $(".category-tabs");
    if (!tabsWrap) return;
    tabsWrap.innerHTML = CATEGORIES.map((c) => `
      <button type="button" class="cat-pill ${c.id === state.category ? "active" : ""}"
        data-category="${esc(c.id)}">${esc(c.label)}</button>
    `).join("");
  };

  const getFilteredProducts = () => {
    const q = state.search.trim().toLowerCase();
    const list = state.products.filter((prod) => {
      if (!state.sellerUnlocked && !prod.published) return false;
      if (state.category !== "all" && prod.category !== state.category) return false;
      if (prod.price > state.maxPrice) return false;

      if (state.quickFilter === "promo" && calcDiscount(prod.price, prod.oldPrice) <= 0) return false;
      if (state.quickFilter === "instock" && prod.stock <= 0) return false;
      if (state.quickFilter === "favs" && !state.favs.includes(prod.id)) return false;
      if (state.quickFilter === "bestseller" && !prod.bestseller) return false;

      if (state.sellerUnlocked && state.sellerFilter !== "all") {
        const { net, pct } = calcNetMargin(prod);
        if (state.sellerFilter === "published" && !prod.published) return false;
        if ((state.sellerFilter === "draft" || state.sellerFilter === "drafts") && prod.published) return false;
        if (state.sellerFilter === "unconfirmed" && prod.confirmed) return false;
        if (state.sellerFilter === "lowmargin" && pct >= CONFIG.lowMarginPercent && net >= 3000) return false;
        if (state.sellerFilter === "lowstock" && prod.stock > CONFIG.lowStockThreshold) return false;
      }

      if (q) {
        const hay = `${prod.title} ${CATEGORY_LABELS[prod.category] || ""} ${prod.desc || ""} ${prod.sku || ""} ${prod.badge || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...list];
    switch (state.sort) {
      case "price-asc":
        sorted.sort((a, b) => a.price - b.price);
        break;
      case "price-desc":
        sorted.sort((a, b) => b.price - a.price);
        break;
      case "rating":
        sorted.sort((a, b) => (b.rating || 0) - (a.rating || 0));
        break;
      case "discount":
        sorted.sort((a, b) => calcDiscount(b.price, b.oldPrice) - calcDiscount(a.price, a.oldPrice));
        break;
      case "name":
        sorted.sort((a, b) => a.title.localeCompare(b.title, "fr"));
        break;
      case "newest":
        sorted.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        break;
      default:
        sorted.sort((a, b) => Number(b.bestseller) - Number(a.bestseller) || (b.reviews || 0) - (a.reviews || 0));
    }
    return sorted;
  };

  const renderSearchSuggestions = () => {
    const box = $(".search-suggestions");
    const input = $("#search-input");
    const clearBtn = $("#search-clear");
    if (!box || !input) return;

    const q = input.value.trim().toLowerCase();
    if (clearBtn) clearBtn.classList.toggle("hidden", !q);
    if (q.length < 2) {
      box.classList.add("hidden");
      box.innerHTML = "";
      return;
    }

    const matches = state.products
      .filter((p) => (state.sellerUnlocked || p.published))
      .filter((p) => `${p.title} ${CATEGORY_LABELS[p.category] || ""} ${p.sku}`.toLowerCase().includes(q))
      .slice(0, 6);

    if (!matches.length) {
      box.innerHTML = `<div style="padding:12px;font-size:0.85rem;color:var(--bb-muted)">Aucun article trouvé pour « ${esc(q)} ».</div>`;
      box.classList.remove("hidden");
      return ;
    }

    box.innerHTML = matches.map((m) => `
      <button type="button" class="search-sug-item" data-open-product="${m.id}">
        <img src="${esc(getProductImage(m))}" alt="" data-img-fallback="invisible">
        <span class="search-sug-meta">
          <span class="search-sug-title">${esc(m.title)}</span>
          <span class="search-sug-sub">${esc(CATEGORY_LABELS[m.category] || "")} • ${m.stock > 0 ? "En stock" : "Rupture"}</span>
        </span>
        <span class="search-sug-price">${formatFCFA(m.price)}</span>
      </button>
    `).join("");
    box.classList.remove("hidden");
  };

  const syncQuickFilterUI = () => {
    $$(".filter-chip[data-filter]").forEach((btn) => {
      const active = btn.dataset.filter === state.quickFilter;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });
  };

  const renderActiveFilterTags = () => {
    const wrap = $(".active-filters");
    const resetBtn = $("#reset-filters-btn");
    if (!wrap) return;
    const tags = [];
    if (state.category !== "all") {
      tags.push({ key: "category", label: `Catégorie : ${CATEGORY_LABELS[state.category] || state.category}` });
    }
    if (state.search.trim()) {
      tags.push({ key: "search", label: `Recherche : ${state.search.trim()}` });
    }
    if (state.quickFilter !== "all") {
      const map = { promo: "Promotions", instock: "En stock", favs: "Mes favoris", bestseller: "Tendances" };
      tags.push({ key: "quick", label: map[state.quickFilter] || state.quickFilter });
    }
    if (state.maxPrice < 50000) {
      tags.push({ key: "price", label: `Max : ${formatFCFA(state.maxPrice)}` });
    }
    if (state.sellerUnlocked && state.sellerFilter !== "all") {
      tags.push({ key: "seller", label: `Filtre vendeur : ${state.sellerFilter}` });
    }
    wrap.classList.toggle("hidden", !tags.length);
    if (resetBtn) resetBtn.classList.toggle("hidden", !tags.length);
    wrap.innerHTML = tags.map((t) => `
      <span class="active-filter-tag">${esc(t.label)} <button type="button" data-clear-filter="${t.key}" aria-label="Retirer">×</button></span>
    `).join("");
  };

  /* ------------------------------------------------------------------------
     10. RENDU CATALOGUE, CARTES 3D (TILT + HALO) & TENDANCES
     ------------------------------------------------------------------------ */
  const renderProductCard = (prod) => {
    const disc = calcDiscount(prod.price, prod.oldPrice);
    const isFav = state.favs.includes(prod.id);
    const selectedSize = state.selectedSizes[prod.id] || prod.sizes?.[0] || "Unique";
    const { net, pct } = calcNetMargin(prod);
    const lowMargin = pct < CONFIG.lowMarginPercent || net < 1000;
    const stockClass = prod.stock <= 0 ? "out" : prod.stock <= CONFIG.lowStockThreshold ? "low" : "";
    const stockLabel = prod.stock <= 0 ? "Rupture" : prod.stock <= CONFIG.lowStockThreshold ? `Plus que ${prod.stock}` : `En stock (${prod.stock})`;

    return `
      <article class="product-card ${!prod.published ? "is-draft" : ""}" data-id="${prod.id}">
        <div class="card-media" data-open-product="${prod.id}">
          <img class="js-prod-img" data-fallback-cat="${esc(CATEGORY_LABELS[prod.category] || "BessBi")}" data-fallback-path="${esc(getProductImage(prod))}" src="${esc(getProductImage(prod))}" alt="${esc(prod.title)}" loading="lazy">
          ${disc > 0 ? `<span class="badge-discount">-${disc}%</span>` : ""}
          ${prod.badge ? `<span class="badge-custom">${esc(prod.badge)}</span>` : ""}
          <span class="badge-stock ${stockClass}">${stockLabel}</span>
          ${!prod.published ? `<span class="badge-draft">Brouillon</span>` : ""}
          <button type="button" class="fav-btn ${isFav ? "is-fav" : ""}" data-toggle-fav="${prod.id}" aria-label="Favori">
            ${isFav ? "♥" : "♡"}
          </button>
        </div>
        <div class="card-body">
          <span class="card-cat">${esc(CATEGORY_LABELS[prod.category] || prod.category)}</span>
          <h3 class="card-title" data-open-product="${prod.id}">${esc(prod.title)}</h3>
          <div class="card-rating">
            <span class="stars-gold">${formatStars(prod.rating)}</span>
            <span>${prod.rating || 4.8} (${prod.reviews || 0})</span>
          </div>
          <div class="card-prices">
            <span class="price-current">${formatFCFA(prod.price)}</span>
            ${disc > 0 ? `<span class="price-old">${formatFCFA(prod.oldPrice)}</span>` : ""}
          </div>
          ${prod.colors?.length ? `
            <div class="card-colors-mini" title="${esc(prod.colors.map((c) => c.name).join(", "))}">
              ${prod.colors.map((c) => `<span class="color-dot-mini" style="background:${esc(c.hex)}"></span>`).join("")}
            </div>
          ` : ""}
          ${prod.sizes?.length > 1 ? `
            <div class="card-sizes">
              ${prod.sizes.map((sz) => `
                <button type="button" class="size-btn ${sz === selectedSize ? "active" : ""}"
                  data-pick-size="${esc(sz)}" data-product-id="${prod.id}" ${prod.stock <= 0 ? "disabled" : ""}>${esc(sz)}</button>
              `).join("")}
            </div>
          ` : ""}
          ${state.sellerUnlocked ? `
            <div class="seller-chip ${!prod.confirmed ? "unconfirmed" : ""} ${lowMargin ? "lowmargin" : ""}">
              <div>Coût : <strong>${formatFCFA(prod.costPrice)}</strong> • Emballage : ${formatFCFA(CONFIG.packagingCost)}</div>
              <div>Marge nette : <strong>${formatFCFA(net)} (${pct} %)</strong> ${!prod.confirmed ? "• ⚠️ Non confirmé" : ""}</div>
              <button type="button" class="seller-edit-trigger" data-edit-product="${prod.id}">✎ Modifier</button>
            </div>
          ` : ""}
          <div class="card-actions">
            <button type="button" class="btn-primary" data-add-cart="${prod.id}" ${prod.stock <= 0 ? "disabled" : ""}>
              ${prod.stock > 0 ? "Ajouter" : "Indisponible"}
            </button>
            <button type="button" class="btn-ghost" data-open-product="${prod.id}">Aperçu</button>
          </div>
        </div>
      </article>
    `;
  };

  const renderCatalog = () => {
    const grid = $("#products-grid", ".products-grid");
    const empty = $("#empty-state", ".empty-state");
    const countEl = $("#result-count", ".result-count");
    if (!grid) return;

    const list = getFilteredProducts();
    grid.classList.toggle("compact", state.viewMode === "compact");
    if (countEl) {
      countEl.textContent = `${list.length} article${list.length > 1 ? "s" : ""}`;
    }
    renderActiveFilterTags();

    if (!list.length) {
      grid.innerHTML = "";
      if (empty) empty.classList.remove("hidden");
      return;
    }
    if (empty) empty.classList.add("hidden");
    grid.innerHTML = list.map(renderProductCard).join("");
    attachImgFallbacks(grid);
    bindCardTiltEffects();
  };

  const bindCardTiltEffects = () => {
    if (prefersReducedMotion() || window.matchMedia("(pointer: coarse)").matches) return;
    $$(".product-card").forEach((card) => {
      card.addEventListener("mousemove", (e) => {
        const rect = card.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const px = (x / rect.width) * 100;
        const py = (y / rect.height) * 100;
        const rx = ((y / rect.height) - 0.5) * -6;
        const ry = ((x / rect.width) - 0.5) * 6;
        card.style.setProperty("--mx", `${px}%`);
        card.style.setProperty("--my", `${py}%`);
        card.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-4px)`;
      });
      card.addEventListener("mouseleave", () => {
        card.style.transform = "";
      });
    });
  };

  const renderBestsellers = () => {
    const track = $(".bestsellers-track");
    if (!track) return;
    const best = state.products.filter((x) => x.published && x.bestseller).slice(0, 10);
    track.innerHTML = best.map((prod) => `
      <article class="rail-card" data-open-product="${prod.id}">
        <img class="js-prod-img" data-fallback-cat="${esc(CATEGORY_LABELS[prod.category] || "BessBi")}" data-fallback-path="${esc(getProductImage(prod))}" src="${esc(getProductImage(prod))}" alt="${esc(prod.title)}" loading="lazy">
        <div class="rail-card-body">
          <span class="card-cat">${esc(CATEGORY_LABELS[prod.category] || "")}</span>
          <h4>${esc(prod.title)}</h4>
          <strong class="price-current" style="font-size:1rem">${formatFCFA(prod.price)}</strong>
        </div>
      </article>
    `).join("");
    attachImgFallbacks(track);
  };

  const renderRecent = () => {
    const sec = $(".recent-section");
    const grid = $(".recent-grid");
    if (!grid) return;
    const items = state.recent
      .map((id) => state.products.find((p) => p.id === id && (state.sellerUnlocked || p.published)))
      .filter(Boolean);
    if (!items.length) {
      if (sec) sec.classList.add("hidden");
      grid.innerHTML = "";
      return;
    }
    if (sec) sec.classList.remove("hidden");
    grid.innerHTML = items.map((prod) => `
      <article class="recent-card" data-open-product="${prod.id}">
        <img src="${esc(getProductImage(prod))}" alt="${esc(prod.title)}" data-img-fallback="invisible">
        <div style="min-width:0">
          <div style="font-size:0.84rem;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(prod.title)}</div>
          <div style="font-size:0.82rem;font-weight:800;color:var(--bb-gold-dark)">${formatFCFA(prod.price)}</div>
        </div>
      </article>
    `).join("");
  };

  /* ------------------------------------------------------------------------
     11. MODALE PRODUIT (APERÇU RAPIDE + ZOOM + VARIANTES)
     ------------------------------------------------------------------------ */
  const openModal = (el) => {
    if (!el) return;
    el.classList.remove("hidden");
    document.body.style.overflow = "hidden";
  };

  const closeModal = (el) => {
    if (!el) return;
    el.classList.add("hidden");
    if (!$$(".modal:not(.hidden), .drawer:not(.hidden)").length) {
      document.body.style.overflow = "";
    }
  };

  const getProductModal = () => $("#product-modal") || $(".modal-grid")?.closest(".modal");
  const getPinModal = () => $("#pin-modal") || $(".pin-dialog")?.closest(".modal");
  const getSellerEditModal = () => $("#seller-edit-modal") || $(".seller-edit-dialog")?.closest(".modal");
  const getCartDrawer = () => $("#cart-drawer") || $(".cart-footer-area")?.closest(".drawer");
  const getFavDrawer = () => $("#fav-drawer") || $("#wishlist-drawer") || $$(".drawer").find((d) => d !== getCartDrawer());

  const openProductModal = (id) => {
    const prod = state.products.find((x) => x.id === Number(id));
    if (!prod) return;

    state.recent = [prod.id, ...state.recent.filter((r) => r !== prod.id)].slice(0, CONFIG.maxRecent);
    writeStorage(STORAGE_KEYS.recent, state.recent);
    renderRecent();

    const modal = getProductModal();
    if (!modal) return;

    state.activeModalProductId = prod.id;
    state.modalColorIdx = 0;
    state.modalSize = state.selectedSizes[prod.id] || prod.sizes?.[0] || "Unique";
    state.modalQty = 1;

    const imgEl = $("#modal-main-img");
    if (imgEl) {
      imgEl.src = getProductImage(prod, 0);
      imgEl.alt = prod.title;
      imgEl.onerror = () => {
        imgEl.removeAttribute("src");
        imgEl.alt = `${prod.title} (${getProductImage(prod, 0)})`;
      };
    }

    const thumbs = $(".modal-thumbs", modal);
    if (thumbs) {
      thumbs.innerHTML = (prod.images || [getProductImage(prod)]).map((src, i) => `
        <button type="button" class="thumb-btn ${i === 0 ? "active" : ""}" data-thumb-src="${esc(src)}">
          <img src="${esc(src)}" alt="" data-img-fallback="dim">
        </button>
      `).join("");
    }

    const badgeRow = $(".modal-badge-row", modal);
    const disc = calcDiscount(prod.price, prod.oldPrice);
    if (badgeRow) {
      badgeRow.innerHTML = `
        <span class="active-filter-tag">${esc(CATEGORY_LABELS[prod.category] || prod.category)}</span>
        ${disc > 0 ? `<span class="save-badge">-${disc}%</span>` : ""}
        ${prod.badge ? `<span class="active-filter-tag">${esc(prod.badge)}</span>` : ""}
      `;
    }

    const titleEl = $("#modal-title");
    if (titleEl) titleEl.textContent = prod.title;
    const ratingEl = $(".modal-rating", modal);
    if (ratingEl) ratingEl.innerHTML = `<span class="stars-gold">${formatStars(prod.rating)}</span> <strong>${prod.rating || 4.8}</strong> (${prod.reviews || 0} avis)`;
    const priceEl = $("#modal-price");
    if (priceEl) priceEl.textContent = formatFCFA(prod.price);
    const oldEl = $(".modal-prices .price-old", modal);
    if (oldEl) {
      oldEl.textContent = disc > 0 ? formatFCFA(prod.oldPrice) : "";
      oldEl.classList.toggle("hidden", disc <= 0);
    }
    const saveEl = $(".modal-prices .save-badge", modal);
    if (saveEl) {
      saveEl.textContent = disc > 0 ? `Économise ${formatFCFA(prod.oldPrice - prod.price)}` : "";
      saveEl.classList.toggle("hidden", disc <= 0);
    }
    const descEl = $(".modal-desc", modal);
    if (descEl) descEl.textContent = prod.desc || "";
    const specsEl = $(".modal-specs", modal);
    if (specsEl) specsEl.innerHTML = (prod.specs || []).map((s) => `<li>${esc(s)}</li>`).join("");

    // Couleurs
    const swatches = $(".color-swatches", modal);
    if (swatches) {
      const colors = prod.colors?.length ? prod.colors : [C.noir];
      swatches.innerHTML = colors.map((c, i) => `
        <button type="button" class="color-swatch ${i === 0 ? "active" : ""}" data-color-idx="${i}"
          title="${esc(c.name)}" style="background:${esc(c.hex)}"></button>
      `).join("");
      const colorLabel = $(".variant-label strong[data-color-label]", modal) || $(".color-swatches", modal).previousElementSibling?.querySelector("strong");
      if (colorLabel) colorLabel.textContent = colors[0].name;
    }

    // Tailles
    const sizeContainer = $(".variant-group .card-sizes", modal) || $("#modal-sizes");
    if (sizeContainer) {
      sizeContainer.innerHTML = (prod.sizes || ["Unique"]).map((sz) => `
        <button type="button" class="size-btn ${sz === state.modalSize ? "active" : ""}"
          data-modal-size="${esc(sz)}" ${prod.stock <= 0 ? "disabled" : ""}>${esc(sz)}</button>
      `).join("");
      const sizeLabel = sizeContainer.previousElementSibling?.querySelector("strong");
      if (sizeLabel) sizeLabel.textContent = state.modalSize;
    }

    const qtyVal = $("#modal-qty-val");
    if (qtyVal) qtyVal.textContent = "1";
    const stockPill = $(".stock-pill", modal);
    if (stockPill) {
      stockPill.className = `stock-pill ${prod.stock <= 0 ? "out" : prod.stock <= CONFIG.lowStockThreshold ? "low" : ""}`;
      stockPill.textContent = prod.stock <= 0 ? "Rupture de stock" : prod.stock <= CONFIG.lowStockThreshold ? `Stock limité : ${prod.stock} restants` : `En stock (${prod.stock})`;
    }

    const addBtn = $(".modal-cta-stack .btn-primary", modal);
    if (addBtn) {
      addBtn.disabled = prod.stock <= 0;
      addBtn.textContent = prod.stock > 0 ? "Ajouter au panier" : "Indisponible";
    }
    const favAux = $(".modal-aux-row .aux-btn[data-modal-fav], .modal-aux-row .aux-btn", modal);
    if (favAux) {
      const isFav = state.favs.includes(prod.id);
      favAux.classList.toggle("is-fav", isFav);
      favAux.textContent = isFav ? "♥ Dans mes favoris" : "♡ Ajouter aux favoris";
    }

    openModal(modal);
  };

  const initModalZoom = () => {
    const wrap = $(".modal-main-img-wrap");
    const img = $("#modal-main-img");
    if (!wrap || !img || prefersReducedMotion()) return;
    wrap.addEventListener("mousemove", (e) => {
      const r = wrap.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * 100;
      const y = ((e.clientY - r.top) / r.height) * 100;
      img.style.transformOrigin = `${x}% ${y}%`;
      img.style.transform = "scale(1.85)";
    });
    wrap.addEventListener("mouseleave", () => {
      img.style.transform = "";
      img.style.transformOrigin = "center";
    });
  };

  /* ------------------------------------------------------------------------
     12. PANIER, LIVRAISON 14 RÉGIONS, PROMO & WHATSAPP
     ------------------------------------------------------------------------ */
  const getDeliveryFee = (regionName, mode, subtotal) => {
    const reg = REGIONS.find((r) => r.name === regionName) || REGIONS[0];
    let fee = reg[mode] ?? reg.domicile;
    if (reg.name === "Saint-Louis" && subtotal >= CONFIG.freeShippingThreshold) {
      fee = 0;
    }
    return { fee, eta: reg.eta, region: reg.name };
  };

  const getCartTotals = () => {
    const subtotal = state.cart.reduce((sum, item) => {
      const p = state.products.find((x) => x.id === item.id);
      return sum + (p ? p.price * item.qty : 0);
    }, 0);

    let discount = 0;
    let promoValid = false;
    const codeKey = (state.promoCode || "").trim().toUpperCase();
    const promo = PROMO_CODES[codeKey];
    if (promo && subtotal >= promo.minSubtotal) {
      promoValid = true;
      discount = promo.type === "percent" ? Math.round((subtotal * promo.value) / 100) : promo.value;
      discount = Math.min(discount, subtotal);
    }

    const afterDiscount = Math.max(0, subtotal - discount);
    const { fee, eta, region } = getDeliveryFee(state.checkout.region, state.checkout.mode, afterDiscount);
    const delivery = state.cart.length ? fee : 0;
    const total = afterDiscount + delivery;
    const totalItems = state.cart.reduce((s, it) => s + it.qty, 0);

    return { subtotal, discount, promoValid, codeKey, promo, delivery, eta, region, total, totalItems };
  };

  const saveCart = () => {
    writeStorage(STORAGE_KEYS.cart, state.cart);
    updateBadges();
    renderCartDrawer();
  };

  const addToCart = (id, qty = 1, size = null, color = null) => {
    const prod = state.products.find((x) => x.id === Number(id));
    if (!prod || prod.stock <= 0) {
      showToast("Cet article est actuellement en rupture.", "warning");
      return;
    }
    const chosenSize = size || state.selectedSizes[prod.id] || prod.sizes?.[0] || "Unique";
    const chosenColor = color || prod.colors?.[0]?.name || "Standard";
    const existing = state.cart.find((it) => it.id === prod.id && it.size === chosenSize && it.color === chosenColor);

    if (existing) {
      if (existing.qty + qty > prod.stock) {
        existing.qty = prod.stock;
        showToast(`Quantité limitée au stock disponible (${prod.stock}).`, "warning");
      } else {
        existing.qty += qty;
        showToast(`${prod.title} (×${existing.qty}) dans le panier.`, "success");
      }
    } else {
      state.cart.push({ id: prod.id, qty: Math.min(qty, prod.stock), size: chosenSize, color: chosenColor });
      showToast(`${prod.title} ajouté au panier !`, "success");
    }
    saveCart();
  };

  const updateBadges = () => {
    const count = state.cart.reduce((s, i) => s + i.qty, 0);
    const favCount = state.favs.length;
    const cartBadge = $("#cart-count") || $(".cart-pill-btn .count-badge");
    const mobBadge = $("#mob-cart-badge");
    const favBadge = $("#wishlist-count", "#fav-count") || $("#fav-toggle-btn .count-badge");
    if (cartBadge) cartBadge.textContent = String(count);
    if (mobBadge) mobBadge.textContent = String(count);
    if (favBadge) favBadge.textContent = String(favCount);
  };

  const renderCartDrawer = () => {
    const drawer = getCartDrawer();
    if (!drawer) return;

    const listEl = $(".cart-items", drawer);
    const progText = $("#delivery-progress-text");
    const progFill = $(".progress-fill", drawer);
    const headSub = $("#cart-head-sub", drawer);
    const totals = getCartTotals();
    if (headSub) headSub.textContent = `${totals.totalItems} article${totals.totalItems > 1 ? "s" : ""} sélectionné${totals.totalItems > 1 ? "s" : ""}`;

    if (progText && progFill) {
      const pct = Math.min(100, Math.round(((totals.subtotal - totals.discount) / CONFIG.freeShippingThreshold) * 100));
      progFill.style.width = `${Math.max(0, pct)}%`;
      progFill.classList.toggle("done", pct >= 100);
      if (pct >= 100) {
        progText.textContent = "Livraison Saint-Louis offerte débloquée !";
      } else {
        const remain = Math.max(0, CONFIG.freeShippingThreshold - (totals.subtotal - totals.discount));
        progText.textContent = `Plus que ${formatFCFA(remain)} pour la livraison offerte à Saint-Louis.`;
      }
    }

    if (listEl) {
      if (!state.cart.length) {
        listEl.innerHTML = `<div class="cart-empty">Ton panier est vide.<br><small>Ajoute une pièce BessBi pour commander en 1 clic sur WhatsApp.</small></div>`;
      } else {
        listEl.innerHTML = state.cart.map((item, idx) => {
          const prod = state.products.find((x) => x.id === item.id);
          if (!prod) return "";
          return `
            <div class="cart-item">
              <img class="cart-item-img" src="${esc(getProductImage(prod))}" alt="${esc(prod.title)}" data-img-fallback="invisible">
              <div style="min-width:0">
                <div class="cart-item-title">${esc(prod.title)}</div>
                <div class="cart-item-meta">${esc(item.size)} • ${esc(item.color)}</div>
                <div class="cart-item-price">${formatFCFA(prod.price * item.qty)}</div>
                <div class="cart-item-controls">
                  <button type="button" data-cart-dec="${idx}" aria-label="Diminuer">−</button>
                  <span>${item.qty}</span>
                  <button type="button" data-cart-inc="${idx}" aria-label="Augmenter">+</button>
                </div>
              </div>
              <button type="button" class="cart-item-remove" data-cart-del="${idx}">Retirer</button>
            </div>
          `;
        }).join("");
      }
    }

    const promoInput = $("#cart-promo-input");
    if (promoInput && document.activeElement !== promoInput) {
      promoInput.value = state.promoCode || "";
    }
    const promoMsg = $(".promo-msg", drawer);
    if (promoMsg) {
      if (!state.promoCode) {
        promoMsg.textContent = "";
        promoMsg.className = "promo-msg hidden";
      } else if (totals.promoValid) {
        promoMsg.textContent = `✓ Code ${totals.codeKey} appliqué (${totals.promo.label})`;
        promoMsg.className = "promo-msg ok";
      } else {
        promoMsg.textContent = "Code invalide ou montant minimum non atteint.";
        promoMsg.className = "promo-msg err";
      }
    }

    const nameInp = $("#cart-customer-name", drawer);
    const phoneInp = $("#cart-customer-phone", drawer);
    const addrInp = $("#cart-customer-address", drawer);
    if (nameInp && document.activeElement !== nameInp) nameInp.value = state.checkout.name || "";
    if (phoneInp && document.activeElement !== phoneInp) phoneInp.value = state.checkout.phone || "";
    if (addrInp && document.activeElement !== addrInp) addrInp.value = state.checkout.address || "";

    const payWrap = $("#cart-payment-pills", drawer) || $(".payment-pills", drawer);
    if (payWrap && !payWrap.children.length) {
      payWrap.innerHTML = PAYMENT_METHODS.map((m) => `
        <button type="button" class="payment-pill" data-payment="${esc(m.id)}">${esc(m.label)}</button>
      `).join("");
    }
    $$(".payment-pill", drawer).forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.payment === state.checkout.payment);
    });
    const payInfo = $(".payment-info", drawer);
    const pm = PAYMENT_METHODS.find((m) => m.id === state.checkout.payment) || PAYMENT_METHODS[0];
    if (payInfo) payInfo.textContent = pm.info;

    const totalLines = $$(".cart-totals .total-line strong", drawer);
    const subEl = $("#cart-subtotal") || totalLines[0];
    const discRow = $("#cart-discount-row", drawer);
    const discEl = $("#cart-discount") || $(".cart-totals .total-line.discount strong", drawer);
    const delEl = $("#cart-shipping", "#cart-delivery") || totalLines[totalLines.length - 2];
    const grandEl = $("#cart-total") || $(".cart-totals .total-line.grand strong", drawer);

    if (subEl) subEl.textContent = formatFCFA(totals.subtotal);
    if (discRow) discRow.classList.toggle("hidden", totals.discount <= 0);
    if (discEl) discEl.textContent = totals.discount > 0 ? `-${formatFCFA(totals.discount)}` : "0 FCFA";
    if (delEl) delEl.textContent = state.cart.length ? (totals.delivery === 0 ? "Offerte" : formatFCFA(totals.delivery)) : "0 FCFA";
    if (grandEl) grandEl.textContent = formatFCFA(totals.total);
  };

  const buildOrderMessage = () => {
    const t = getCartTotals();
    const ref = `BB-${String(Math.floor(1000 + Math.random() * 9000))}`;
    const modeLabel = (DELIVERY_MODES.find((m) => m.id === state.checkout.mode) || DELIVERY_MODES[0]).label;
    const payLabel = (PAYMENT_METHODS.find((p) => p.id === state.checkout.payment) || PAYMENT_METHODS[0]).label;

    const lines = state.cart.map((it, i) => {
      const prod = state.products.find((x) => x.id === it.id);
      if (!prod) return "";
      const imgUrl = getProductImageUrl(prod);
      return `${i + 1}. ${prod.title} (${it.size} / ${it.color}) x${it.qty} — ${formatFCFA(prod.price * it.qty)}\n   Photo : ${imgUrl}`;
    }).filter(Boolean);

    return [
      `Bonjour BessBi ! Je souhaite commander (${ref}) :`,
      "",
      ...lines,
      "",
      `Sous-total : ${formatFCFA(t.subtotal)}`,
      t.discount > 0 ? `Réduction (${t.codeKey}) : -${formatFCFA(t.discount)}` : null,
      `Livraison (${t.region} — ${modeLabel}) : ${t.delivery === 0 ? "Offerte" : formatFCFA(t.delivery)}`,
      `TOTAL À PAYER : ${formatFCFA(t.total)}`,
      `Paiement : ${payLabel}`,
      "",
      `Client : ${state.checkout.name || "À préciser"}`,
      `Téléphone : ${state.checkout.phone || "À préciser"}`,
      `Adresse / Repère : ${state.checkout.address || "À préciser"}`
    ].filter((line) => line !== null).join("\n");
  };

  const toggleFavorite = (id) => {
    const numId = Number(id);
    if (state.favs.includes(numId)) {
      state.favs = state.favs.filter((f) => f !== numId);
      showToast("Retiré des favoris.", "info");
    } else {
      state.favs.push(numId);
      showToast("Ajouté à tes favoris ♥", "success");
    }
    writeStorage(STORAGE_KEYS.favs, state.favs);
    updateBadges();
    renderCatalog();
    renderFavDrawer();
  };

  const renderFavDrawer = () => {
    const drawer = getFavDrawer();
    if (!drawer) return;
    const container = $(".cart-items", drawer);
    if (!container) return;
    const items = state.favs.map((id) => state.products.find((p) => p.id === id)).filter(Boolean);
    if (!items.length) {
      container.innerHTML = `<div class="cart-empty">Aucun favori pour l'instant.<br><small>Clique sur ♡ pour sauvegarder tes coups de cœur.</small></div>`;
      return;
    }
    container.innerHTML = items.map((prod) => `
      <div class="cart-item">
        <img class="cart-item-img" src="${esc(getProductImage(prod))}" alt="${esc(prod.title)}" data-img-fallback="invisible">
        <div style="min-width:0">
          <div class="cart-item-title">${esc(prod.title)}</div>
          <div class="cart-item-price">${formatFCFA(prod.price)}</div>
          <div style="display:flex;gap:8px;margin-top:6px">
            <button type="button" class="btn-dark-sm" style="padding:5px 10px;font-size:0.74rem" data-add-cart="${prod.id}">Ajouter</button>
            <button type="button" class="btn-outline-sm" style="padding:5px 10px;font-size:0.74rem" data-open-product="${prod.id}">Voir</button>
          </div>
        </div>
        <button type="button" class="cart-item-remove" data-toggle-fav="${prod.id}">Retirer</button>
      </div>
    `).join("");
  };

  /* ------------------------------------------------------------------------
     13. ESTIMATEUR 14 RÉGIONS, AVIS & FAQ
     ------------------------------------------------------------------------ */
  const renderDeliveryEstimator = () => {
    const chips = $(".region-chips");
    const estReg = $("#est-region");
    const estMode = $("#est-mode");
    const cartReg = $("#cart-region") || $(".checkout-fields select[name='region']");
    const cartMode = $("#cart-delivery-mode") || $(".checkout-fields select[name='mode']");

    if (estReg && !estReg.options.length) {
      estReg.innerHTML = REGIONS.map((r) => `<option value="${esc(r.name)}">${esc(r.name)}</option>`).join("");
    }
    if (estMode && !estMode.options.length) {
      estMode.innerHTML = DELIVERY_MODES.map((m) => `<option value="${esc(m.id)}">${esc(m.label)}</option>`).join("");
    }
    if (cartReg && !cartReg.options.length) {
      cartReg.innerHTML = REGIONS.map((r) => `<option value="${esc(r.name)}">${esc(r.name)}</option>`).join("");
    }
    if (cartMode && !cartMode.options.length) {
      cartMode.innerHTML = DELIVERY_MODES.map((m) => `<option value="${esc(m.id)}">${esc(m.label)}</option>`).join("");
    }

    if (estReg) estReg.value = state.checkout.region;
    if (estMode) estMode.value = state.checkout.mode;
    if (cartReg) cartReg.value = state.checkout.region;
    if (cartMode) cartMode.value = state.checkout.mode;

    if (chips) {
      chips.innerHTML = REGIONS.map((r) => `
        <button type="button" class="region-chip ${r.name === state.checkout.region ? "active" : ""}"
          data-region="${esc(r.name)}">${esc(r.name)}</button>
      `).join("");
    }
    updateDeliveryEstimateReadout();
  };

  const updateDeliveryEstimateReadout = () => {
    const priceEl = $("#est-price");
    const etaEl = $("#est-eta");
    const { fee, eta, region } = getDeliveryFee(state.checkout.region, state.checkout.mode, 0);
    if (priceEl) priceEl.textContent = formatFCFA(fee);
    if (etaEl) etaEl.textContent = `Délai : ${eta}`;
    $$(".region-chip").forEach((ch) => ch.classList.toggle("active", ch.dataset.region === region));
  };

  const renderReviewsAndFaq = () => {
    const revGrid = $(".reviews-grid");
    if (revGrid && !revGrid.children.length) {
      revGrid.innerHTML = CUSTOMER_REVIEWS.map((r) => `
        <article class="review-card reveal">
          <div class="review-head">
            <div class="review-avatar">${esc(r.name.slice(0, 2).toUpperCase())}</div>
            <div class="review-meta">
              <strong>${esc(r.name)}</strong>
              <span>${esc(r.city)}</span>
            </div>
            <span class="review-verified">Achat vérifié</span>
          </div>
          <div class="stars-gold">${formatStars(r.rating)}</div>
          <p class="review-text">« ${esc(r.text)} »</p>
          <div class="review-product">✦ ${esc(r.product)}</div>
        </article>
      `).join("");
    }

    const faqList = $(".faq-list");
    if (faqList && !faqList.children.length) {
      faqList.innerHTML = FAQ_ITEMS.map((item) => `
        <article class="faq-item reveal">
          <button type="button" class="faq-q">
            <span>${esc(item.q)}</span>
            <span class="faq-icon">+</span>
          </button>
          <div class="faq-a"><p>${esc(item.a)}</p></div>
        </article>
      `).join("");
    }
  };

  /* ------------------------------------------------------------------------
     14. MODE VENDEUR SÉCURISÉ (désactivé en version publique) : KPIs, CRUD, EXPORT/IMPORT JSON
     ------------------------------------------------------------------------ */
  const syncSellerModeUI = () => {
    const btn = $("#seller-toggle-btn");
    const icon = $("#seller-lock-icon");
    const bar = $("#seller-bar", ".seller-bar");
    if (btn) btn.classList.toggle("is-unlocked", state.sellerUnlocked);
    if (icon) icon.textContent = state.sellerUnlocked ? "🔓" : "🔒";
    if (bar) bar.classList.toggle("hidden", !state.sellerUnlocked);
    if (state.sellerUnlocked) updateSellerKpis();
  };

  const updateSellerKpis = () => {
    const pubEl = $("#kpi-published");
    const draftEl = $("#kpi-drafts");
    const avgEl = $("#kpi-avg-margin");
    const alertEl = $("#kpi-alerts");
    const published = state.products.filter((p) => p.published).length;
    const drafts = state.products.filter((p) => !p.published).length;
    const avgMargin = state.products.length
      ? Math.round(state.products.reduce((s, p) => s + calcNetMargin(p).net, 0) / state.products.length)
      : 0;
    const alerts = state.products.filter((p) => {
      const { net } = calcNetMargin(p);
      return p.stock <= CONFIG.lowStockThreshold || net < 3000;
    }).length;
    if (pubEl) pubEl.textContent = String(published);
    if (draftEl) draftEl.textContent = String(drafts);
    if (avgEl) avgEl.textContent = formatFCFA(avgMargin);
    if (alertEl) alertEl.textContent = String(alerts);
  };

  const ensureSellerForm = (modal) => {
    let form = $("form", modal);
    if (form && form.elements.length > 3) return form;
    const dialog = $(".seller-edit-dialog", modal) || modal;
    const existing = $("#seller-edit-form", dialog);
    if (existing) return existing;
    dialog.insertAdjacentHTML("beforeend", `
      <form id="seller-edit-form" class="form-grid-2">
        <div class="form-field span-2"><label>Nom du produit</label><input name="title" required></div>
        <div class="form-field"><label>Catégorie</label><select name="category">${CATEGORIES.filter((c) => c.id !== "all").map((c) => `<option value="${c.id}">${c.label}</option>`).join("")}</select></div>
        <div class="form-field"><label>Badge (optionnel)</label><input name="badge" placeholder="Tendance, Promo..."></div>
        <div class="form-field"><label>Prix de vente (FCFA)</label><input name="price" type="number" min="0" required></div>
        <div class="form-field"><label>Prix fournisseur (FCFA)</label><input name="costPrice" type="number" min="0" required></div>
        <div class="form-field"><label>Ancien prix barré (FCFA)</label><input name="oldPrice" type="number" min="0"></div>
        <div class="form-field"><label>Stock disponible</label><input name="stock" type="number" min="0" required></div>
        <div class="form-field"><label>Tailles (séparées par virgule)</label><input name="sizes" placeholder="S, M, L, XL"></div>
        <div class="form-field"><label>Chemin image</label><input name="image" placeholder="images/mode/bb-001.jpg"></div>
        <div class="form-field span-2"><label>Description</label><textarea name="desc" rows="2"></textarea></div>
        <div class="form-field span-2"><div class="margin-preview" id="seller-margin-preview">Marge nette calculée automatiquement.</div></div>
        <div class="form-field span-2 form-checks">
          <label class="check-inline"><input type="checkbox" name="published"> Publié en ligne</label>
          <label class="check-inline"><input type="checkbox" name="confirmed"> Prix confirmé</label>
          <label class="check-inline"><input type="checkbox" name="bestseller"> Mettre en Tendance</label>
        </div>
        <div class="seller-form-footer span-2">
          <button type="button" class="btn-text-danger" id="seller-delete-btn">Supprimer</button>
          <span class="spacer"></span>
          <button type="button" class="btn-outline-sm" data-close-modal>Annuler</button>
          <button type="submit" class="btn-primary">Enregistrer</button>
        </div>
      </form>
    `);
    return $("#seller-edit-form", dialog);
  };

  const openSellerEditModal = (productId = null) => {
    const modal = getSellerEditModal();
    if (!modal) return;
    const form = ensureSellerForm(modal);
    state.editingProductId = productId ? Number(productId) : null;
    const prod = state.editingProductId ? state.products.find((p) => p.id === state.editingProductId) : null;

    const titleEl = $("#seller-edit-title");
    if (titleEl) titleEl.textContent = prod ? `Modifier : ${prod.title}` : "Ajouter un produit";

    const getField = (name, id) => form.elements[name] || (id ? form.querySelector(`#${id}`) : null);
    const setVal = (name, id, val) => {
      const f = getField(name, id);
      if (!f) return;
      if (f.type === "checkbox") f.checked = Boolean(val);
      else f.value = val ?? "";
    };

    setVal("title", "se-title", prod?.title || "");
    setVal("category", "se-category", prod?.category || "mode");
    setVal("badge", "se-badge", prod?.badge || "");
    setVal("price", "se-price", prod?.price ?? 10000);
    setVal("costPrice", "se-cost", prod?.costPrice ?? 6000);
    setVal("oldPrice", "se-old-price", prod?.oldPrice ?? 0);
    setVal("stock", "se-stock", prod?.stock ?? 5);
    setVal("sizes", "se-sizes", prod?.sizes?.join(", ") || "Unique");
    setVal("colors", "se-colors", (prod?.colors || []).map((c) => `${c.name}:${c.hex}`).join(", "));
    setVal("image", "se-images", (prod?.images || []).join(", "));
    setVal("desc", "se-desc", prod?.desc || "");
    setVal("published", null, prod ? prod.published : true);
    setVal("draft", "se-draft", prod ? !prod.published : false);
    setVal("confirmed", "se-confirmed", prod ? prod.confirmed : false);
    setVal("bestseller", null, prod ? prod.bestseller : false);

    const delBtn = $("#se-delete-btn", form) || $("#seller-delete-btn", form);
    if (delBtn) delBtn.classList.toggle("hidden", !prod);

    const updateMarginPreview = () => {
      const pv = $("#se-margin-preview", form) || $("#seller-margin-preview", form) || $(".margin-preview", form);
      if (!pv) return;
      const sale = Number(getField("price", "se-price")?.value || 0);
      const cost = Number(getField("costPrice", "se-cost")?.value || 0);
      const net = sale - cost - CONFIG.packagingCost;
      const pct = sale > 0 ? Math.round((net / sale) * 100) : 0;
      pv.className = `margin-preview ${pct >= CONFIG.lowMarginPercent && net >= 3000 ? "ok" : "warn"}`;
      pv.textContent = `Marge nette estimée (après emballage ${formatFCFA(CONFIG.packagingCost)}) : ${formatFCFA(net)} (${pct} %)`;
    };
    updateMarginPreview();
    form.oninput = updateMarginPreview;

    form.onsubmit = (e) => {
      e.preventDefault();
      const catVal = getField("category", "se-category")?.value || "mode";
      const rawSizes = String(getField("sizes", "se-sizes")?.value || "Unique")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const rawColors = String(getField("colors", "se-colors")?.value || "")
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean)
        .map((item) => {
          const [name, hex] = item.split(":").map((s) => s.trim());
          return name ? { name, hex: hex || "#1c1f24" } : null;
        })
        .filter(Boolean);
      const rawImages = String(getField("image", "se-images")?.value || "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const draftField = getField("draft", "se-draft");
      const pubField = getField("published", null);
      const isPublished = draftField ? !draftField.checked : Boolean(pubField?.checked);
      const data = {
        title: getField("title", "se-title")?.value.trim() || "Nouveau produit",
        category: catVal,
        badge: getField("badge", "se-badge")?.value.trim() || "",
        price: Number(getField("price", "se-price")?.value || 0),
        costPrice: Number(getField("costPrice", "se-cost")?.value || 0),
        oldPrice: Number(getField("oldPrice", "se-old-price")?.value || 0),
        stock: Number(getField("stock", "se-stock")?.value || 0),
        sizes: rawSizes.length ? rawSizes : ["Unique"],
        colors: rawColors.length ? rawColors : (prod?.colors?.length ? prod.colors : [C.noir]),
        images: rawImages.length ? rawImages : [`images/${catVal}/nouveau.jpg`],
        desc: getField("desc", "se-desc")?.value.trim() || "",
        published: isPublished,
        confirmed: Boolean(getField("confirmed", "se-confirmed")?.checked),
        bestseller: Boolean(getField("bestseller", null)?.checked ?? prod?.bestseller)
      };

      if (prod) {
        Object.assign(prod, data);
        showToast("Produit mis à jour.", "success");
      } else {
        const nextId = Math.max(0, ...state.products.map((x) => x.id)) + 1;
        state.products.unshift({
          id: nextId,
          sku: `BB-${String(nextId).padStart(3, "0")}`,
          rating: 5.0,
          reviews: 0,
          colors: [C.noir],
          specs: ["Disponible sur commande BessBi"],
          supplier: "Fournisseur partenaire",
          createdAt: Date.now(),
          ...data
        });
        showToast("Nouveau produit ajouté au catalogue !", "success");
      }
      writeStorage(STORAGE_KEYS.catalog, state.products);
      closeModal(modal);
      renderCatalog();
      renderBestsellers();
      updateSellerKpis();
    };

    if (delBtn) {
      delBtn.onclick = () => {
        if (!prod || !confirm(`Supprimer « ${prod.title} » ?`)) return;
        state.products = state.products.filter((x) => x.id !== prod.id);
        state.cart = state.cart.filter((c) => c.id !== prod.id);
        writeStorage(STORAGE_KEYS.catalog, state.products);
        writeStorage(STORAGE_KEYS.cart, state.cart);
        closeModal(modal);
        renderCatalog();
        renderBestsellers();
        renderCartDrawer();
        updateBadges();
        updateSellerKpis();
        showToast("Produit supprimé.", "info");
      };
    }

    openModal(modal);
  };

  const exportCatalogJson = () => {
    const blob = new Blob([JSON.stringify(state.products, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `bessbi-catalogue-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    showToast("Export JSON téléchargé.", "success");
  };

  const importCatalogJson = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!Array.isArray(parsed) || !parsed.length) throw new Error("Format invalide");
        state.products = parsed;
        writeStorage(STORAGE_KEYS.catalog, state.products);
        renderCatalog();
        renderBestsellers();
        updateSellerKpis();
        showToast(`${parsed.length} articles importés avec succès !`, "success");
      } catch {
        showToast("Fichier JSON invalide.", "error");
      }
    };
    reader.readAsText(file);
  };

  /* ------------------------------------------------------------------------
     15. SCROLL REVEAL & RETOUR EN HAUT
     ------------------------------------------------------------------------ */
  const initScrollAndReveal = () => {
    const backBtn = $(".back-to-top");
    window.addEventListener("scroll", () => {
      if (backBtn) backBtn.classList.toggle("hidden", window.scrollY < 420);
    }, { passive: true });
    backBtn?.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

    const targets = $$(".reveal");
    if (!targets.length) return;
    if (!("IntersectionObserver" in window) || prefersReducedMotion()) {
      targets.forEach((el) => el.classList.add("is-visible"));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          en.target.classList.add("is-visible");
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.12 });
    targets.forEach((el) => io.observe(el));
  };

  /* ------------------------------------------------------------------------
     16. ÉCOUTEURS D'ÉVÉNEMENTS GLOBAUX (DÉLÉGATION PROPRE)
     ------------------------------------------------------------------------ */
  const bindEvents = () => {
    // Délégation globale clics
    document.addEventListener("click", (e) => {
      const target = e.target;

      // Palettes (boutons uniquement, jamais <html> qui porte aussi data-palette)
      const palBtn = target.closest("button[data-palette]");
      if (palBtn) {
        applyPalette(palBtn.dataset.palette);
        $(".palette-popover")?.classList.add("hidden");
        showToast(`Thème « ${PALETTES.find((p) => p.id === state.palette)?.label || state.palette} » activé.`);
        return;
      }

      // Bouton menu palette header
      if (target.closest("#palette-toggle-btn, .palette-menu-anchor > button")) {
        $(".palette-popover")?.classList.toggle("hidden");
        return;
      }
      if (!target.closest(".palette-menu-anchor")) {
        $(".palette-popover")?.classList.add("hidden");
      }

      // Catégories
      const catBtn = target.closest(".cat-pill[data-category]");
      if (catBtn) {
        state.category = catBtn.dataset.category;
        renderCategoryTabs();
        renderCatalog();
        $(".filter-toolbar", ".products-grid")?.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }

      // Lookbook, cartes latérales Hero & liens footer
      const lookBtn = target.closest("[data-quick-cat], [data-go-category]");
      if (lookBtn) {
        const cat = lookBtn.dataset.quickCat || lookBtn.dataset.goCategory || "all";
        state.category = cat;
        renderCategoryTabs();
        renderCatalog();
        $(".filter-toolbar", ".products-grid")?.scrollIntoView({ behavior: "smooth" });
        return;
      }

      // Navigation fluide (footer)
      const scrollBtn = target.closest("[data-scroll]");
      if (scrollBtn) {
        const dest = document.getElementById(scrollBtn.dataset.scroll);
        dest?.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }

      // Actions Hero
      const heroAct = target.closest("[data-hero-action]");
      if (heroAct) {
        handleHeroAction(heroAct.dataset.heroAction);
        return;
      }
      if (target.closest(".hero-prev")) { setHeroSlide(state.heroIndex - 1); return; }
      if (target.closest(".hero-next")) { setHeroSlide(state.heroIndex + 1); return; }
      const dot = target.closest(".hero-dot[data-dot]");
      if (dot) { setHeroSlide(Number(dot.dataset.dot)); return; }

      // Copier code promo
      const coupon = target.closest(".coupon-chip");
      if (coupon) {
        const code = coupon.dataset.code || coupon.textContent.replace(/[^\w-]/g, "").trim();
        copyText(code, `Code ${code} copié ! Colle-le dans ton panier.`);
        return;
      }

      // Filtres rapides
      const qf = target.closest(".filter-chip[data-filter]");
      if (qf) {
        const nextFilter = qf.dataset.filter;
        state.quickFilter = state.quickFilter === nextFilter ? "all" : nextFilter;
        syncQuickFilterUI();
        renderCatalog();
        return;
      }

      // Vue grille / compact
      const viewBtn = target.closest(".view-btn[data-view]");
      if (viewBtn) {
        state.viewMode = viewBtn.dataset.view;
        $$(".view-btn").forEach((b) => b.classList.toggle("active", b.dataset.view === state.viewMode));
        renderCatalog();
        return;
      }

      // Retirer filtre actif / reset
      const clr = target.closest("[data-clear-filter]");
      if (clr) {
        const k = clr.dataset.clearFilter;
        if (k === "category") state.category = "all";
        if (k === "search") { state.search = ""; const inp = $("#search-input"); if (inp) inp.value = ""; }
        if (k === "quick") state.quickFilter = "all";
        if (k === "price") { state.maxPrice = 50000; const rng = $("#price-range"); if (rng) rng.value = "50000"; const prLabel = $("#price-range-val, .price-slider-wrap strong"); if (prLabel) prLabel.textContent = formatFCFA(50000); }
        if (k === "seller") state.sellerFilter = "all";
        renderCategoryTabs();
        syncQuickFilterUI();
        renderCatalog();
        return;
      }
      if (target.closest(".btn-link-reset, #reset-filters-btn, #empty-reset-btn")) {
        state.category = "all";
        state.search = "";
        state.quickFilter = "all";
        state.maxPrice = 50000;
        state.sort = "featured";
        state.sellerFilter = "all";
        const inp = $("#search-input"); if (inp) inp.value = "";
        const rng = $("#price-range"); if (rng) rng.value = "50000";
        const prLabel = $("#price-range-val, .price-slider-wrap strong"); if (prLabel) prLabel.textContent = formatFCFA(50000);
        const sortSel = $("#sort-select"); if (sortSel) sortSel.value = "featured";
        renderCategoryTabs();
        syncQuickFilterUI();
        renderCatalog();
        return;
      }

      // Sélection taille sur carte
      const szBtn = target.closest("[data-pick-size]");
      if (szBtn) {
        state.selectedSizes[szBtn.dataset.productId] = szBtn.dataset.pickSize;
        renderCatalog();
        return;
      }

      // Favori
      const favBtn = target.closest("[data-toggle-fav]");
      if (favBtn) {
        e.stopPropagation();
        toggleFavorite(favBtn.dataset.toggleFav);
        return;
      }

      // Ajout panier rapide
      const addBtn = target.closest("[data-add-cart]");
      if (addBtn) {
        e.stopPropagation();
        addToCart(addBtn.dataset.addCart, 1);
        return;
      }

      // Édition vendeur depuis carte
      const editBtn = target.closest("[data-edit-product]");
      if (editBtn) {
        e.stopPropagation();
        openSellerEditModal(editBtn.dataset.editProduct);
        return;
      }

      // Ouverture aperçu produit
      const openProd = target.closest("[data-open-product]");
      if (openProd) {
        $(".search-suggestions")?.classList.add("hidden");
        openProductModal(openProd.dataset.openProduct);
        return;
      }

      // Miniatures / couleurs / tailles dans modale produit
      const thumb = target.closest(".thumb-btn[data-thumb-src]");
      if (thumb) {
        const mainImg = $("#modal-main-img");
        if (mainImg) mainImg.src = thumb.dataset.thumbSrc;
        $$(".thumb-btn").forEach((b) => b.classList.remove("active"));
        thumb.classList.add("active");
        return;
      }
      const cSwatch = target.closest(".color-swatch[data-color-idx]");
      if (cSwatch) {
        state.modalColorIdx = Number(cSwatch.dataset.colorIdx);
        $$(".color-swatch").forEach((s) => s.classList.remove("active"));
        cSwatch.classList.add("active");
        const prod = state.products.find((p) => p.id === state.activeModalProductId);
        const colName = prod?.colors?.[state.modalColorIdx]?.name || "";
        const lbl = cSwatch.closest(".variant-group")?.querySelector(".variant-label strong");
        if (lbl) lbl.textContent = colName;
        return;
      }
      const mSize = target.closest("[data-modal-size]");
      if (mSize) {
        state.modalSize = mSize.dataset.modalSize;
        $$("[data-modal-size]").forEach((b) => b.classList.toggle("active", b.dataset.modalSize === state.modalSize));
        const lbl = mSize.closest(".variant-group")?.querySelector(".variant-label strong");
        if (lbl) lbl.textContent = state.modalSize;
        return;
      }

      // Panier +/-/supprimer
      const dec = target.closest("[data-cart-dec]");
      if (dec) {
        const idx = Number(dec.dataset.cartDec);
        if (state.cart[idx]) {
          state.cart[idx].qty = Math.max(1, state.cart[idx].qty - 1);
          saveCart();
        }
        return;
      }
      const inc = target.closest("[data-cart-inc]");
      if (inc) {
        const idx = Number(inc.dataset.cartInc);
        const it = state.cart[idx];
        const prod = it && state.products.find((p) => p.id === it.id);
        if (it && prod) {
          if (it.qty < prod.stock) it.qty += 1;
          else showToast(`Stock max atteint (${prod.stock}).`, "warning");
          saveCart();
        }
        return;
      }
      const del = target.closest("[data-cart-del]");
      if (del) {
        state.cart.splice(Number(del.dataset.cartDel), 1);
        saveCart();
        return;
      }

      // Choix paiement
      const payPill = target.closest(".payment-pill[data-payment]");
      if (payPill) {
        state.checkout.payment = payPill.dataset.payment;
        writeStorage(STORAGE_KEYS.checkout, state.checkout);
        renderCartDrawer();
        return;
      }

      // Choix région rapide
      const regChip = target.closest(".region-chip[data-region]");
      if (regChip) {
        state.checkout.region = regChip.dataset.region;
        writeStorage(STORAGE_KEYS.checkout, state.checkout);
        renderDeliveryEstimator();
        renderCartDrawer();
        return;
      }

      // FAQ accordéon
      const fq = target.closest(".faq-q");
      if (fq) {
        const item = fq.closest(".faq-item");
        const isOpen = item.classList.contains("open");
        $$(".faq-item.open").forEach((el) => el.classList.remove("open"));
        if (!isOpen) item.classList.add("open");
        return;
      }

      // Fermeture modales / tiroirs
      if (target.matches(".modal-backdrop, .drawer-backdrop") || target.closest(".modal-close, [data-close-modal], [data-close-drawer]")) {
        const overlay = target.closest(".modal, .drawer");
        if (overlay) closeModal(overlay);
        return;
      }
    });

    // Recherche
    $("#search-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      $(".search-suggestions")?.classList.add("hidden");
      $(".filter-toolbar", ".products-grid")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    const searchInput = $("#search-input");
    if (searchInput) {
      searchInput.addEventListener("input", () => {
        state.search = searchInput.value;
        renderSearchSuggestions();
        renderCatalog();
      });
      searchInput.addEventListener("focus", renderSearchSuggestions);
    }
    $("#search-clear")?.addEventListener("click", () => {
      if (searchInput) searchInput.value = "";
      state.search = "";
      renderSearchSuggestions();
      renderCatalog();
    });

    // Prix max & tri
    const priceRange = $("#price-range");
    if (priceRange) {
      const label = $("#price-range-val, .price-slider-wrap strong");
      priceRange.addEventListener("input", () => {
        state.maxPrice = Number(priceRange.value);
        if (label) label.textContent = formatFCFA(state.maxPrice);
        renderCatalog();
      });
    }
    $("#sort-select")?.addEventListener("change", (e) => {
      state.sort = e.target.value;
      renderCatalog();
    });

    // Rail tendances flèches
    const rail = $(".bestsellers-track");
    const arrows = $$(".rail-arrows .round-arrow");
    if (rail && arrows.length >= 2) {
      arrows[0].addEventListener("click", () => rail.scrollBy({ left: -320, behavior: "smooth" }));
      arrows[1].addEventListener("click", () => rail.scrollBy({ left: 320, behavior: "smooth" }));
    }

    // Estimateur livraison
    $("#est-region")?.addEventListener("change", (e) => {
      state.checkout.region = e.target.value;
      writeStorage(STORAGE_KEYS.checkout, state.checkout);
      renderDeliveryEstimator();
      renderCartDrawer();
    });
    $("#est-mode")?.addEventListener("change", (e) => {
      state.checkout.mode = e.target.value;
      writeStorage(STORAGE_KEYS.checkout, state.checkout);
      renderDeliveryEstimator();
      renderCartDrawer();
    });

    // Ouverture tiroirs panier & favoris
    $$("#cart-toggle, #cart-toggle-btn, #mob-cart-btn, .cart-pill-btn, [data-open-cart]").forEach((btn) =>
      btn.addEventListener("click", () => { renderCartDrawer(); openModal(getCartDrawer()); })
    );
    $$("#wishlist-toggle, #fav-toggle-btn, #mob-fav-btn, [data-open-favs]").forEach((btn) =>
      btn.addEventListener("click", () => { renderFavDrawer(); openModal(getFavDrawer()); })
    );
    $("#wishlist-clear-btn")?.addEventListener("click", () => {
      if (!state.favs.length || !confirm("Vider tous tes favoris ?")) return;
      state.favs = [];
      writeStorage(STORAGE_KEYS.favs, state.favs);
      updateBadges();
      renderCatalog();
      renderFavDrawer();
      showToast("Favoris vidés.", "info");
    });

    // Modale produit : quantité & CTA
    const modal = getProductModal();
    if (modal) {
      const qtyBtns = $$(".qty-stepper button", modal);
      const qtyVal = $("#modal-qty-val", modal);
      if (qtyBtns.length >= 2 && qtyVal) {
        qtyBtns[0].addEventListener("click", () => {
          state.modalQty = Math.max(1, state.modalQty - 1);
          qtyVal.textContent = String(state.modalQty);
        });
        qtyBtns[1].addEventListener("click", () => {
          const prod = state.products.find((p) => p.id === state.activeModalProductId);
          const max = prod ? prod.stock : 10;
          state.modalQty = Math.min(max, state.modalQty + 1);
          qtyVal.textContent = String(state.modalQty);
        });
      }
      $(".modal-cta-stack .btn-primary", modal)?.addEventListener("click", () => {
        const prod = state.products.find((p) => p.id === state.activeModalProductId);
        if (!prod) return;
        const colorName = prod.colors?.[state.modalColorIdx]?.name || "Standard";
        addToCart(prod.id, state.modalQty, state.modalSize, colorName);
        closeModal(modal);
      });
      $(".modal-cta-stack .btn-wa-lg", modal)?.addEventListener("click", () => {
        const prod = state.products.find((p) => p.id === state.activeModalProductId);
        if (!prod) return;
        const colorName = prod.colors?.[state.modalColorIdx]?.name || "Standard";
        const imgUrl = getProductImageUrl(prod);
        const msg = `Bonjour BessBi ! Je souhaite commander :\n- ${prod.title}\n- Taille/Format : ${state.modalSize}\n- Couleur : ${colorName}\n- Quantité : ${state.modalQty}\n- Prix unitaire : ${formatFCFA(prod.price)}\nTotal estimé (hors livraison) : ${formatFCFA(prod.price * state.modalQty)}\nPhoto : ${imgUrl}`;
        const openWaSafe = (url) => {
          const w = window.open(url, "_blank", "noopener,noreferrer");
          if (!w) window.location.href = url;
        };
        openWaSafe(buildWaUrl(msg));
      });
      const auxBtns = $$(".modal-aux-row .aux-btn", modal);
      auxBtns[0]?.addEventListener("click", () => {
        if (!state.activeModalProductId) return;
        toggleFavorite(state.activeModalProductId);
        const isFav = state.favs.includes(state.activeModalProductId);
        auxBtns[0].classList.toggle("is-fav", isFav);
        auxBtns[0].textContent = isFav ? "♥ Dans mes favoris" : "♡ Ajouter aux favoris";
      });
      auxBtns[1]?.addEventListener("click", () => {
        const prod = state.products.find((p) => p.id === state.activeModalProductId);
        if (prod) copyText(`${prod.title} — ${formatFCFA(prod.price)} sur BessBi (${CONFIG.whatsappDisplay})`, "Infos produit copiées !");
      });
    }

    // Panier : promo, champs client, vider, reçu & WhatsApp checkout
    const cartDrawer = getCartDrawer();
    if (cartDrawer) {
      $(".promo-box button", cartDrawer)?.addEventListener("click", () => {
        state.promoCode = ($("#cart-promo-input")?.value || "").trim().toUpperCase();
        writeStorage(STORAGE_KEYS.promo, state.promoCode);
        renderCartDrawer();
      });
      $$(".checkout-fields input, .checkout-fields select", cartDrawer).forEach((el) => {
        const handler = () => {
          const map = {
            "cart-name": "name",
            "cart-customer-name": "name",
            "cart-phone": "phone",
            "cart-customer-phone": "phone",
            "cart-region": "region",
            "cart-delivery-mode": "mode",
            "cart-address": "address",
            "cart-customer-address": "address"
          };
          const key = el.name || map[el.id];
          if (key) {
            state.checkout[key] = el.value;
            writeStorage(STORAGE_KEYS.checkout, state.checkout);
            if (key === "region" || key === "mode") renderDeliveryEstimator();
            renderCartDrawer();
          }
        };
        el.addEventListener("input", handler);
        el.addEventListener("change", handler);
      });
      $("#checkout-wa-btn, #cart-wa-btn, .cart-footer-area .btn-wa-lg")?.addEventListener("click", () => {
        if (!state.cart.length) { showToast("Ton panier est vide.", "warning"); return; }
        const waUrl = buildWaUrl(buildOrderMessage());
        const w = window.open(waUrl, "_blank", "noopener,noreferrer");
        if (!w) window.location.href = waUrl;
      });
      $("#print-receipt-btn")?.addEventListener("click", () => {
        if (!state.cart.length) { showToast("Ton panier est vide.", "warning"); return; }
        const w = window.open("", "_blank", "width=460,height=640,noopener,noreferrer");
        if (!w) { showToast("Autorise les pop-ups pour imprimer le reçu.", "warning"); return; }
        const doc = w.document;
        doc.title = "Reçu BessBi";
        doc.body.style.cssText = "font-family:Arial,sans-serif;padding:24px;color:#111;line-height:1.5;";
        const h2 = doc.createElement("h2");
        h2.textContent = "Reçu de commande BessBi";
        const pre = doc.createElement("pre");
        pre.style.cssText = "white-space:pre-wrap;font-family:inherit;background:#f8f6f2;padding:16px;border-radius:8px;";
        pre.textContent = buildOrderMessage();
        const pWrap = doc.createElement("p");
        const printBtn = doc.createElement("button");
        printBtn.type = "button";
        printBtn.textContent = "Imprimer";
        printBtn.addEventListener("click", () => w.print());
        pWrap.appendChild(printBtn);
        doc.body.append(h2, pre, pWrap);
      });
      $("#clear-cart-btn, #cart-clear-btn, .cart-footer-area .btn-text-danger")?.addEventListener("click", () => {
        if (!state.cart.length || !confirm("Vider tout le panier ?")) return;
        state.cart = [];
        saveCart();
      });
      $("#cart-copy-btn")?.addEventListener("click", () => {
        if (!state.cart.length) { showToast("Ton panier est vide.", "warning"); return; }
        copyText(buildOrderMessage(), "Récapitulatif de commande copié !");
      });
    }

    // Mode vendeur retiré de la version publique
    const pinModal = getPinModal();
    $("#seller-toggle-btn")?.addEventListener("click", () => {
      if (state.sellerUnlocked) {
        $("#seller-bar", ".seller-bar")?.scrollIntoView({ behavior: "smooth" });
      } else if (pinModal) {
        const err = $(".form-error", pinModal);
        if (err) { err.textContent = ""; err.classList.add("hidden"); }
        const inp = $("#pin-input");
        if (inp) inp.value = "";
        openModal(pinModal);
        setTimeout(() => inp?.focus(), 80);
      } else {
        const pin = null;
        if (false) {
          state.sellerUnlocked = true;
          writeStorage(STORAGE_KEYS.sellerUnlocked, true, true);
          syncSellerModeUI();
          renderCatalog();
          showToast("Mode vendeur activé !", "success");
        } else if (pin !== null) {
          showToast("Code PIN incorrect.", "error");
        }
      }
    });

    const handlePinCheck = (e) => {
      e?.preventDefault();
      const inp = $("#pin-input");
      const err = $(".form-error", pinModal);
      if (false) {
        state.sellerUnlocked = true;
        writeStorage(STORAGE_KEYS.sellerUnlocked, true, true);
        if (err) err.classList.add("hidden");
        closeModal(pinModal);
        syncSellerModeUI();
        renderCatalog();
        showToast("Mode vendeur déverrouillé !", "success");
      } else {
        if (err) { err.textContent = "Code PIN incorrect. Réessaie."; err.classList.remove("hidden"); }
        inp?.select();
      }
    };
    if (pinModal) {
      $("form", pinModal)?.addEventListener("submit", handlePinCheck);
      $(".btn-primary", pinModal)?.addEventListener("click", (e) => {
        if (e.target.type !== "submit") handlePinCheck(e);
      });
    }

    $("#seller-filter-select")?.addEventListener("change", (e) => {
      state.sellerFilter = e.target.value;
      renderCatalog();
    });
    $("#seller-add-btn")?.addEventListener("click", () => openSellerEditModal(null));
    $("#seller-export-btn")?.addEventListener("click", exportCatalogJson);
    $("#seller-import-input")?.addEventListener("change", (e) => importCatalogJson(e.target.files?.[0]));
    $("#seller-reset-btn")?.addEventListener("click", () => {
      if (!confirm("Réinitialiser tout le catalogue aux 57 articles d'origine ?")) return;
      state.products = JSON.parse(JSON.stringify(DEFAULT_PRODUCTS));
      writeStorage(STORAGE_KEYS.catalog, state.products);
      renderCatalog();
      renderBestsellers();
      updateSellerKpis();
      showToast("Catalogue d'origine restauré (57 articles).", "info");
    });
    $("#seller-lock-btn")?.addEventListener("click", () => {
      state.sellerUnlocked = false;
      state.sellerFilter = "all";
      writeStorage(STORAGE_KEYS.sellerUnlocked, false, true);
      syncSellerModeUI();
      renderCatalog();
      showToast("Mode vendeur verrouillé.", "info");
    });

    // Lien WhatsApp flottant & bannière VIP
    const waDefault = buildWaUrl("Bonjour BessBi ! Je visite votre boutique en ligne et j'aimerais des infos.");
    $$(".floating-wa, .cta-banner .btn-wa-lg").forEach((el) => {
      if (el.tagName === "A") el.href = waDefault;
      else el.addEventListener("click", () => window.open(waDefault, "_blank", "noopener"));
    });

    // Swipe mobile sur Hero
    const hero = $(".hero-carousel");
    if (hero) {
      let startX = 0;
      hero.addEventListener("mouseenter", stopHeroAuto);
      hero.addEventListener("mouseleave", startHeroAuto);
      hero.addEventListener("touchstart", (e) => { startX = e.touches[0].clientX; }, { passive: true });
      hero.addEventListener("touchend", (e) => {
        const dx = e.changedTouches[0].clientX - startX;
        if (Math.abs(dx) > 45) setHeroSlide(state.heroIndex + (dx < 0 ? 1 : -1));
      }, { passive: true });
    }

    // Raccourcis clavier (Échap ferme tout, flèches pour carrousel)
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        $$(".modal:not(.hidden), .drawer:not(.hidden)").forEach(closeModal);
        $(".search-suggestions")?.classList.add("hidden");
        $(".palette-popover")?.classList.add("hidden");
      } else if (!["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)) {
        if (e.key === "ArrowLeft") setHeroSlide(state.heroIndex - 1);
        if (e.key === "ArrowRight") setHeroSlide(state.heroIndex + 1);
      }
    });
  };

  /* ------------------------------------------------------------------------
     17. INITIALISATION
     ------------------------------------------------------------------------ */
  const init = () => {
    injectLogos();
    initMarquee();
    renderPaletteControls();
    renderCategoryTabs();
    renderHero();
    startHeroAuto();
    initHeroParallax();
    initFlashCountdown();
    renderCatalog();
    renderBestsellers();
    renderRecent();
    renderDeliveryEstimator();
    renderReviewsAndFaq();
    renderCartDrawer();
    renderFavDrawer();
    updateBadges();
    syncSellerModeUI();
    initModalZoom();
    bindEvents();
    initScrollAndReveal();
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();