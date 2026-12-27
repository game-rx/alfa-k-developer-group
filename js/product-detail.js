(function () {
  var I = window.AlfaKIcons;
  var U = window.AlfaKUtils;
  var UI = window.AlfaKUI;

  UI.init("products");

  var params = new URLSearchParams(window.location.search);
  var slug = (params.get("slug") || "").trim();
  var root = document.getElementById("productDetailRoot");

  // Hard redirect for Dukaan Hisaab ERP to guarantee showcase-only dedicated page
  if (window.AlfaKStore.isDukaanSlug(slug)) {
    window.location.replace("dukaan-hisaab.html");
    return;
  }

  if (!slug) {
    renderNotFound("No product specified", "Select a published app, game, or software item from our catalog.");
    return;
  }

  window.AlfaKStore.getProductBySlug(slug).then(function (product) {
    if (!product || (!product.published && !window.AlfaKAuthPreview)) {
      renderNotFound(
        "Product Not Found",
        "This product may have been unpublished, renamed, or does not exist in our official catalog."
      );
      return;
    }

    if (product.showcaseOnly) {
      window.location.replace("dukaan-hisaab.html");
      return;
    }

    document.title = product.name + " — Alfa K Developer Group";
    var dl = UI.getDownloadState(product);

    var logoHtml = product.logo
      ? '<img class="product-logo" style="width:82px;height:82px;border-radius:18px;" ' +
        (product.logo.indexOf("idb:") === 0
          ? 'src="assets/favicon.svg" data-media-ref="' + U.escapeHtml(product.logo) + '"'
          : 'src="' + U.escapeHtml(U.sanitizeUrl(product.logo, false)) + '"') +
        ' alt="' + U.escapeHtml(product.name) + ' logo">'
      : '<div class="product-logo" style="width:82px;height:82px;border-radius:18px;font-size:1.8rem;">' + U.escapeHtml((product.name || "AK").slice(0, 2).toUpperCase()) + "</div>";

    var dlButtonHtml = dl.available
      ? (dl.isLocalApk
          ? '<button type="button" id="localApkDownloadBtn" class="btn btn-primary btn-lg" style="width:100%;">' +
            I.icon("download", 18) + " " + U.escapeHtml(dl.label) + "</button>" +
            '<p class="field-hint" style="text-align:center;margin:8px 0 0;">Stored APK: ' + U.escapeHtml(dl.fileName || "release.apk") + "</p>"
          : '<a href="' + U.escapeHtml(dl.url) + '" class="btn btn-primary btn-lg" style="width:100%;" ' +
            (dl.isExternal ? 'target="_blank" rel="noopener noreferrer"' : "download") + ">" +
            I.icon(dl.isExternal ? "externalLink" : "download", 18) + " " + U.escapeHtml(dl.label) + "</a>")
      : '<button type="button" class="btn btn-outline-light btn-lg is-disabled" style="width:100%;" disabled>' +
        I.icon("clock", 18) + " " + U.escapeHtml(dl.label) + "</button>" +
        '<p class="field-hint" style="text-align:center;margin:8px 0 0;">No verified download link is currently available for this release.</p>';

    var checksumHtml = product.apkSha256
      ? '<div class="spec-row" style="flex-direction:column;align-items:flex-start;gap:4px;"><span class="spec-label">APK SHA-256</span><span class="mono" style="font-size:0.7rem;word-break:break-all;color:var(--slate-600);">' + U.escapeHtml(product.apkSha256) + "</span></div>"
      : "";

    var featuresHtml = (product.features && product.features.length)
      ? '<section style="margin-top:40px;"><h2 style="font-size:1.5rem;">Main Features</h2><ul class="feature-list">' +
        product.features.map(function (f) {
          return "<li>" + I.icon("checkCircle", 18) + "<span>" + U.escapeHtml(f) + "</span></li>";
        }).join("") +
        "</ul></section>"
      : "";

    var promoHtml = (product.promoImages && product.promoImages.length)
      ? '<section style="margin-top:40px;"><h2 style="font-size:1.5rem;">Promotional Images</h2><div class="gallery-grid">' +
        product.promoImages.map(function (src, i) {
          return galleryButton(src, product.name + " Promo " + (i + 1));
        }).join("") +
        "</div></section>"
      : "";

    var shotsHtml = (product.screenshots && product.screenshots.length)
      ? '<section style="margin-top:40px;"><h2 style="font-size:1.5rem;">Screenshots Gallery</h2><div class="gallery-grid">' +
        product.screenshots.map(function (src, i) {
          return galleryButton(src, product.name + " Screenshot " + (i + 1));
        }).join("") +
        "</div></section>"
      : "";

    var videoHtml = (product.youtubeUrl || product.demoVideoUrl)
      ? '<section style="margin-top:40px;"><h2 style="font-size:1.5rem;">Video &amp; Gameplay</h2>' +
        UI.renderVideoBlock(product.youtubeUrl, product.demoVideoUrl, product.name + " Video", "") +
        "</section>"
      : "";

    var whatsNewHtml = product.whatsNew
      ? '<section class="card-light" style="margin-top:40px;background:var(--slate-50);"><h2 style="font-size:1.35rem;margin-bottom:10px;">What\'s New' +
        (product.version ? ' <span class="mono" style="font-size:0.9rem;color:var(--blue-600);">v' + U.escapeHtml(product.version) + "</span>" : "") +
        '</h2><p style="white-space:pre-line;margin:0;color:var(--slate-700);">' + U.escapeHtml(product.whatsNew) + "</p></section>"
      : "";

    root.innerHTML =
      '<section class="page-hero">' +
      '<div class="container">' +
      '<a href="products.html" style="display:inline-flex;align-items:center;gap:6px;color:var(--blue-400);font-size:0.9rem;font-weight:600;margin-bottom:20px;">' +
      I.icon("arrowLeft", 16) + " Back to Apps &amp; Games</a>" +
      '<div style="display:flex;flex-wrap:wrap;align-items:center;gap:22px;">' +
      logoHtml +
      "<div>" +
      '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px;">' +
      '<span class="badge badge-blue-dark">' + U.escapeHtml(product.category) + "</span>" +
      '<span class="badge" style="background:rgba(255,255,255,0.12);color:#fff;">' + U.escapeHtml(product.platform || "Multi-Platform") + "</span>" +
      "</div>" +
      '<h1 style="margin-bottom:8px;">' + U.escapeHtml(product.name) + "</h1>" +
      '<p style="margin:0;">' + U.escapeHtml(product.shortDescription || "Official release by Alfa K Developer Group.") + "</p>" +
      "</div></div></div></section>" +
      '<section class="section section-light">' +
      '<div class="container detail-grid">' +
      "<div>" +
      '<h2 style="font-size:1.6rem;">About ' + U.escapeHtml(product.name) + "</h2>" +
      '<p style="white-space:pre-line;color:var(--slate-700);font-size:1.02rem;">' + U.escapeHtml(product.description || product.shortDescription || "No extended description has been added yet.") + "</p>" +
      featuresHtml +
      videoHtml +
      promoHtml +
      shotsHtml +
      whatsNewHtml +
      "</div>" +
      '<aside class="spec-card">' +
      '<h3 style="font-size:1.2rem;margin-bottom:4px;">Release Information</h3>' +
      '<p class="text-muted-light" style="font-size:0.88rem;margin:0;">Official details from Alfa K Developer Group</p>' +
      '<div class="spec-list">' +
      '<div class="spec-row"><span class="spec-label">Platform</span><span class="spec-val">' + U.escapeHtml(product.platform || "TBA") + "</span></div>" +
      '<div class="spec-row"><span class="spec-label">Category</span><span class="spec-val">' + U.escapeHtml(product.category) + "</span></div>" +
      '<div class="spec-row"><span class="spec-label">Version</span><span class="spec-val mono">' + U.escapeHtml(product.version || "TBA") + "</span></div>" +
      '<div class="spec-row"><span class="spec-label">File Size</span><span class="spec-val mono">' + U.escapeHtml(product.fileSize || "Not specified") + "</span></div>" +
      '<div class="spec-row"><span class="spec-label">Release Date</span><span class="spec-val">' + U.escapeHtml(product.releaseDate ? U.formatDate(product.releaseDate) : "TBA") + "</span></div>" +
      checksumHtml +
      "</div>" +
      dlButtonHtml +
      '<a href="contact.html?subject=' + encodeURIComponent(product.name + " Support") + '" class="btn btn-outline-light" style="width:100%;margin-top:12px;">' +
      I.icon("mail", 16) + " Contact Support</a>" +
      "</aside>" +
      "</div></section>";

    Array.prototype.forEach.call(root.querySelectorAll(".gallery-item"), function (btn) {
      btn.addEventListener("click", function () {
        var img = btn.querySelector("img");
        UI.openLightbox(img ? img.src : btn.getAttribute("data-src"), btn.getAttribute("data-caption"));
      });
    });

    var localApkBtn = document.getElementById("localApkDownloadBtn");
    if (localApkBtn && dl.isLocalApk) {
      localApkBtn.addEventListener("click", function () {
        localApkBtn.disabled = true;
        localApkBtn.textContent = "Preparing APK...";
        U.getStoredApk(dl.url).then(function (record) {
          localApkBtn.disabled = false;
          localApkBtn.innerHTML = I.icon("download", 18) + " " + U.escapeHtml(dl.label);
          if (!record || !record.blob) {
            UI.toast("APK file not found in this browser. Upload it to GitHub Releases for public downloads.", true);
            return;
          }
          var objUrl = URL.createObjectURL(record.blob);
          var a = document.createElement("a");
          a.href = objUrl;
          a.download = record.name || dl.fileName || "release.apk";
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          setTimeout(function () { URL.revokeObjectURL(objUrl); }, 5000);
          UI.toast("APK download started.");
        });
      });
    }

    U.hydrateMediaElements(root);
    UI.initReveal();
  });

  function galleryButton(src, caption) {
    var isIdb = src.indexOf("idb:") === 0;
    var imgAttr = isIdb
      ? 'src="assets/images/hero-abstract.svg" data-media-ref="' + U.escapeHtml(src) + '"'
      : 'src="' + U.escapeHtml(U.sanitizeUrl(src, false)) + '"';
    return (
      '<button type="button" class="gallery-item" data-caption="' + U.escapeHtml(caption) + '" data-src="' + U.escapeHtml(src) + '">' +
      "<img " + imgAttr + ' alt="' + U.escapeHtml(caption) + '" loading="lazy" />' +
      '<div class="gallery-caption">' + U.escapeHtml(caption) + "</div>" +
      "</button>"
    );
  }

  function renderNotFound(title, desc) {
    root.innerHTML =
      '<section class="page-hero"><div class="container"><h1>' + U.escapeHtml(title) + "</h1><p>" + U.escapeHtml(desc) + "</p></div></section>" +
      '<section class="section section-light"><div class="container"><div class="empty-state">' +
      "<h3>Browse Available Releases</h3>" +
      "<p>Visit our Apps &amp; Games catalog or explore the Dukaan Hisaab ERP Windows software showcase.</p>" +
      '<div class="empty-actions">' +
      '<a href="products.html" class="btn btn-primary">All Apps &amp; Games</a>' +
      '<a href="dukaan-hisaab.html" class="btn btn-outline-light">Dukaan Hisaab ERP</a>' +
      "</div></div></div></section>";
  }
})();
