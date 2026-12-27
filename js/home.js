(function () {
  var I = window.AlfaKIcons;
  var U = window.AlfaKUtils;
  var UI = window.AlfaKUI;
  var cfg = window.ALFAK_CONFIG;

  UI.init("home");

  // Populate inline icon placeholders
  Array.prototype.forEach.call(document.querySelectorAll("[data-icon]"), function (el) {
    el.innerHTML = I.icon(el.getAttribute("data-icon"), Number(el.getAttribute("data-size")) || 20);
  });

  var heroLogo = document.getElementById("heroLogoMount");
  if (heroLogo) heroLogo.innerHTML = I.akLogo(56);

  var emailMount = document.getElementById("homeContactEmail");
  if (emailMount) {
    emailMount.innerHTML = U.isEmailConfigured(cfg.officialEmail)
      ? '<a href="mailto:' + U.escapeHtml(cfg.officialEmail) + '" style="color:#fff;text-decoration:underline;">' + U.escapeHtml(cfg.officialEmail) + "</a>"
      : U.escapeHtml(cfg.officialEmail);
  }

  UI.bindContactForm(
    document.getElementById("homeContactForm"),
    document.getElementById("homeContactStatus")
  );

  // Dynamic Catalog Rendering
  window.AlfaKStore.loadCatalog().then(function (catalog) {
    var published = catalog.products.filter(function (p) {
      return p.published && !p.showcaseOnly;
    });
    var featured = published.filter(function (p) { return p.featured; });
    if (!featured.length) featured = published.slice(0, 3);

    var featuredMount = document.getElementById("featuredProductsMount");
    if (featuredMount) {
      if (featured.length) {
        featuredMount.innerHTML = '<div class="grid-3">' + featured.map(UI.buildProductCardHtml).join("") + "</div>";
      } else {
        featuredMount.innerHTML =
          '<div class="grid-4" style="margin-bottom:24px;">' +
          platformCard("Android Apps", "smartphone", "Purposeful mobile apps built for speed, clarity, and daily productivity.", "products.html?category=Android+Apps") +
          platformCard("Mobile Games", "gamepad", "Engaging mobile gaming experiences crafted with smooth controls and crisp visuals.", "products.html?category=Mobile+Games") +
          platformCard("PC Games", "cpu", "Desktop gaming projects designed for responsive performance on Windows PCs.", "products.html?category=PC+Games") +
          platformCard("Windows Software", "monitor", "Reliable desktop utilities and business software including Dukaan Hisaab ERP.", "products.html?category=Windows+Software") +
          "</div>" +
          '<div class="empty-state" style="padding:32px 24px;">' +
          '<h3 style="margin-bottom:8px;">Official Product Catalog Ready</h3>' +
          '<p style="margin-bottom:18px;">No downloadable apps or games have been published yet. Real releases added through the Owner Admin Panel will appear here automatically — with verified links only.</p>' +
          '<div class="empty-actions">' +
          '<a href="dukaan-hisaab.html" class="btn btn-primary btn-sm">View Dukaan Hisaab ERP</a>' +
          '<a href="upcoming.html" class="btn btn-outline-light btn-sm">Upcoming Projects</a>' +
          "</div></div>";
      }
    }

    var latestMount = document.getElementById("latestReleasesMount");
    if (latestMount) {
      var latest = published.slice().sort(function (a, b) {
        return new Date(b.releaseDate || b.updatedAt) - new Date(a.releaseDate || a.updatedAt);
      }).slice(0, 6);
      if (latest.length) {
        latestMount.innerHTML = '<div class="grid-3">' + latest.map(UI.buildProductCardHtml).join("") + "</div>";
      } else {
        latestMount.innerHTML =
          '<div class="empty-state">' +
          '<h3>New Releases Coming Soon</h3>' +
          '<p>As soon as Alfa K Developer Group publishes its next Android App, Mobile Game, PC Game, or Windows utility, its version notes, screenshots, demo video, and official download link will be listed here.</p>' +
          '<div class="empty-actions">' +
          '<a href="contact.html?subject=Release+Notifications" class="btn btn-navy btn-sm">Contact for Updates</a>' +
          '<a href="products.html" class="btn btn-outline-light btn-sm">Open Catalog Page</a>' +
          "</div></div>";
      }
    }

    var upMount = document.getElementById("upcomingHomeMount");
    if (upMount) {
      var upcoming = catalog.upcoming.filter(function (u) { return u.published !== false; }).slice(0, 3);
      if (upcoming.length) {
        upMount.innerHTML =
          '<div class="grid-3">' +
          upcoming.map(function (item) {
            var posterHtml = item.poster
              ? '<img ' + (item.poster.indexOf("idb:") === 0 ? 'src="assets/images/hero-abstract.svg" data-media-ref="' + U.escapeHtml(item.poster) + '"' : 'src="' + U.escapeHtml(U.sanitizeUrl(item.poster, false)) + '"') + ' alt="' + U.escapeHtml(item.name) + ' poster" style="width:100%;aspect-ratio:16/9;object-fit:cover;" loading="lazy">'
              : '<div style="width:100%;aspect-ratio:16/9;display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,#0B1733,#1D4ED8);color:#93C5FD;">' + I.icon("sparkles", 36) + "</div>";
            return (
              '<article class="card-dark" style="padding:0;overflow:hidden;">' +
              posterHtml +
              '<div style="padding:22px;">' +
              '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;">' +
              '<span class="badge badge-blue-dark">Coming Soon</span>' +
              '<span style="font-size:0.78rem;color:var(--slate-400);">' + U.escapeHtml(item.status || "In Development") + "</span>" +
              "</div>" +
              '<h3 style="color:#fff;font-size:1.18rem;">' + U.escapeHtml(item.name) + "</h3>" +
              '<p style="color:var(--slate-300);font-size:0.92rem;margin-bottom:16px;">' + U.escapeHtml(item.description.slice(0, 120)) + "</p>" +
              '<a href="upcoming.html" class="btn btn-outline-dark btn-sm">Preview Project ' + I.icon("arrowRight", 14) + "</a>" +
              "</div></article>"
            );
          }).join("") +
          "</div>";
      } else {
        upMount.innerHTML =
          '<div class="empty-state empty-state-dark">' +
          '<span class="badge badge-blue-dark" style="margin-bottom:14px;">Coming Soon</span>' +
          '<h3 style="color:#fff;">Future Projects Are Being Prepared</h3>' +
          '<p>Our upcoming Android apps, mobile &amp; PC games, and software releases will be announced here with preview posters, videos, and expected development status.</p>' +
          '<div class="empty-actions">' +
          '<a href="upcoming.html" class="btn btn-primary btn-sm">Visit Upcoming Page</a>' +
          '<a href="contact.html" class="btn btn-outline-dark btn-sm">Partner With Us</a>' +
          "</div></div>";
      }
    }

    U.hydrateMediaElements(document);
    UI.initReveal();
  });

  function platformCard(title, iconName, desc, href) {
    return (
      '<a href="' + href + '" class="card-light" style="display:block;">' +
      '<div class="icon-box icon-box-blue">' + I.icon(iconName, 24) + "</div>" +
      '<h3 style="font-size:1.12rem;color:var(--navy-850);">' + title + "</h3>" +
      '<p class="text-muted-light" style="font-size:0.91rem;margin-bottom:14px;">' + desc + "</p>" +
      '<span style="font-size:0.86rem;font-weight:700;color:var(--blue-600);display:inline-flex;align-items:center;gap:6px;">Explore ' + I.icon("arrowRight", 14) + "</span>" +
      "</a>"
    );
  }
})();
