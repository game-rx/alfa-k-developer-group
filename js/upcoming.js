(function () {
  var I = window.AlfaKIcons;
  var U = window.AlfaKUtils;
  var UI = window.AlfaKUI;

  UI.init("upcoming");

  var mount = document.getElementById("upcomingListMount");

  window.AlfaKStore.loadCatalog().then(function (catalog) {
    var list = catalog.upcoming.filter(function (u) {
      return u.published !== false;
    });

    if (!list.length) {
      mount.innerHTML =
        '<div class="empty-state empty-state-dark">' +
        '<span class="badge badge-blue-dark" style="margin-bottom:16px;">Coming Soon</span>' +
        '<h2 style="color:#fff;font-size:1.7rem;">No Upcoming Projects Announced Yet</h2>' +
        '<p>When Alfa K Developer Group announces new apps, games, or Windows software in development, each project will be showcased here with its logo, description, promotional poster, preview video, and expected status.</p>' +
        '<div class="empty-actions">' +
        '<a href="products.html" class="btn btn-primary btn-sm">Explore Apps &amp; Games</a>' +
        '<a href="dukaan-hisaab.html" class="btn btn-outline-dark btn-sm">Dukaan Hisaab ERP Showcase</a>' +
        '<a href="contact.html?subject=Upcoming+Projects+Inquiry" class="btn btn-outline-dark btn-sm">Contact Our Team</a>' +
        "</div></div>";
      return;
    }

    mount.innerHTML = list.map(function (item) {
      var logoHtml = item.logo
        ? '<img class="product-logo" style="width:62px;height:62px;" ' +
          (item.logo.indexOf("idb:") === 0
            ? 'src="assets/favicon.svg" data-media-ref="' + U.escapeHtml(item.logo) + '"'
            : 'src="' + U.escapeHtml(U.sanitizeUrl(item.logo, false)) + '"') +
          ' alt="' + U.escapeHtml(item.name) + ' logo">'
        : '<div class="product-logo" style="width:62px;height:62px;">' + I.icon("sparkles", 24) + "</div>";

      var posterHtml = item.poster
        ? '<button type="button" class="gallery-item" data-caption="' + U.escapeHtml(item.name + " — Promotional Poster") + '" style="width:100%;border-color:rgba(96,165,250,0.25);">' +
          '<img ' + (item.poster.indexOf("idb:") === 0
            ? 'src="assets/images/hero-abstract.svg" data-media-ref="' + U.escapeHtml(item.poster) + '"'
            : 'src="' + U.escapeHtml(U.sanitizeUrl(item.poster, false)) + '"') +
          ' alt="' + U.escapeHtml(item.name) + ' poster" style="width:100%;aspect-ratio:16/9;object-fit:cover;" loading="lazy">' +
          "</button>"
        : '<div class="showcase-frame" style="aspect-ratio:16/9;display:flex;align-items:center;justify-content:center;color:var(--blue-400);">' +
          I.icon("sparkles", 48) +
          "</div>";

      var videoBlock = item.previewVideoUrl
        ? '<div style="margin-top:22px;">' +
          UI.renderVideoBlock(item.previewVideoUrl, item.previewVideoUrl, item.name + " Preview", "") +
          "</div>"
        : "";

      return (
        '<article class="card-dark" style="margin-bottom:32px;padding:32px;" data-reveal>' +
        '<div class="split-feature" style="gap:34px;">' +
        "<div>" +
        posterHtml +
        "</div>" +
        "<div>" +
        '<div style="display:flex;align-items:center;gap:14px;margin-bottom:16px;">' +
        logoHtml +
        "<div>" +
        '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:6px;">' +
        '<span class="badge badge-blue-dark">Coming Soon</span>' +
        '<span class="badge" style="background:rgba(255,255,255,0.1);color:#e2e8f0;">' + U.escapeHtml(item.status || "In Development") + "</span>" +
        "</div>" +
        '<h2 style="color:#fff;font-size:1.7rem;margin:0;">' + U.escapeHtml(item.name) + "</h2>" +
        "</div></div>" +
        '<p style="color:var(--slate-300);white-space:pre-line;margin-bottom:18px;">' + U.escapeHtml(item.description || "Preview details coming soon.") + "</p>" +
        '<div style="font-size:0.88rem;color:var(--blue-400);font-weight:600;margin-bottom:18px;">Target Platform: ' + U.escapeHtml(item.platform || "TBA") + "</div>" +
        '<a href="contact.html?subject=' + encodeURIComponent("Notify me: " + item.name) + '" class="btn btn-primary btn-sm">' +
        I.icon("mail", 15) + " Ask About Release</a>" +
        videoBlock +
        "</div></div></article>"
      );
    }).join("");

    Array.prototype.forEach.call(mount.querySelectorAll(".gallery-item"), function (btn) {
      btn.addEventListener("click", function () {
        var img = btn.querySelector("img");
        if (img) UI.openLightbox(img.src, btn.getAttribute("data-caption"));
      });
    });

    U.hydrateMediaElements(mount);
    UI.initReveal();
  });
})();
