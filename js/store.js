/**
 * Alfa K Developer Group — Unified Catalog & Inquiries Store
 * Loads baseline data/catalog.json and merges owner updates stored in localStorage.
 * Enforces the hard rule: Dukaan Hisaab ERP is ALWAYS showcase-only with NO download fields.
 */
window.AlfaKStore = (function () {
  var CATALOG_KEY = "alfak_catalog_override_v1";
  var INQUIRIES_KEY = "alfak_contact_inquiries_v1";
  var DUKAAN_SLUG = "dukaan-hisaab-erp";
  var cachedBase = null;

  function isDukaanSlug(slugOrName) {
    var s = String(slugOrName || "").toLowerCase().trim();
    return (
      s === DUKAAN_SLUG ||
      s.indexOf("dukaan-hisaab") !== -1 ||
      s.indexOf("dukaan hisaab") !== -1
    );
  }

  function enforceProductGuard(product) {
    var p = Object.assign({}, product || {});
    p.id = p.id || window.AlfaKUtils.generateId("prod");
    p.slug = p.slug ? window.AlfaKUtils.slugify(p.slug) : window.AlfaKUtils.slugify(p.name || p.id);
    p.name = String(p.name || "").trim();
    p.category = String(p.category || "Android Apps");
    p.platform = String(p.platform || (p.category === "PC Games" || p.category === "Windows Software" ? "Windows" : "Android"));
    p.shortDescription = String(p.shortDescription || "").trim();
    p.description = String(p.description || "").trim();
    p.features = Array.isArray(p.features) ? p.features.filter(Boolean).map(String) : [];
    p.screenshots = Array.isArray(p.screenshots) ? p.screenshots.filter(Boolean).map(String) : [];
    p.promoImages = Array.isArray(p.promoImages) ? p.promoImages.filter(Boolean).map(String) : [];
    p.logo = String(p.logo || "").trim();
    p.youtubeUrl = String(p.youtubeUrl || "").trim();
    p.demoVideoUrl = String(p.demoVideoUrl || "").trim();
    p.version = String(p.version || "").trim();
    p.releaseDate = String(p.releaseDate || "").trim();
    p.whatsNew = String(p.whatsNew || "").trim();
    p.published = Boolean(p.published);
    p.featured = Boolean(p.featured);
    p.updatedAt = p.updatedAt || new Date().toISOString();

    // STRICT RULE: Dukaan Hisaab ERP (or any showcaseOnly item) can NEVER have download options.
    if (isDukaanSlug(p.slug) || isDukaanSlug(p.name) || p.showcaseOnly === true) {
      p.showcaseOnly = true;
      p.allowDownload = false;
      p.downloadUrl = "";
      p.directFileUrl = "";
      p.apkFileRef = "";
      p.apkFileName = "";
      p.apkSha256 = "";
      p.downloadStatus = "showcase-only";
      p.fileSize = "";
    } else {
      p.showcaseOnly = false;
      p.allowDownload = true;
      p.downloadUrl = String(p.downloadUrl || "").trim();
      p.directFileUrl = String(p.directFileUrl || "").trim();
      p.apkFileRef = String(p.apkFileRef || "").trim();
      p.apkFileName = String(p.apkFileName || "").trim();
      p.apkSha256 = String(p.apkSha256 || "").trim();
      p.fileSize = String(p.fileSize || "").trim();
      var rawStatus = String(p.downloadStatus || "auto");
      p.downloadStatus =
        ["auto", "available", "coming-soon", "unavailable"].indexOf(rawStatus) >= 0
          ? rawStatus
          : "auto";
    }
    return p;
  }

  function enforceUpcomingGuard(item) {
    var u = Object.assign({}, item || {});
    u.id = u.id || window.AlfaKUtils.generateId("upc");
    u.slug = u.slug ? window.AlfaKUtils.slugify(u.slug) : window.AlfaKUtils.slugify(u.name || u.id);
    u.name = String(u.name || "").trim();
    u.description = String(u.description || "").trim();
    u.logo = String(u.logo || "").trim();
    u.poster = String(u.poster || "").trim();
    u.previewVideoUrl = String(u.previewVideoUrl || "").trim();
    u.platform = String(u.platform || "Multi-Platform").trim();
    u.status = String(u.status || "Coming Soon").trim();
    u.published = u.published !== false;
    u.updatedAt = u.updatedAt || new Date().toISOString();
    return u;
  }

  function enforceDukaanGuard(d) {
    var base = Object.assign(
      {
        id: DUKAAN_SLUG,
        slug: DUKAAN_SLUG,
        name: "Dukaan Hisaab ERP",
        tagline: "Complete Windows ERP Software for GST & Non-GST Billing, Inventory, Barcode & Business Analytics.",
        platform: "Windows",
        category: "Windows Software",
        demoVideoUrl: "",
        youtubeUrl: "",
        screenshots: []
      },
      d || {}
    );
    // Lock showcase-only permanently
    base.id = DUKAAN_SLUG;
    base.slug = DUKAAN_SLUG;
    base.showcaseOnly = true;
    base.allowDownload = false;
    base.published = true;
    base.featured = true;
    delete base.downloadUrl;
    delete base.directFileUrl;
    delete base.apkFileRef;
    delete base.apkFileName;
    delete base.apkSha256;
    delete base.apkUrl;
    delete base.exeUrl;
    return base;
  }

  function normalizeCatalog(raw) {
    var data = raw && typeof raw === "object" ? raw : {};
    return {
      schemaVersion: 1,
      updatedAt: data.updatedAt || new Date().toISOString(),
      dukaanHisaab: enforceDukaanGuard(data.dukaanHisaab),
      products: Array.isArray(data.products) ? data.products.map(enforceProductGuard) : [],
      upcoming: Array.isArray(data.upcoming) ? data.upcoming.map(enforceUpcomingGuard) : []
    };
  }

  function readOverride() {
    try {
      var raw = localStorage.getItem(CATALOG_KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (e) {
      return null;
    }
  }

  function writeOverride(catalog) {
    var clean = normalizeCatalog(catalog);
    clean.updatedAt = new Date().toISOString();
    localStorage.setItem(CATALOG_KEY, JSON.stringify(clean));
    return clean;
  }

  function loadCatalog() {
    var override = readOverride();
    if (override) {
      return Promise.resolve(normalizeCatalog(override));
    }
    if (cachedBase) {
      return Promise.resolve(normalizeCatalog(cachedBase));
    }
    return fetch("data/catalog.json", { cache: "no-store" })
      .then(function (res) {
        if (!res.ok) throw new Error("Failed to load catalog");
        return res.json();
      })
      .then(function (json) {
        cachedBase = normalizeCatalog(json);
        return normalizeCatalog(cachedBase);
      })
      .catch(function () {
        cachedBase = normalizeCatalog({});
        return normalizeCatalog(cachedBase);
      });
  }

  function getPublishedProducts() {
    return loadCatalog().then(function (c) {
      return c.products.filter(function (p) {
        return p.published && !p.showcaseOnly;
      });
    });
  }

  function getProductBySlug(slug) {
    var target = String(slug || "").toLowerCase().trim();
    return loadCatalog().then(function (c) {
      if (isDukaanSlug(target)) {
        return c.dukaanHisaab;
      }
      return (
        c.products.find(function (p) {
          return p.slug === target;
        }) || null
      );
    });
  }

  function saveProduct(productData) {
    return loadCatalog().then(function (c) {
      var incoming = enforceProductGuard(productData);
      if (isDukaanSlug(incoming.slug) || isDukaanSlug(incoming.name)) {
        throw new Error("Dukaan Hisaab ERP is a dedicated showcase-only product and can be updated from the Dukaan Hisaab section without download options.");
      }
      var idx = c.products.findIndex(function (p) {
        return p.id === incoming.id;
      });
      // Ensure unique slug across products
      var duplicate = c.products.find(function (p) {
        return p.slug === incoming.slug && p.id !== incoming.id;
      });
      if (duplicate) {
        incoming.slug = incoming.slug + "-" + Math.random().toString(36).slice(2, 5);
      }
      incoming.updatedAt = new Date().toISOString();
      if (idx >= 0) {
        c.products[idx] = incoming;
      } else {
        c.products.unshift(incoming);
      }
      return writeOverride(c);
    });
  }

  function deleteProduct(id) {
    return loadCatalog().then(function (c) {
      c.products = c.products.filter(function (p) {
        return p.id !== id;
      });
      return writeOverride(c);
    });
  }

  function toggleProductPublished(id) {
    return loadCatalog().then(function (c) {
      var item = c.products.find(function (p) {
        return p.id === id;
      });
      if (item) {
        item.published = !item.published;
        item.updatedAt = new Date().toISOString();
      }
      return writeOverride(c);
    });
  }

  function saveUpcoming(itemData) {
    return loadCatalog().then(function (c) {
      var incoming = enforceUpcomingGuard(itemData);
      var idx = c.upcoming.findIndex(function (u) {
        return u.id === incoming.id;
      });
      incoming.updatedAt = new Date().toISOString();
      if (idx >= 0) {
        c.upcoming[idx] = incoming;
      } else {
        c.upcoming.unshift(incoming);
      }
      return writeOverride(c);
    });
  }

  function deleteUpcoming(id) {
    return loadCatalog().then(function (c) {
      c.upcoming = c.upcoming.filter(function (u) {
        return u.id !== id;
      });
      return writeOverride(c);
    });
  }

  function updateDukaanShowcase(patch) {
    return loadCatalog().then(function (c) {
      c.dukaanHisaab = enforceDukaanGuard(Object.assign({}, c.dukaanHisaab, patch || {}));
      return writeOverride(c);
    });
  }

  function importCatalog(jsonObj) {
    var clean = normalizeCatalog(jsonObj);
    return Promise.resolve(writeOverride(clean));
  }

  function resetToBaseline() {
    localStorage.removeItem(CATALOG_KEY);
    cachedBase = null;
    return loadCatalog();
  }

  function getInquiries() {
    try {
      var raw = localStorage.getItem(INQUIRIES_KEY);
      var arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (e) {
      return [];
    }
  }

  function addInquiry(entry) {
    var list = getInquiries();
    var item = {
      id: window.AlfaKUtils.generateId("inq"),
      name: String(entry.name || "").trim(),
      email: String(entry.email || "").trim(),
      subject: String(entry.subject || "").trim(),
      message: String(entry.message || "").trim(),
      createdAt: new Date().toISOString()
    };
    list.unshift(item);
    try {
      localStorage.setItem(INQUIRIES_KEY, JSON.stringify(list.slice(0, 200)));
    } catch (e) {
      // ignore storage quota errors
    }
    return item;
  }

  function deleteInquiry(id) {
    var list = getInquiries().filter(function (i) {
      return i.id !== id;
    });
    localStorage.setItem(INQUIRIES_KEY, JSON.stringify(list));
    return list;
  }

  return {
    DUKAAN_SLUG: DUKAAN_SLUG,
    isDukaanSlug: isDukaanSlug,
    loadCatalog: loadCatalog,
    getPublishedProducts: getPublishedProducts,
    getProductBySlug: getProductBySlug,
    saveProduct: saveProduct,
    deleteProduct: deleteProduct,
    toggleProductPublished: toggleProductPublished,
    saveUpcoming: saveUpcoming,
    deleteUpcoming: deleteUpcoming,
    updateDukaanShowcase: updateDukaanShowcase,
    importCatalog: importCatalog,
    resetToBaseline: resetToBaseline,
    getInquiries: getInquiries,
    addInquiry: addInquiry,
    deleteInquiry: deleteInquiry
  };
})();
