/**
 * Alfa K Developer Group — Shared UI Shell, Lightbox, Toasts & Video Renderer
 */
window.AlfaKUI = (function () {
  var cfg = window.ALFAK_CONFIG;
  var I = window.AlfaKIcons;
  var U = window.AlfaKUtils;

  var NAV_ITEMS = [
    { key: "home", label: "Home", href: "index.html" },
    { key: "products", label: "Apps & Games", href: "products.html" },
    { key: "dukaan", label: "Dukaan Hisaab ERP", href: "dukaan-hisaab.html" },
    { key: "upcoming", label: "Upcoming", href: "upcoming.html" },
    { key: "about", label: "About", href: "about.html" },
    { key: "contact", label: "Contact", href: "contact.html" }
  ];

  function renderHeader(activeKey) {
    var mount = document.getElementById("site-header-mount");
    if (!mount) return;
    var linksHtml = NAV_ITEMS.map(function (item) {
      return '<a href="' + item.href + '" class="' + (item.key === activeKey ? "active" : "") + '">' + item.label + "</a>";
    }).join("");

    mount.innerHTML =
      '<header class="site-header" id="siteHeader">' +
      '<div class="container nav-inner">' +
      '<a href="index.html" class="brand-link" aria-label="' + U.escapeHtml(cfg.companyName) + ' Home">' +
      I.akLogo(40) +
      '<span class="brand-text"><span class="brand-name">' + U.escapeHtml(cfg.companyName) + '</span><span class="brand-sub">Apps · Games · Software</span></span>' +
      "</a>" +
      '<nav class="nav-links" aria-label="Primary Navigation">' + linksHtml + "</nav>" +
      '<div class="nav-actions">' +
      '<a href="team.html" class="btn btn-outline-dark btn-sm">' + I.icon("lock", 14) + ' Team Login</a>' +
      '<a href="dukaan-hisaab.html#purchase" class="btn btn-primary btn-sm">ERP Inquiry</a>' +
      "</div>" +
      '<button type="button" class="mobile-toggle" id="mobileMenuBtn" aria-label="Open menu" aria-expanded="false">' +
      I.icon("menu", 22) +
      "</button>" +
      "</div>" +
      "</header>" +
      '<nav class="mobile-drawer" id="mobileDrawer" aria-label="Mobile Navigation">' +
      linksHtml +
      '<a href="team.html" class="btn btn-outline-dark drawer-cta">' + I.icon("lock", 16) + ' Team Login</a>' +
      '<a href="dukaan-hisaab.html#purchase" class="btn btn-primary">Contact for Dukaan Hisaab ERP</a>' +
      "</nav>";

    var header = document.getElementById("siteHeader");
    var btn = document.getElementById("mobileMenuBtn");
    var drawer = document.getElementById("mobileDrawer");

    function updateScroll() {
      if (window.scrollY > 24) header.classList.add("scrolled");
      else header.classList.remove("scrolled");
    }
    window.addEventListener("scroll", updateScroll, { passive: true });
    updateScroll();

    btn.addEventListener("click", function () {
      var isOpen = drawer.classList.toggle("open");
      btn.setAttribute("aria-expanded", String(isOpen));
      btn.setAttribute("aria-label", isOpen ? "Close menu" : "Open menu");
      btn.innerHTML = I.icon(isOpen ? "x" : "menu", 22);
      document.body.style.overflow = isOpen ? "hidden" : "";
    });

    drawer.addEventListener("click", function (e) {
      if (e.target.tagName === "A") {
        drawer.classList.remove("open");
        btn.setAttribute("aria-expanded", "false");
        btn.innerHTML = I.icon("menu", 22);
        document.body.style.overflow = "";
      }
    });
  }

  function renderFooter() {
    var mount = document.getElementById("site-footer-mount");
    if (!mount) return;
    var emailHtml = U.isEmailConfigured(cfg.officialEmail)
      ? '<a href="mailto:' + U.escapeHtml(cfg.officialEmail) + '">' + U.escapeHtml(cfg.officialEmail) + "</a>"
      : '<span class="mono" style="color:var(--blue-400);">' + U.escapeHtml(cfg.officialEmail) + "</span>";

    mount.innerHTML =
      '<footer class="site-footer">' +
      '<div class="container">' +
      '<div class="footer-grid">' +
      '<div>' +
      '<a href="index.html" class="brand-link" style="margin-bottom:16px;">' +
      I.akLogo(42) +
      '<span class="brand-text"><span class="brand-name">' + U.escapeHtml(cfg.companyName) + '</span><span class="brand-sub">Official Publishing Hub</span></span>' +
      "</a>" +
      '<p style="max-width:340px;font-size:0.92rem;color:var(--slate-400);">' +
      "Developing useful digital products, Android applications, mobile &amp; PC games, and dependable Windows business software." +
      "</p>" +
      '<p style="font-size:0.88rem;margin:0;">Official Email: ' + emailHtml + "</p>" +
      "</div>" +
      '<div class="footer-col"><h4>Explore</h4><ul>' +
      '<li><a href="products.html?category=Android+Apps">Android Apps</a></li>' +
      '<li><a href="products.html?category=Mobile+Games">Mobile Games</a></li>' +
      '<li><a href="products.html?category=PC+Games">PC Games</a></li>' +
      '<li><a href="products.html?category=Windows+Software">Windows Software</a></li>' +
      "</ul></div>" +
      '<div class="footer-col"><h4>Products</h4><ul>' +
      '<li><a href="dukaan-hisaab.html">Dukaan Hisaab ERP</a></li>' +
      '<li><a href="upcoming.html">Upcoming Projects</a></li>' +
      '<li><a href="products.html">All Published Releases</a></li>' +
      '<li><a href="dukaan-hisaab.html#purchase">Request ERP Purchase</a></li>' +
      "</ul></div>" +
      '<div class="footer-col"><h4>Company</h4><ul>' +
      '<li><a href="about.html">About Us</a></li>' +
      '<li><a href="contact.html">Contact Support</a></li>' +
      '<li><a href="sitemap.xml">Sitemap</a></li>' +
      '<li><a href="team.html">Team Login</a></li>' +
      '<li><a href="admin.html" style="opacity:0.7;">Admin Console</a></li>' +
      "</ul></div>" +
      "</div>" +
      '<div class="footer-bottom">' +
      "<span>&copy; " + cfg.copyrightYear + " " + U.escapeHtml(cfg.companyName) + ". All rights reserved.</span>" +
      "<span>Dukaan Hisaab ERP is showcase-only on this website.</span>" +
      "</div>" +
      "</div>" +
      "</footer>";
  }

  function initReveal() {
    var items = document.querySelectorAll("[data-reveal]");
    if (!items.length) return;
    if (!("IntersectionObserver" in window)) {
      Array.prototype.forEach.call(items, function (el) {
        el.classList.add("revealed");
      });
      return;
    }
    var obs = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("revealed");
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: "0px 0px -30px 0px" }
    );
    Array.prototype.forEach.call(items, function (el) {
      obs.observe(el);
    });
  }

  function toast(message, isError) {
    var stack = document.getElementById("toastStack");
    if (!stack) {
      stack = document.createElement("div");
      stack.id = "toastStack";
      stack.className = "toast-stack";
      stack.setAttribute("role", "status");
      stack.setAttribute("aria-live", "polite");
      document.body.appendChild(stack);
    }
    var el = document.createElement("div");
    el.className = "toast" + (isError ? " error" : "");
    el.textContent = message;
    stack.appendChild(el);
    setTimeout(function () {
      el.style.opacity = "0";
      el.style.transform = "translateY(8px)";
      el.style.transition = "all 0.22s ease";
      setTimeout(function () {
        if (el.parentNode) el.parentNode.removeChild(el);
      }, 240);
    }, 3600);
  }

  function ensureLightbox() {
    var lb = document.getElementById("globalLightbox");
    if (lb) return lb;
    lb = document.createElement("div");
    lb.id = "globalLightbox";
    lb.className = "lightbox";
    lb.setAttribute("role", "dialog");
    lb.setAttribute("aria-modal", "true");
    lb.setAttribute("aria-label", "Image preview");
    lb.innerHTML =
      '<button type="button" class="lightbox-close" aria-label="Close preview">' + I.icon("x", 22) + "</button>" +
      '<div class="lightbox-inner"><img src="" alt=""/><div class="lightbox-caption"></div></div>';
    document.body.appendChild(lb);

    function close() {
      lb.classList.remove("open");
      document.body.style.overflow = "";
    }
    lb.querySelector(".lightbox-close").addEventListener("click", close);
    lb.addEventListener("click", function (e) {
      if (e.target === lb) close();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && lb.classList.contains("open")) close();
    });
    return lb;
  }

  function openLightbox(src, caption) {
    if (!src) return;
    var lb = ensureLightbox();
    var img = lb.querySelector("img");
    img.src = src;
    img.alt = caption || "Preview image";
    lb.querySelector(".lightbox-caption").textContent = caption || "";
    lb.classList.add("open");
    document.body.style.overflow = "hidden";
  }

  function renderVideoBlock(youtubeUrl, demoVideoUrl, placeholderTitle, placeholderNote) {
    var ytId = U.parseYouTubeId(youtubeUrl);
    if (ytId) {
      return (
        '<div class="video-wrap">' +
        '<iframe src="https://www.youtube-nocookie.com/embed/' + encodeURIComponent(ytId) + '?rel=0" ' +
        'title="' + U.escapeHtml(placeholderTitle || "Product Video") + '" ' +
        'allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen loading="lazy"></iframe>' +
        "</div>"
      );
    }
    var safeDemo = U.sanitizeUrl(demoVideoUrl, false);
    if (safeDemo) {
      return (
        '<div class="video-wrap">' +
        '<video controls preload="metadata" playsinline>' +
        '<source src="' + U.escapeHtml(safeDemo) + '">' +
        "Your browser does not support embedded video playback." +
        "</video></div>"
      );
    }
    return (
      '<div class="video-wrap">' +
      '<div class="video-placeholder">' +
      '<div class="play-circle">' + I.icon("play", 28) + "</div>" +
      '<h3 style="color:#fff;margin-bottom:8px;">' + U.escapeHtml(placeholderTitle || "Demo Video Coming Soon") + "</h3>" +
      '<p style="max-width:440px;font-size:0.93rem;margin:0;">' +
      U.escapeHtml(placeholderNote || "Official demo and gameplay footage can be added anytime via the Admin Panel.") +
      "</p></div></div>"
    );
  }

  function buildProductCardHtml(p) {
    var initials = (p.name || "AK").slice(0, 2).toUpperCase();
    var coverRef = (p.promoImages && p.promoImages[0]) || (p.screenshots && p.screenshots[0]) || "";
    var coverHtml = coverRef
      ? '<img ' + (coverRef.indexOf("idb:") === 0 ? 'src="assets/images/hero-abstract.svg" data-media-ref="' + U.escapeHtml(coverRef) + '"' : 'src="' + U.escapeHtml(U.sanitizeUrl(coverRef, false)) + '"') + ' alt="' + U.escapeHtml(p.name) + ' preview" loading="lazy">'
      : '<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;color:rgba(255,255,255,0.75);">' + I.icon(categoryIconName(p.category), 44) + "</div>";

    var logoHtml = p.logo
      ? '<img class="product-logo" ' + (p.logo.indexOf("idb:") === 0 ? 'src="assets/favicon.svg" data-media-ref="' + U.escapeHtml(p.logo) + '"' : 'src="' + U.escapeHtml(U.sanitizeUrl(p.logo, false)) + '"') + ' alt="' + U.escapeHtml(p.name) + ' logo" loading="lazy">'
      : '<div class="product-logo">' + U.escapeHtml(initials) + "</div>";

    var downloadBadge = getDownloadState(p);
    var statusBadgeHtml = downloadBadge.available
      ? '<span class="badge badge-green">Available</span>'
      : downloadBadge.label === "Coming Soon"
        ? '<span class="badge badge-amber">Coming Soon</span>'
        : '<span class="badge badge-slate">No Download</span>';

    return (
      '<article class="product-card" data-reveal>' +
      '<a href="product.html?slug=' + encodeURIComponent(p.slug) + '" class="product-card-cover" aria-label="View ' + U.escapeHtml(p.name) + '">' +
      coverHtml +
      "</a>" +
      '<div class="product-card-body">' +
      '<div class="product-card-head">' +
      logoHtml +
      '<div><h3 class="product-card-title"><a href="product.html?slug=' + encodeURIComponent(p.slug) + '">' + U.escapeHtml(p.name) + "</a></h3>" +
      '<span class="badge badge-blue">' + U.escapeHtml(p.category) + "</span></div>" +
      "</div>" +
      '<p class="product-card-desc">' + U.escapeHtml(p.shortDescription || p.description.slice(0, 120) || "Explore details, screenshots, and release information.") + "</p>" +
      '<div class="product-card-meta">' +
      statusBadgeHtml +
      '<a href="product.html?slug=' + encodeURIComponent(p.slug) + '" class="btn btn-outline-light btn-sm">View Details ' + I.icon("arrowRight", 15) + "</a>" +
      "</div></div></article>"
    );
  }

  function categoryIconName(category) {
    if (category === "Android Apps") return "smartphone";
    if (category === "Mobile Games" || category === "PC Games") return "gamepad";
    return "monitor";
  }

  function getDownloadState(p) {
    if (!p || p.showcaseOnly || p.allowDownload === false) {
      return { available: false, url: "", isExternal: false, isLocalApk: false, label: "Showcase Only" };
    }
    var extUrl = U.sanitizeUrl(p.downloadUrl, false);
    var dirUrl = U.sanitizeUrl(p.directFileUrl, false);
    var localApk = p.apkFileRef && p.apkFileRef.indexOf("idb-apk:") === 0 ? p.apkFileRef : "";
    var chosen = extUrl || dirUrl;
    if (p.downloadStatus === "coming-soon") {
      return { available: false, url: "", isExternal: false, isLocalApk: false, label: "Coming Soon" };
    }
    if (p.downloadStatus === "unavailable") {
      return { available: false, url: "", isExternal: false, isLocalApk: false, label: "Download Unavailable" };
    }
    if (localApk && !chosen) {
      return {
        available: true,
        url: localApk,
        isExternal: false,
        isLocalApk: true,
        fileName: p.apkFileName || (p.slug + ".apk"),
        label: "Download APK"
      };
    }
    if (!chosen) {
      return { available: false, url: "", isExternal: false, isLocalApk: false, label: "Coming Soon" };
    }
    return {
      available: true,
      url: chosen,
      isExternal: Boolean(extUrl),
      isLocalApk: false,
      label: extUrl ? "Download Now" : "Download APK / File"
    };
  }

  function bindContactForm(formEl, statusEl) {
    if (!formEl) return;
    // Prefill subject from query parameter when provided
    try {
      var params = new URLSearchParams(window.location.search);
      var qSub = params.get("subject");
      if (qSub && formEl.elements.subject) {
        formEl.elements.subject.value = qSub;
      }
    } catch (e) {
      // ignore
    }

    formEl.addEventListener("submit", function (e) {
      e.preventDefault();
      var name = (formEl.elements.name.value || "").trim();
      var email = (formEl.elements.email.value || "").trim();
      var subject = (formEl.elements.subject.value || "").trim();
      var message = (formEl.elements.message.value || "").trim();

      if (!name || !email || !subject || !message) {
        showStatus("Please fill in your name, email, subject, and message.", true);
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        showStatus("Please enter a valid email address.", true);
        return;
      }

      window.AlfaKStore.addInquiry({ name: name, email: email, subject: subject, message: message });

      if (U.isEmailConfigured(cfg.officialEmail)) {
        var mailto =
          "mailto:" + encodeURIComponent(cfg.officialEmail) +
          "?subject=" + encodeURIComponent("[Website] " + subject) +
          "&body=" + encodeURIComponent("Name: " + name + "\nEmail: " + email + "\n\n" + message);
        showStatus(
          'Inquiry saved! Opening your email client to send directly to ' + U.escapeHtml(cfg.officialEmail) +
          '. Or <a href="' + U.escapeHtml(mailto) + '" style="text-decoration:underline;font-weight:700;">click here to launch email</a>.',
          false
        );
        try {
          window.location.href = mailto;
        } catch (err) {
          // ignore
        }
      } else {
        showStatus(
          "Your message has been saved locally in the Admin Inbox for review. Note: the official contact email is currently set to " +
          "<strong>" + U.escapeHtml(cfg.officialEmail) + "</strong> in <code>js/config.js</code> — update it before publishing live so visitors can email directly.",
          false
        );
      }
      formEl.reset();
      toast("Message submitted successfully.");
    });

    function showStatus(html, isErr) {
      if (!statusEl) return;
      statusEl.innerHTML = '<div class="alert ' + (isErr ? "alert-error" : "alert-success") + '">' + html + "</div>";
    }
  }

  function init(activeKey) {
    renderHeader(activeKey);
    renderFooter();
    initReveal();
    U.hydrateMediaElements(document);
  }

  return {
    init: init,
    toast: toast,
    openLightbox: openLightbox,
    renderVideoBlock: renderVideoBlock,
    buildProductCardHtml: buildProductCardHtml,
    categoryIconName: categoryIconName,
    getDownloadState: getDownloadState,
    bindContactForm: bindContactForm,
    initReveal: initReveal
  };
})();
