(function () {
  var I = window.AlfaKIcons;
  var U = window.AlfaKUtils;
  var UI = window.AlfaKUI;
  var cfg = window.ALFAK_CONFIG;

  UI.init("dukaan");

  Array.prototype.forEach.call(document.querySelectorAll("[data-icon]"), function (el) {
    el.innerHTML = I.icon(el.getAttribute("data-icon"), Number(el.getAttribute("data-size")) || 20);
  });

  var emailMount = document.getElementById("dukaanEmailMount");
  if (emailMount) {
    emailMount.innerHTML = U.isEmailConfigured(cfg.officialEmail)
      ? '<a href="mailto:' + U.escapeHtml(cfg.officialEmail) + '" style="color:#fff;text-decoration:underline;">' + U.escapeHtml(cfg.officialEmail) + "</a>"
      : U.escapeHtml(cfg.officialEmail);
  }

  UI.bindContactForm(
    document.getElementById("dukaanPurchaseForm"),
    document.getElementById("dukaanFormStatus")
  );

  window.AlfaKStore.loadCatalog().then(function (catalog) {
    var d = catalog.dukaanHisaab;
    var tag = document.getElementById("dukaanTagline");
    if (tag && d.tagline) tag.textContent = d.tagline;

    // Render Gallery
    var gMount = document.getElementById("dukaanGalleryMount");
    var shots = Array.isArray(d.screenshots) && d.screenshots.length
      ? d.screenshots
      : [
          { src: "assets/images/dukaan-hisaab-dashboard.svg", caption: "Executive ERP Dashboard — Interface Preview" },
          { src: "assets/images/dukaan-hisaab-billing.svg", caption: "GST & Non-GST Billing Workflow — Showcase Visual" },
          { src: "assets/images/dukaan-hisaab-inventory.svg", caption: "Inventory & Stock Management — Showcase Visual" },
          { src: "assets/images/dukaan-hisaab-reports.svg", caption: "Reports & Analytics — Showcase Visual" }
        ];

    if (gMount) {
      gMount.innerHTML = shots.map(function (item, idx) {
        var src = typeof item === "string" ? item : item.src;
        var cap = typeof item === "string" ? "Dukaan Hisaab ERP Preview " + (idx + 1) : (item.caption || "Dukaan Hisaab ERP Preview");
        var isIdb = src.indexOf("idb:") === 0;
        var imgAttr = isIdb
          ? 'src="assets/images/dukaan-hisaab-dashboard.svg" data-media-ref="' + U.escapeHtml(src) + '"'
          : 'src="' + U.escapeHtml(U.sanitizeUrl(src, false)) + '"';
        return (
          '<button type="button" class="gallery-item" data-caption="' + U.escapeHtml(cap) + '" data-src="' + U.escapeHtml(src) + '" data-reveal>' +
          "<img " + imgAttr + ' alt="' + U.escapeHtml(cap) + '" loading="lazy" />' +
          '<div class="gallery-caption">' + U.escapeHtml(cap) + "</div>" +
          "</button>"
        );
      }).join("");

      Array.prototype.forEach.call(gMount.querySelectorAll(".gallery-item"), function (btn) {
        btn.addEventListener("click", function () {
          var img = btn.querySelector("img");
          UI.openLightbox(img ? img.src : btn.getAttribute("data-src"), btn.getAttribute("data-caption"));
        });
      });
      U.hydrateMediaElements(gMount);
    }

    // Render Demo Video
    var vMount = document.getElementById("dukaanVideoMount");
    if (vMount) {
      vMount.innerHTML = UI.renderVideoBlock(
        d.youtubeUrl,
        d.demoVideoUrl,
        "Dukaan Hisaab ERP — Demo Video Coming Soon",
        "Request a live guided demonstration via Contact for Purchase below, or embed a YouTube/demo video URL from the Admin Panel."
      );
    }

    UI.initReveal();
  });
})();
