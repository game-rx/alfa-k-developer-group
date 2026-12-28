(function () {
  var cfg = window.ALFAK_CONFIG;
  var I = window.AlfaKIcons;
  var U = window.AlfaKUtils;
  var Store = window.AlfaKStore;
  var Auth = window.AlfaKAuth;
  var UI = window.AlfaKUI;

  var root = document.getElementById("adminRoot");
  var state = {
    tab: "products",
    catalog: null,
    editingProductId: null,
    editingUpcomingId: null,
    productDraft: null,
    upcomingDraft: null
  };

  function boot() {
    if (!Auth.isAuthenticated()) {
      renderAuthScreen();
      return;
    }
    var s = Auth.getSession();
    if (s && s.role === "support" && state.tab === "products") {
      state.tab = "inquiries";
    }
    Store.loadCatalog().then(function (cat) {
      state.catalog = cat;
      renderDashboard();
    });
  }

  /* --------------------------------------------------------------------------
     Authentication Gate (First-Time Owner Setup or Sign In)
     -------------------------------------------------------------------------- */
  function renderAuthScreen() {
    var configured = Auth.isConfigured();
    root.innerHTML =
      '<div class="admin-auth-wrap">' +
      '<div class="admin-auth-card">' +
      '<div style="display:flex;align-items:center;gap:12px;margin-bottom:22px;">' +
      I.akLogo(44) +
      '<div><div style="font-family:var(--font-display);font-weight:700;font-size:1.15rem;color:var(--navy-850);">Alfa K Admin</div>' +
      '<div style="font-size:0.78rem;color:var(--slate-500);text-transform:uppercase;letter-spacing:0.08em;">Owner Management Console</div></div>' +
      "</div>" +
      '<h1 style="font-size:1.5rem;margin-bottom:8px;color:var(--navy-850);">' +
      (configured ? "Sign In to Continue" : "Initial Owner Setup") +
      "</h1>" +
      '<p class="text-muted-light" style="font-size:0.9rem;margin-bottom:22px;">' +
      (configured
        ? "This console is restricted to the website owner. Enter your credentials to manage products and showcase content."
        : "Create your owner credentials to lock this Admin Panel. Your password is hashed locally using PBKDF2-SHA256.") +
      "</p>" +
      '<div id="authStatus"></div>' +
      '<form id="authForm" novalidate>' +
      (configured
        ? ""
        : '<div class="field"><label for="adminName">Owner Full Name</label>' +
          '<input class="input" id="adminName" name="name" type="text" placeholder="Your full name" required /></div>') +
      '<div class="field"><label for="adminEmail">Email Address</label>' +
      '<input class="input" id="adminEmail" name="email" type="email" autocomplete="username" placeholder="owner@domain.com" required /></div>' +
      '<div class="field"><label for="adminPass">Password</label>' +
      '<input class="input" id="adminPass" name="password" type="password" autocomplete="' + (configured ? "current-password" : "new-password") + '" placeholder="' + (configured ? "Enter password" : "Minimum 8 characters") + '" required /></div>' +
      (configured
        ? ""
        : '<div class="field"><label for="adminPassConfirm">Confirm Password</label>' +
          '<input class="input" id="adminPassConfirm" name="confirmPassword" type="password" autocomplete="new-password" placeholder="Re-enter password" required /></div>') +
      '<button type="submit" class="btn btn-primary btn-lg" style="width:100%;margin-top:6px;">' +
      I.icon("lock", 17) + " " + (configured ? "Unlock Admin Panel" : "Create Owner Account") +
      "</button>" +
      "</form>" +
      '<div style="margin-top:20px;padding-top:16px;border-top:1px solid var(--slate-100);display:flex;justify-content:space-between;gap:12px;">' +
      '<a href="team.html" style="font-size:0.87rem;color:var(--blue-600);font-weight:600;">Team Login Portal</a>' +
      '<a href="index.html" style="font-size:0.87rem;color:var(--slate-500);font-weight:600;">Back to Website</a>' +
      "</div>" +
      "</div></div>";

    var form = document.getElementById("authForm");
    var status = document.getElementById("authStatus");
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var email = form.elements.email.value.trim();
      var password = form.elements.password.value;
      if (!configured) {
        var confirm = form.elements.confirmPassword.value;
        if (password !== confirm) {
          status.innerHTML = '<div class="alert alert-error">Passwords do not match.</div>';
          return;
        }
        Auth.setupOwner(form.elements.name ? form.elements.name.value : "Website Owner", email, password)
          .then(function () {
            UI.toast("Owner account created.");
            boot();
          })
          .catch(function (err) {
            status.innerHTML = '<div class="alert alert-error">' + U.escapeHtml(err.message) + "</div>";
          });
      } else {
        Auth.login(email, password)
          .then(function () {
            UI.toast("Signed in successfully.");
            boot();
          })
          .catch(function (err) {
            status.innerHTML = '<div class="alert alert-error">' + U.escapeHtml(err.message) + "</div>";
          });
      }
    });
  }

  /* --------------------------------------------------------------------------
     Main Authenticated Dashboard Shell
     -------------------------------------------------------------------------- */
  function renderDashboard() {
    var c = state.catalog;
    var session = Auth.getSession();
    var role = session ? session.role : "support";
    var isOwner = role === "owner";
    var isLeaderOrOwner = role === "owner" || role === "leader";
    var canEditCatalog = role === "owner" || role === "leader" || role === "editor";
    var inquiries = Store.getInquiries();
    var pubCount = c.products.filter(function (p) { return p.published; }).length;
    var draftCount = c.products.length - pubCount;
    var members = isOwner ? Auth.listMembers() : [];

    // Guard disallowed tabs gracefully
    if (state.tab === "team" && !isOwner) state.tab = "inquiries";
    if (state.tab === "apk" && !isLeaderOrOwner) state.tab = canEditCatalog ? "products" : "inquiries";
    if ((state.tab === "products" || state.tab === "dukaan" || state.tab === "upcoming") && !canEditCatalog) {
      state.tab = "inquiries";
    }

    var tabContent = "";
    if (state.tab === "products") tabContent = renderProductsTab();
    else if (state.tab === "apk") tabContent = renderApkTab();
    else if (state.tab === "dukaan") tabContent = renderDukaanTab();
    else if (state.tab === "upcoming") tabContent = renderUpcomingTab();
    else if (state.tab === "inquiries") tabContent = renderInquiriesTab(inquiries);
    else if (state.tab === "team") tabContent = renderTeamTab(members, session);
    else if (state.tab === "settings") tabContent = renderSettingsTab(isOwner);

    root.innerHTML =
      '<header class="admin-topbar">' +
      '<div class="container admin-topbar-inner">' +
      '<div style="display:flex;align-items:center;gap:12px;">' +
      I.akLogo(36) +
      '<div><div style="font-family:var(--font-display);font-weight:700;font-size:1.05rem;">Alfa K Team Workspace</div>' +
      '<div style="font-size:0.76rem;color:var(--blue-400);">' +
      U.escapeHtml(session ? (session.name || session.email) : "Team Member") +
      ' · <strong>' + U.escapeHtml(Auth.roleLabel(role)) + '</strong> (' + U.escapeHtml(session ? session.email : "") + ")</div></div>" +
      "</div>" +
      '<div style="display:flex;flex-wrap:wrap;gap:10px;">' +
      '<a href="index.html" target="_blank" rel="noopener" class="btn btn-outline-dark btn-sm">' + I.icon("externalLink", 14) + " View Site</a>" +
      '<button type="button" class="btn btn-outline-dark btn-sm" id="adminLogoutBtn">' + I.icon("logout", 14) + " Sign Out</button>" +
      "</div></div></header>" +
      '<main class="container" style="padding:28px 24px 64px;">' +
      '<div class="admin-stats">' +
      statTile("Published Apps/Games", pubCount) +
      statTile("Drafts / Hidden", draftCount) +
      statTile("Upcoming Projects", c.upcoming.length) +
      statTile(isOwner ? "Team Members" : "Inquiries Saved", isOwner ? members.length : inquiries.length) +
      "</div>" +
      '<nav class="admin-tabs" aria-label="Workspace Sections">' +
      (canEditCatalog ? tabBtn("products", "layers", "Apps & Games") : "") +
      (isLeaderOrOwner ? tabBtn("apk", "upload", "APK Uploads") : "") +
      (canEditCatalog ? tabBtn("dukaan", "monitor", "Dukaan Hisaab ERP") : "") +
      (canEditCatalog ? tabBtn("upcoming", "sparkles", "Upcoming Projects") : "") +
      tabBtn("inquiries", "inbox", "Inquiries (" + inquiries.length + ")") +
      (isOwner ? tabBtn("team", "users", "Team Members (" + members.length + ")") : "") +
      tabBtn("settings", "settings", isOwner ? "Deploy & Security" : "Account Security") +
      "</nav>" +
      tabContent +
      "</main>";

    document.getElementById("adminLogoutBtn").addEventListener("click", function () {
      Auth.logout();
      UI.toast("Signed out.");
      renderAuthScreen();
    });

    Array.prototype.forEach.call(root.querySelectorAll(".admin-tab"), function (btn) {
      btn.addEventListener("click", function () {
        state.tab = btn.getAttribute("data-tab");
        state.productDraft = null;
        state.upcomingDraft = null;
        renderDashboard();
      });
    });

    bindActiveTabHandlers();
    U.hydrateMediaElements(root);
  }

  function statTile(label, val) {
    return '<div class="stat-tile"><div class="stat-tile-label">' + U.escapeHtml(label) + '</div><div class="stat-tile-num">' + val + "</div></div>";
  }

  function tabBtn(id, iconName, label) {
    return '<button type="button" class="admin-tab ' + (state.tab === id ? "active" : "") + '" data-tab="' + id + '">' + I.icon(iconName, 16) + " " + U.escapeHtml(label) + "</button>";
  }

  /* --------------------------------------------------------------------------
     Tab 1: Apps & Games CRUD
     -------------------------------------------------------------------------- */
  function renderProductsTab() {
    if (state.productDraft) return renderProductEditor(state.productDraft);
    var rows = state.catalog.products.map(function (p) {
      var dl = UI.getDownloadState(p);
      return (
        "<tr>" +
        '<td><strong>' + U.escapeHtml(p.name) + '</strong><div class="field-hint mono">' + U.escapeHtml(p.slug) + "</div></td>" +
        '<td><span class="badge badge-blue">' + U.escapeHtml(p.category) + "</span></td>" +
        '<td>' + U.escapeHtml(p.version || "—") + "</td>" +
        '<td><span class="badge ' + (p.published ? "badge-green" : "badge-slate") + '">' + (p.published ? "Published" : "Draft") + "</span></td>" +
        '<td><span class="badge ' + (dl.available ? "badge-green" : "badge-amber") + '">' + U.escapeHtml(dl.available ? "Link Ready" : dl.label) + "</span></td>" +
        '<td><div style="display:flex;flex-wrap:wrap;gap:6px;">' +
        '<button type="button" class="btn btn-outline-light btn-sm" data-action="edit-prod" data-id="' + U.escapeHtml(p.id) + '">' + I.icon("edit", 14) + " Edit</button>" +
        '<button type="button" class="btn btn-outline-light btn-sm" data-action="toggle-prod" data-id="' + U.escapeHtml(p.id) + '">' + I.icon(p.published ? "eyeOff" : "eye", 14) + "</button>" +
        '<a href="product.html?slug=' + encodeURIComponent(p.slug) + '" target="_blank" class="btn btn-outline-light btn-sm">' + I.icon("externalLink", 14) + "</a>" +
        '<button type="button" class="btn btn-danger btn-sm" data-action="del-prod" data-id="' + U.escapeHtml(p.id) + '">' + I.icon("trash", 14) + "</button>" +
        "</div></td>" +
        "</tr>"
      );
    }).join("");

    return (
      '<div class="admin-card">' +
      '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:14px;margin-bottom:18px;">' +
      '<div><h2 style="margin:0 0 4px;">Manage Apps, Games &amp; Software</h2><p class="text-muted-light" style="margin:0;font-size:0.9rem;">Add, edit, publish, or unpublish products. Dukaan Hisaab ERP is locked in its dedicated showcase tab.</p></div>' +
      '<button type="button" class="btn btn-primary" id="addProductBtn">' + I.icon("plus", 16) + " Add App / Game</button>" +
      "</div>" +
      (rows
        ? '<div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>Product</th><th>Category</th><th>Version</th><th>Status</th><th>Download</th><th>Actions</th></tr></thead><tbody>' + rows + "</tbody></table></div>"
        : '<div class="empty-state" style="padding:36px 20px;"><h3>No Apps or Games Added Yet</h3><p>Click <strong>Add App / Game</strong> to publish your first real product with screenshots, video, version notes, and download link.</p></div>') +
      "</div>"
    );
  }

  function renderProductEditor(d) {
    var catOpts = cfg.categories.map(function (c) {
      return '<option value="' + U.escapeHtml(c) + '"' + (d.category === c ? " selected" : "") + ">" + U.escapeHtml(c) + "</option>";
    }).join("");

    var shotThumbs = (d.screenshots || []).map(function (src, i) {
      return thumbHtml(src, "rm-shot", i);
    }).join("");

    var promoThumbs = (d.promoImages || []).map(function (src, i) {
      return thumbHtml(src, "rm-promo", i);
    }).join("");

    return (
      '<div class="admin-card">' +
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:18px;">' +
      '<h2 style="margin:0;">' + (state.editingProductId ? "Edit Product" : "Add New App / Game") + "</h2>" +
      '<button type="button" class="btn btn-outline-light btn-sm" id="cancelProductBtn">Cancel</button>' +
      "</div>" +
      '<div id="productFormAlert"></div>' +
      '<form id="productEditorForm">' +
      '<div class="form-grid">' +
      '<div class="field"><label for="pe-name">Product Name *</label><input class="input" id="pe-name" name="name" value="' + U.escapeHtml(d.name) + '" placeholder="e.g. Your Real App Name" required /></div>' +
      '<div class="field"><label for="pe-category">Category *</label><select class="select" id="pe-category" name="category">' + catOpts + "</select></div>" +
      '<div class="field"><label for="pe-platform">Platform *</label><input class="input" id="pe-platform" name="platform" value="' + U.escapeHtml(d.platform) + '" placeholder="e.g. Android 8.0+ / Windows 10/11" required /></div>' +
      '<div class="field"><label for="pe-version">Version</label><input class="input" id="pe-version" name="version" value="' + U.escapeHtml(d.version) + '" placeholder="e.g. 1.0.0" /></div>' +
      '<div class="field"><label for="pe-size">File Size</label><input class="input" id="pe-size" name="fileSize" value="' + U.escapeHtml(d.fileSize) + '" placeholder="e.g. 42 MB" /></div>' +
      '<div class="field"><label for="pe-date">Release Date</label><input class="input" id="pe-date" name="releaseDate" type="date" value="' + U.escapeHtml(d.releaseDate) + '" /></div>' +
      '<div class="field full"><label for="pe-short">Short Description</label><input class="input" id="pe-short" name="shortDescription" value="' + U.escapeHtml(d.shortDescription) + '" placeholder="Brief one-line summary for listing cards" /></div>' +
      '<div class="field full"><label for="pe-desc">Full Detailed Description *</label><textarea class="textarea" id="pe-desc" name="description" required placeholder="Full overview of your app, game, or software...">' + U.escapeHtml(d.description) + "</textarea></div>" +
      '<div class="field full"><label for="pe-features">Main Features (one per line)</label><textarea class="textarea" id="pe-features" name="features" style="min-height:96px;" placeholder="Fast offline performance\nClean modern UI\nCloud backup support">' + U.escapeHtml((d.features || []).join("\n")) + "</textarea></div>" +
      '<div class="field full"><label for="pe-whatsnew">What\'s New (Release Notes)</label><textarea class="textarea" id="pe-whatsnew" name="whatsNew" style="min-height:84px;" placeholder="Bug fixes, new levels, performance improvements...">' + U.escapeHtml(d.whatsNew) + "</textarea></div>" +
      '<div class="field"><label for="pe-logo-url">Product Logo URL or Upload</label><input class="input" id="pe-logo-url" name="logo" value="' + U.escapeHtml(d.logo) + '" placeholder="https://... or upload below" /><input type="file" id="pe-logo-file" accept="image/*" style="margin-top:6px;" /></div>' +
      '<div class="field"><label for="pe-yt">YouTube Video URL</label><input class="input" id="pe-yt" name="youtubeUrl" value="' + U.escapeHtml(d.youtubeUrl) + '" placeholder="https://www.youtube.com/watch?v=..." /></div>' +
      '<div class="field full"><label for="pe-demo">Direct Demo Video URL (.mp4 / .webm)</label><input class="input" id="pe-demo" name="demoVideoUrl" value="' + U.escapeHtml(d.demoVideoUrl) + '" placeholder="Optional direct video URL" /></div>' +
      '<div class="field"><label>Screenshots Gallery (Upload Images)</label><input type="file" id="pe-shots-file" accept="image/*" multiple /><div class="thumb-row">' + (shotThumbs || '<span class="field-hint">No screenshots added yet.</span>') + "</div></div>" +
      '<div class="field"><label>Promotional Images (Upload Images)</label><input type="file" id="pe-promo-file" accept="image/*" multiple /><div class="thumb-row">' + (promoThumbs || '<span class="field-hint">No promo images added yet.</span>') + "</div></div>" +
      '<div class="field"><label for="pe-dl-ext">External Download Link (Play Store / Itch / Official Mirror)</label><input class="input" id="pe-dl-ext" name="downloadUrl" value="' + U.escapeHtml(d.downloadUrl) + '" placeholder="Leave blank if unavailable (shows Coming Soon)" /></div>' +
      '<div class="field"><label for="pe-dl-dir">Direct Hosted File URL (.apk / .zip / .exe)</label><input class="input" id="pe-dl-dir" name="directFileUrl" value="' + U.escapeHtml(d.directFileUrl) + '" placeholder="Optional hosted file URL" /></div>' +
      (Auth.hasRole(["owner", "leader"])
        ? '<div class="field full"><label for="pe-apk-file">Direct APK Upload (Team Leader / Owner Only — Browser Storage)</label>' +
          '<input type="file" id="pe-apk-file" accept=".apk,application/vnd.android.package-archive" />' +
          '<div class="field-hint">' +
          (d.apkFileRef
            ? 'Attached: <strong class="mono">' + U.escapeHtml(d.apkFileName || "release.apk") + '</strong> (' + U.escapeHtml(d.fileSize || "size saved") + ') ' +
              '<button type="button" class="btn btn-danger btn-sm" id="removeInlineApkBtn" style="margin-left:8px;padding:4px 9px;font-size:0.75rem;">Remove APK</button>'
            : "Uploads .apk into browser storage with auto file size & SHA-256 checksum. For public multi-device downloads, use the APK Uploads tab → GitHub Releases.") +
          "</div></div>"
        : "") +
      '<div class="field"><label for="pe-dl-status">Download Button Status</label><select class="select" id="pe-dl-status" name="downloadStatus">' +
      opt("auto", "Auto (Available if URL present, else Coming Soon)", d.downloadStatus) +
      opt("coming-soon", "Force: Coming Soon", d.downloadStatus) +
      opt("unavailable", "Force: Download Unavailable", d.downloadStatus) +
      "</select></div>" +
      '<div class="field" style="justify-content:center;gap:10px;">' +
      '<label style="display:flex;align-items:center;gap:8px;cursor:pointer;"><input type="checkbox" name="published"' + (d.published ? " checked" : "") + " /> Publish on website</label>" +
      '<label style="display:flex;align-items:center;gap:8px;cursor:pointer;"><input type="checkbox" name="featured"' + (d.featured ? " checked" : "") + " /> Show in Featured Products</label>" +
      "</div>" +
      "</div>" +
      '<div style="display:flex;gap:12px;margin-top:14px;">' +
      '<button type="submit" class="btn btn-primary">' + I.icon("check", 16) + " Save Product</button>" +
      '<button type="button" class="btn btn-outline-light" id="cancelProductBtn2">Cancel</button>' +
      "</div></form></div>"
    );
  }

  /* --------------------------------------------------------------------------
     Tab: APK Uploads (Team Leader & Owner Only — Dukaan Hisaab ERP Excluded!)
     -------------------------------------------------------------------------- */
  function renderApkTab() {
    var eligible = state.catalog.products.filter(function (p) {
      return !p.showcaseOnly && !Store.isDukaanSlug(p.slug);
    });
    var productOpts = eligible.map(function (p) {
      return '<option value="' + U.escapeHtml(p.id) + '">' + U.escapeHtml(p.name) + " (" + U.escapeHtml(p.category) + " · v" + U.escapeHtml(p.version || "—") + ")</option>";
    }).join("");

    var apkRows = eligible.map(function (p) {
      var dl = UI.getDownloadState(p);
      var source = p.directFileUrl
        ? '<span class="badge badge-green">Public URL</span>'
        : p.apkFileRef
          ? '<span class="badge badge-blue">Browser APK</span>'
          : p.downloadUrl
            ? '<span class="badge badge-green">External Link</span>'
            : '<span class="badge badge-slate">No APK</span>';
      return (
        "<tr>" +
        '<td><strong>' + U.escapeHtml(p.name) + '</strong><div class="field-hint">' + U.escapeHtml(p.apkFileName || p.category) + "</div></td>" +
        '<td>' + U.escapeHtml(p.version || "—") + "</td>" +
        '<td class="mono" style="font-size:0.84rem;">' + U.escapeHtml(p.fileSize || "—") + "</td>" +
        "<td>" + source + "</td>" +
        '<td class="mono" style="font-size:0.72rem;max-width:160px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="' + U.escapeHtml(p.apkSha256 || "") + '">' + U.escapeHtml(p.apkSha256 ? p.apkSha256.slice(0, 16) + "…" : "—") + "</td>" +
        '<td><div style="display:flex;gap:6px;flex-wrap:wrap;">' +
        '<a href="product.html?slug=' + encodeURIComponent(p.slug) + '" target="_blank" class="btn btn-outline-light btn-sm">' + I.icon("externalLink", 14) + " Open</a>" +
        (p.apkFileRef ? '<button type="button" class="btn btn-danger btn-sm" data-action="rm-prod-apk" data-id="' + U.escapeHtml(p.id) + '">' + I.icon("trash", 14) + " Remove APK</button>" : "") +
        "</div></td></tr>"
      );
    }).join("");

    return (
      '<div class="lock-banner">' +
      I.icon("shield", 20) +
      '<div><strong>Team Leader APK Release Center:</strong> Upload Android <code>.apk</code> builds for Apps &amp; Games. <strong>Dukaan Hisaab ERP is strictly excluded</strong> and can never receive an APK or download link.</div>' +
      "</div>" +
      '<div class="alert" style="background:var(--warning-bg);color:#92400e;border:1px solid rgba(217,119,6,0.35);">' +
      I.icon("info", 20) +
      '<span><strong>Sabhi visitors ko website par dikhane ke liye (Important):</strong> Local <em>Browser Storage</em> me upload kiya hua APK sirf aapke phone/browser me dikhta hai. Sabhi logo ko dikhane ke liye <strong>Option 1 (GitHub Releases + Auto-Publish)</strong> use karein — ye APK upload karke <code>data/catalog.json</code> automatically live update kar deta hai!</span>' +
      "</div>" +
      '<div class="grid-2">' +
      '<div class="admin-card" style="border:2px solid var(--blue-500);">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">' +
      '<span class="badge badge-green">Recommended · Public For Everyone</span>' +
      '<a href="https://github.com/game-rx/alfa-k-developer-group/releases/new" target="_blank" rel="noopener" style="font-size:0.8rem;font-weight:600;color:var(--blue-600);">Open GitHub Releases ↗</a>' +
      '</div>' +
      '<h2 style="margin-bottom:6px;">1. Publish APK Live (GitHub Releases)</h2>' +
      '<p class="text-muted-light" style="font-size:0.88rem;margin-bottom:14px;">Uploads your <code>.apk</code> (up to 2 GB) to <strong>game-rx/alfa-k-developer-group</strong> Releases AND automatically updates <code>data/catalog.json</code> so <strong>everyone on every phone/PC</strong> can see &amp; download it (~1 min).</p>' +
      '<div id="apkGhAlert"></div>' +
      '<form id="apkGhForm">' +
      '<div class="field"><label for="gh-target">Target App / Game *</label>' +
      '<select class="select" id="gh-target" name="targetId">' + productOpts + '<option value="__new__">+ Create New Android App / Game</option></select>' +
      "</div>" +
      '<div id="ghNewAppFields" style="' + (eligible.length ? "display:none;" : "") + '">' +
      '<div class="field"><label for="gh-new-name">New App / Game Name *</label><input class="input" id="gh-new-name" name="newName" placeholder="e.g. Alfa K Utility App" /></div>' +
      '<div class="field"><label for="gh-new-cat">Category</label><select class="select" id="gh-new-cat" name="newCategory"><option value="Android Apps">Android Apps</option><option value="Mobile Games">Mobile Games</option></select></div>' +
      '<div class="field"><label for="gh-new-desc">Short Description</label><input class="input" id="gh-new-desc" name="newDesc" placeholder="Brief description shown to all visitors" /></div>' +
      "</div>" +
      '<div class="form-grid">' +
      '<div class="field"><label for="gh-tag">Release Tag / Version *</label><input class="input" id="gh-tag" name="tag" placeholder="e.g. v1.0.0" required /></div>' +
      '<div class="field"><label for="gh-file">Select .apk File *</label><input class="input" id="gh-file" name="apkFile" type="file" accept=".apk,application/vnd.android.package-archive" required /></div>' +
      "</div>" +
      '<div class="field"><label for="gh-notes">What\'s New (Optional)</label><textarea class="textarea" id="gh-notes" name="whatsNew" style="min-height:66px;" placeholder="Key changes in this release..."></textarea></div>' +
      '<div class="field"><label for="gh-token">GitHub Personal Access Token (Session Only — Never Saved) *</label><input class="input" id="gh-token" name="token" type="password" autocomplete="off" placeholder="ghp_... (repo / contents + releases scope)" required />' +
      '<div class="field-hint">Used only for this request, cleared immediately after upload.</div></div>' +
      '<button type="submit" class="btn btn-primary" id="apkGhSubmitBtn" style="width:100%;">' + I.icon("upload", 16) + " Upload APK &amp; Publish Live to Everyone</button>" +
      "</form></div>" +
      '<div class="admin-card">' +
      '<span class="badge badge-amber" style="margin-bottom:8px;">Private Device Preview Only</span>' +
      '<h2 style="margin-bottom:6px;">2. Save APK Locally (Sirf Is Phone Me)</h2>' +
      '<p class="text-muted-light" style="font-size:0.88rem;margin-bottom:16px;">⚠️ <strong>Warning:</strong> Files saved here stay in <em>this browser only</em> and are <strong>not visible to other visitors</strong>. Use this only for testing/preview before publishing with Option 1.</p>' +
      '<div id="apkLocalAlert"></div>' +
      '<form id="apkLocalForm">' +
      '<div class="field"><label for="apk-target">Target App / Game *</label>' +
      '<select class="select" id="apk-target" name="targetId">' + productOpts + '<option value="__new__">+ Create New Android App Entry</option></select>' +
      "</div>" +
      '<div id="apkNewAppFields" style="' + (eligible.length ? "display:none;" : "") + '">' +
      '<div class="field"><label for="apk-new-name">New Android App Name *</label><input class="input" id="apk-new-name" name="newName" placeholder="e.g. Alfa K Utility App" /></div>' +
      '<div class="field"><label for="apk-new-cat">Category</label><select class="select" id="apk-new-cat" name="newCategory"><option value="Android Apps">Android Apps</option><option value="Mobile Games">Mobile Games</option></select></div>' +
      "</div>" +
      '<div class="form-grid">' +
      '<div class="field"><label for="apk-ver">Version *</label><input class="input" id="apk-ver" name="version" placeholder="e.g. 1.0.0" required /></div>' +
      '<div class="field"><label for="apk-file">Select .apk File *</label><input class="input" id="apk-file" name="apkFile" type="file" accept=".apk,application/vnd.android.package-archive" required /></div>' +
      "</div>" +
      '<div class="field"><label for="apk-notes">What\'s New (Release Notes)</label><textarea class="textarea" id="apk-notes" name="whatsNew" style="min-height:66px;" placeholder="Key changes in this APK build..."></textarea></div>' +
      '<button type="submit" class="btn btn-outline-light" id="apkLocalSubmitBtn">' + I.icon("upload", 16) + " Save Local Preview Only</button>" +
      "</form></div></div>" +
      '<div class="admin-card">' +
      '<h2 style="margin-bottom:12px;">Attached APK &amp; Release Status</h2>' +
      (apkRows
        ? '<div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>App / Game</th><th>Version</th><th>Size</th><th>Source</th><th>SHA-256</th><th>Actions</th></tr></thead><tbody>' + apkRows + "</tbody></table></div>"
        : '<div class="empty-state" style="padding:32px 20px;"><h3>No Downloadable Apps or Games Yet</h3><p>Use <strong>Option 1 (GitHub Releases)</strong> above to publish your first Android APK live for everyone.</p></div>') +
      "</div>"
    );
  }

  /* --------------------------------------------------------------------------
     Tab 2: Dukaan Hisaab ERP Showcase Editor (STRICTLY NO DOWNLOAD FIELDS!)
     -------------------------------------------------------------------------- */
  function renderDukaanTab() {
    var d = state.catalog.dukaanHisaab;
    var shotsHtml = (d.screenshots || []).map(function (item, i) {
      var src = typeof item === "string" ? item : item.src;
      return thumbHtml(src, "rm-dukaan-shot", i);
    }).join("");

    return (
      '<div class="admin-card">' +
      '<div class="lock-banner">' +
      I.icon("lock", 20) +
      '<div><strong>Showcase-Only Lock Active:</strong> Dukaan Hisaab ERP can never have a download button, external download URL, EXE upload, or APK upload on this website. Visitors are always directed to <em>Contact for Purchase</em>.</div>' +
      "</div>" +
      '<h2 style="margin-bottom:6px;">Dukaan Hisaab ERP Showcase Settings</h2>' +
      '<p class="text-muted-light" style="font-size:0.9rem;margin-bottom:20px;">Update tagline, showcase screenshots, or demo video URL for the dedicated landing page.</p>' +
      '<form id="dukaanEditorForm">' +
      '<div class="field"><label for="dk-tagline">Showcase Tagline</label><textarea class="textarea" id="dk-tagline" name="tagline" style="min-height:84px;">' + U.escapeHtml(d.tagline) + "</textarea></div>" +
      '<div class="form-grid">' +
      '<div class="field"><label for="dk-yt">Demo YouTube URL</label><input class="input" id="dk-yt" name="youtubeUrl" value="' + U.escapeHtml(d.youtubeUrl || "") + '" placeholder="https://www.youtube.com/watch?v=..." /></div>' +
      '<div class="field"><label for="dk-demo">Direct Demo Video URL</label><input class="input" id="dk-demo" name="demoVideoUrl" value="' + U.escapeHtml(d.demoVideoUrl || "") + '" placeholder="Optional .mp4 / .webm demo link" /></div>' +
      "</div>" +
      '<div class="field"><label>Upload Real Software Screenshots (Images Only — No EXE/APK)</label><input type="file" id="dk-shots-file" accept="image/*" multiple /><div class="thumb-row">' + (shotsHtml || '<span class="field-hint">Using default showcase visuals.</span>') + "</div></div>" +
      '<div style="display:flex;gap:12px;margin-top:16px;">' +
      '<button type="submit" class="btn btn-primary">' + I.icon("check", 16) + " Save Showcase</button>" +
      '<a href="dukaan-hisaab.html" target="_blank" class="btn btn-outline-light">' + I.icon("externalLink", 15) + " Preview ERP Page</a>" +
      "</div></form></div>"
    );
  }

  /* --------------------------------------------------------------------------
     Tab 3: Upcoming Projects CRUD
     -------------------------------------------------------------------------- */
  function renderUpcomingTab() {
    if (state.upcomingDraft) return renderUpcomingEditor(state.upcomingDraft);
    var rows = state.catalog.upcoming.map(function (item) {
      return (
        "<tr>" +
        "<td><strong>" + U.escapeHtml(item.name) + "</strong></td>" +
        "<td>" + U.escapeHtml(item.platform || "TBA") + "</td>" +
        '<td><span class="badge badge-blue">' + U.escapeHtml(item.status || "Coming Soon") + "</span></td>" +
        '<td><span class="badge ' + (item.published !== false ? "badge-green" : "badge-slate") + '">' + (item.published !== false ? "Visible" : "Hidden") + "</span></td>" +
        '<td><div style="display:flex;gap:6px;">' +
        '<button type="button" class="btn btn-outline-light btn-sm" data-action="edit-upc" data-id="' + U.escapeHtml(item.id) + '">' + I.icon("edit", 14) + " Edit</button>" +
        '<button type="button" class="btn btn-danger btn-sm" data-action="del-upc" data-id="' + U.escapeHtml(item.id) + '">' + I.icon("trash", 14) + "</button>" +
        "</div></td></tr>"
      );
    }).join("");

    return (
      '<div class="admin-card">' +
      '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:14px;margin-bottom:18px;">' +
      '<div><h2 style="margin:0 0 4px;">Upcoming Projects</h2><p class="text-muted-light" style="margin:0;font-size:0.9rem;">Announce projects currently in development with posters, preview videos, and Coming Soon status.</p></div>' +
      '<button type="button" class="btn btn-primary" id="addUpcomingBtn">' + I.icon("plus", 16) + " Add Upcoming Project</button>" +
      "</div>" +
      (rows
        ? '<div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>Project</th><th>Platform</th><th>Expected Status</th><th>Visibility</th><th>Actions</th></tr></thead><tbody>' + rows + "</tbody></table></div>"
        : '<div class="empty-state" style="padding:36px 20px;"><h3>No Upcoming Projects Yet</h3><p>Click <strong>Add Upcoming Project</strong> to showcase what Alfa K Developer Group is building next.</p></div>') +
      "</div>"
    );
  }

  function renderUpcomingEditor(d) {
    var statusOpts = cfg.upcomingStatuses.map(function (s) {
      return opt(s, s, d.status);
    }).join("");
    return (
      '<div class="admin-card">' +
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:18px;">' +
      '<h2 style="margin:0;">' + (state.editingUpcomingId ? "Edit Upcoming Project" : "Add Upcoming Project") + "</h2>" +
      '<button type="button" class="btn btn-outline-light btn-sm" id="cancelUpcBtn">Cancel</button>' +
      "</div>" +
      '<form id="upcomingEditorForm">' +
      '<div class="form-grid">' +
      '<div class="field"><label for="ue-name">Project Name *</label><input class="input" id="ue-name" name="name" value="' + U.escapeHtml(d.name) + '" required /></div>' +
      '<div class="field"><label for="ue-platform">Target Platform</label><input class="input" id="ue-platform" name="platform" value="' + U.escapeHtml(d.platform) + '" placeholder="Android / Windows / PC" /></div>' +
      '<div class="field"><label for="ue-status">Expected Status</label><select class="select" id="ue-status" name="status">' + statusOpts + "</select></div>" +
      '<div class="field" style="justify-content:center;"><label style="display:flex;align-items:center;gap:8px;cursor:pointer;"><input type="checkbox" name="published"' + (d.published !== false ? " checked" : "") + " /> Show publicly with Coming Soon badge</label></div>" +
      '<div class="field full"><label for="ue-desc">Description *</label><textarea class="textarea" id="ue-desc" name="description" required>' + U.escapeHtml(d.description) + "</textarea></div>" +
      '<div class="field"><label for="ue-logo">Project Logo URL or Upload</label><input class="input" id="ue-logo" name="logo" value="' + U.escapeHtml(d.logo) + '" placeholder="https://..." /><input type="file" id="ue-logo-file" accept="image/*" style="margin-top:6px;" /></div>' +
      '<div class="field"><label for="ue-poster">Promotional Poster URL or Upload</label><input class="input" id="ue-poster" name="poster" value="' + U.escapeHtml(d.poster) + '" placeholder="https://..." /><input type="file" id="ue-poster-file" accept="image/*" style="margin-top:6px;" /></div>' +
      '<div class="field full"><label for="ue-video">Preview Video URL (YouTube or Direct .mp4)</label><input class="input" id="ue-video" name="previewVideoUrl" value="' + U.escapeHtml(d.previewVideoUrl) + '" placeholder="https://www.youtube.com/watch?v=..." /></div>' +
      "</div>" +
      '<div style="display:flex;gap:12px;margin-top:12px;">' +
      '<button type="submit" class="btn btn-primary">' + I.icon("check", 16) + " Save Project</button>" +
      '<button type="button" class="btn btn-outline-light" id="cancelUpcBtn2">Cancel</button>' +
      "</div></form></div>"
    );
  }

  /* --------------------------------------------------------------------------
     Tab 4: Contact & Purchase Inquiries
     -------------------------------------------------------------------------- */
  function renderInquiriesTab(list) {
    if (!list.length) {
      return '<div class="admin-card"><div class="empty-state" style="padding:36px 20px;"><h3>No Inquiries Saved Yet</h3><p>Messages submitted via the Contact or Dukaan Hisaab ERP Purchase forms appear here.</p></div></div>';
    }
    var cards = list.map(function (item) {
      return (
        '<div style="padding:18px;border:1px solid var(--slate-200);border-radius:12px;margin-bottom:14px;">' +
        '<div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:10px;margin-bottom:8px;">' +
        '<div><strong>' + U.escapeHtml(item.subject) + '</strong><div class="field-hint">' + U.escapeHtml(item.name) + " · " + U.escapeHtml(item.email) + " · " + U.formatDate(item.createdAt) + "</div></div>" +
        '<button type="button" class="btn btn-danger btn-sm" data-action="del-inq" data-id="' + U.escapeHtml(item.id) + '">' + I.icon("trash", 14) + " Delete</button>" +
        "</div>" +
        '<p style="white-space:pre-line;margin:0;color:var(--slate-700);font-size:0.93rem;">' + U.escapeHtml(item.message) + "</p>" +
        "</div>"
      );
    }).join("");
    return '<div class="admin-card"><h2 style="margin-bottom:16px;">Saved Contact &amp; ERP Inquiries</h2>' + cards + "</div>";
  }

  /* --------------------------------------------------------------------------
     Tab 5: Team Members & Role Management (Owner Only)
     -------------------------------------------------------------------------- */
  function renderTeamTab(members, session) {
    var rows = members.map(function (m) {
      var isSelf = session && session.id === m.id;
      return (
        "<tr>" +
        '<td><strong>' + U.escapeHtml(m.name) + '</strong>' + (isSelf ? ' <span class="badge badge-blue">You</span>' : "") + '<div class="field-hint mono">' + U.escapeHtml(m.email) + "</div></td>" +
        '<td><select class="select" style="padding:6px 10px;width:auto;" data-action="role-member" data-id="' + U.escapeHtml(m.id) + '"' + (isSelf ? " disabled" : "") + ">" +
        opt("owner", "Owner", m.role) +
        opt("leader", "Team Leader", m.role) +
        opt("editor", "Editor", m.role) +
        opt("support", "Support", m.role) +
        "</select></td>" +
        '<td><span class="badge ' + (m.active ? "badge-green" : "badge-amber") + '">' + (m.active ? "Active" : "Disabled") + "</span></td>" +
        '<td>' + U.escapeHtml(m.lastLoginAt ? U.formatDate(m.lastLoginAt) : "Never") + "</td>" +
        '<td><div style="display:flex;flex-wrap:wrap;gap:6px;">' +
        '<button type="button" class="btn btn-outline-light btn-sm" data-action="reset-member-pw" data-id="' + U.escapeHtml(m.id) + '" data-name="' + U.escapeHtml(m.name) + '">Reset PW</button>' +
        (isSelf ? "" : '<button type="button" class="btn btn-outline-light btn-sm" data-action="toggle-member" data-id="' + U.escapeHtml(m.id) + '">' + (m.active ? "Disable" : "Enable") + "</button>") +
        (isSelf ? "" : '<button type="button" class="btn btn-danger btn-sm" data-action="del-member" data-id="' + U.escapeHtml(m.id) + '">' + I.icon("trash", 14) + "</button>") +
        "</div></td></tr>"
      );
    }).join("");

    return (
      '<div class="admin-card">' +
      '<h2 style="margin-bottom:6px;">Add Team Member</h2>' +
      '<p class="text-muted-light" style="font-size:0.9rem;margin-bottom:18px;">Create accounts for Editors (apps/games/upcoming) or Support staff (inquiries). All passwords are salted &amp; hashed with PBKDF2-SHA256.</p>' +
      '<div id="teamMemberAlert"></div>' +
      '<form id="addMemberForm">' +
      '<div class="form-grid">' +
      '<div class="field"><label for="tm-name">Full Name *</label><input class="input" id="tm-name" name="name" placeholder="Team member name" required /></div>' +
      '<div class="field"><label for="tm-email">Email Address *</label><input class="input" id="tm-email" name="email" type="email" placeholder="member@domain.com" required /></div>' +
      '<div class="field"><label for="tm-role">Role</label><select class="select" id="tm-role" name="role">' +
      opt("leader", "Team Leader — APK Uploads, Apps, Games, Upcoming & Inquiries", "leader") +
      opt("editor", "Editor — Apps, Games, ERP Showcase & Upcoming", "leader") +
      opt("support", "Support — Inquiries Inbox Only", "leader") +
      opt("owner", "Owner — Full Access incl. Team Management", "leader") +
      "</select></div>" +
      '<div class="field"><label for="tm-pass">Temporary Password (min 8 chars) *</label><input class="input" id="tm-pass" name="password" type="password" placeholder="Min 8 characters" required /></div>' +
      "</div>" +
      '<button type="submit" class="btn btn-primary">' + I.icon("plus", 16) + " Add Team Member</button>" +
      "</form></div>" +
      '<div class="admin-card">' +
      '<h2 style="margin-bottom:14px;">Registered Team Accounts</h2>' +
      '<div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>Member</th><th>Role</th><th>Status</th><th>Last Login</th><th>Actions</th></tr></thead><tbody>' + rows + "</tbody></table></div>" +
      "</div>"
    );
  }

  /* --------------------------------------------------------------------------
     Tab 6: Deploy / Export / Security
     -------------------------------------------------------------------------- */
  function renderSettingsTab(isOwner) {
    var deployCard = isOwner
      ? '<div class="admin-card">' +
        '<h2 style="margin-bottom:8px;">Publish &amp; Export Catalog</h2>' +
        '<p class="text-muted-light" style="font-size:0.9rem;">Export your catalog as <code>data/catalog.json</code> and commit/upload it to GitHub to publish changes for all visitors worldwide.</p>' +
        '<div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:16px;">' +
        '<button type="button" class="btn btn-primary" id="exportCatalogBtn">' + I.icon("download", 16) + " Export catalog.json</button>" +
        '<label class="btn btn-outline-light" style="cursor:pointer;">' + I.icon("upload", 16) + ' Import JSON<input type="file" id="importCatalogInput" accept="application/json" style="display:none;" /></label>' +
        '<button type="button" class="btn btn-danger btn-sm" id="resetCatalogBtn">Reset Local Changes</button>' +
        "</div>" +
        '<div class="alert alert-info" style="margin-top:18px;margin-bottom:0;">' +
        '<span>Official Contact Email is configured in <code>js/config.js</code> (currently <strong class="mono">' + U.escapeHtml(cfg.officialEmail) + "</strong>).</span>" +
        "</div>" +
        '<hr style="border:0;border-top:1px solid var(--slate-200);margin:20px 0;" />' +
        '<h3 style="font-size:1.05rem;margin-bottom:6px;">Sync Catalog Live to GitHub (One-Click Publish)</h3>' +
        '<p class="text-muted-light" style="font-size:0.84rem;margin-bottom:10px;">Commits your current catalog directly to <code>data/catalog.json</code> on GitHub so every visitor sees your changes (~1 min).</p>' +
        '<div id="syncGhStatus"></div>' +
        '<form id="syncGhForm">' +
        '<div class="field"><label for="sync-gh-token">GitHub Personal Access Token (Session Only)</label><input class="input" id="sync-gh-token" name="token" type="password" autocomplete="off" placeholder="ghp_..." required /></div>' +
        '<button type="submit" class="btn btn-primary btn-sm" id="syncGhBtn">' + I.icon("upload", 15) + " Publish Catalog Live to GitHub</button>" +
        "</form></div>"
      : '<div class="admin-card"><h2 style="margin-bottom:8px;">Workspace Info</h2><p class="text-muted-light" style="margin:0;">Catalog export/import and team member controls are restricted to the Owner role.</p></div>';

    return (
      '<div class="grid-2">' +
      deployCard +
      '<div class="admin-card">' +
      '<h2 style="margin-bottom:8px;">Change My Password</h2>' +
      '<div id="pwStatus"></div>' +
      '<form id="changePwForm">' +
      '<div class="field"><label for="pw-cur">Current Password</label><input class="input" id="pw-cur" name="current" type="password" required /></div>' +
      '<div class="field"><label for="pw-new">New Password (min 8 chars)</label><input class="input" id="pw-new" name="next" type="password" required /></div>' +
      '<button type="submit" class="btn btn-navy">' + I.icon("lock", 15) + " Update Password</button>" +
      "</form></div></div>"
    );
  }

  function thumbHtml(src, action, idx) {
    var attr = src.indexOf("idb:") === 0
      ? 'src="assets/images/hero-abstract.svg" data-media-ref="' + U.escapeHtml(src) + '"'
      : 'src="' + U.escapeHtml(U.sanitizeUrl(src, false)) + '"';
    return (
      '<div class="thumb-item"><img ' + attr + ' alt="Preview" />' +
      '<button type="button" class="thumb-remove" data-action="' + action + '" data-idx="' + idx + '" aria-label="Remove image">' + I.icon("x", 12) + "</button></div>"
    );
  }

  function opt(val, label, selected) {
    return '<option value="' + U.escapeHtml(val) + '"' + (val === selected ? " selected" : "") + ">" + U.escapeHtml(label) + "</option>";
  }

  /* --------------------------------------------------------------------------
     Handlers
     -------------------------------------------------------------------------- */
  function bindActiveTabHandlers() {
    if (state.tab === "products") {
      var addBtn = document.getElementById("addProductBtn");
      if (addBtn) {
        addBtn.addEventListener("click", function () {
          state.editingProductId = null;
          state.productDraft = {
            name: "", category: "Android Apps", platform: "Android", version: "",
            fileSize: "", releaseDate: "", shortDescription: "", description: "",
            features: [], whatsNew: "", logo: "", youtubeUrl: "", demoVideoUrl: "",
            screenshots: [], promoImages: [], downloadUrl: "", directFileUrl: "",
            downloadStatus: "auto", published: true, featured: false
          };
          renderDashboard();
        });
      }

      if (state.productDraft) {
        bindProductEditorHandlers();
        return;
      }

      Array.prototype.forEach.call(root.querySelectorAll("[data-action='edit-prod']"), function (btn) {
        btn.addEventListener("click", function () {
          var found = state.catalog.products.find(function (p) { return p.id === btn.getAttribute("data-id"); });
          if (!found) return;
          state.editingProductId = found.id;
          state.productDraft = JSON.parse(JSON.stringify(found));
          renderDashboard();
        });
      });

      Array.prototype.forEach.call(root.querySelectorAll("[data-action='toggle-prod']"), function (btn) {
        btn.addEventListener("click", function () {
          Store.toggleProductPublished(btn.getAttribute("data-id")).then(function (cat) {
            state.catalog = cat;
            UI.toast("Publication status updated.");
            renderDashboard();
          });
        });
      });

      Array.prototype.forEach.call(root.querySelectorAll("[data-action='del-prod']"), function (btn) {
        btn.addEventListener("click", function () {
          if (!confirm("Delete this product from the catalog?")) return;
          Store.deleteProduct(btn.getAttribute("data-id")).then(function (cat) {
            state.catalog = cat;
            UI.toast("Product deleted.");
            renderDashboard();
          });
        });
      });
    } else if (state.tab === "apk") {
      bindApkTabHandlers();
    } else if (state.tab === "dukaan") {
      var dkForm = document.getElementById("dukaanEditorForm");
      var dkFile = document.getElementById("dk-shots-file");
      if (dkFile) {
        dkFile.addEventListener("change", function () {
          handleMultiImageUpload(dkFile.files, function (refs) {
            var cur = state.catalog.dukaanHisaab.screenshots || [];
            refs.forEach(function (ref, i) {
              cur.push({ src: ref, caption: "Dukaan Hisaab ERP Screenshot " + (cur.length + 1) });
            });
            Store.updateDukaanShowcase({ screenshots: cur }).then(function (cat) {
              state.catalog = cat;
              UI.toast("Screenshots uploaded.");
              renderDashboard();
            });
          });
        });
      }
      Array.prototype.forEach.call(root.querySelectorAll("[data-action='rm-dukaan-shot']"), function (btn) {
        btn.addEventListener("click", function () {
          var idx = Number(btn.getAttribute("data-idx"));
          var cur = (state.catalog.dukaanHisaab.screenshots || []).filter(function (_, i) { return i !== idx; });
          Store.updateDukaanShowcase({ screenshots: cur }).then(function (cat) {
            state.catalog = cat;
            renderDashboard();
          });
        });
      });
      if (dkForm) {
        dkForm.addEventListener("submit", function (e) {
          e.preventDefault();
          Store.updateDukaanShowcase({
            tagline: dkForm.elements.tagline.value.trim(),
            youtubeUrl: dkForm.elements.youtubeUrl.value.trim(),
            demoVideoUrl: dkForm.elements.demoVideoUrl.value.trim()
          }).then(function (cat) {
            state.catalog = cat;
            UI.toast("Dukaan Hisaab ERP showcase updated (download remains disabled).");
            renderDashboard();
          });
        });
      }
    } else if (state.tab === "upcoming") {
      var addUpc = document.getElementById("addUpcomingBtn");
      if (addUpc) {
        addUpc.addEventListener("click", function () {
          state.editingUpcomingId = null;
          state.upcomingDraft = { name: "", platform: "Android / PC", status: "Coming Soon", description: "", logo: "", poster: "", previewVideoUrl: "", published: true };
          renderDashboard();
        });
      }
      if (state.upcomingDraft) {
        bindUpcomingEditorHandlers();
        return;
      }
      Array.prototype.forEach.call(root.querySelectorAll("[data-action='edit-upc']"), function (btn) {
        btn.addEventListener("click", function () {
          var found = state.catalog.upcoming.find(function (u) { return u.id === btn.getAttribute("data-id"); });
          if (!found) return;
          state.editingUpcomingId = found.id;
          state.upcomingDraft = JSON.parse(JSON.stringify(found));
          renderDashboard();
        });
      });
      Array.prototype.forEach.call(root.querySelectorAll("[data-action='del-upc']"), function (btn) {
        btn.addEventListener("click", function () {
          if (!confirm("Delete this upcoming project?")) return;
          Store.deleteUpcoming(btn.getAttribute("data-id")).then(function (cat) {
            state.catalog = cat;
            UI.toast("Upcoming project removed.");
            renderDashboard();
          });
        });
      });
    } else if (state.tab === "inquiries") {
      Array.prototype.forEach.call(root.querySelectorAll("[data-action='del-inq']"), function (btn) {
        btn.addEventListener("click", function () {
          Store.deleteInquiry(btn.getAttribute("data-id"));
          UI.toast("Inquiry deleted.");
          renderDashboard();
        });
      });
    } else if (state.tab === "team") {
      var addMemberForm = document.getElementById("addMemberForm");
      var tmAlert = document.getElementById("teamMemberAlert");
      if (addMemberForm) {
        addMemberForm.addEventListener("submit", function (e) {
          e.preventDefault();
          Auth.addMember({
            name: addMemberForm.elements.name.value,
            email: addMemberForm.elements.email.value,
            role: addMemberForm.elements.role.value,
            password: addMemberForm.elements.password.value
          }).then(function () {
            UI.toast("Team member added.");
            renderDashboard();
          }).catch(function (err) {
            tmAlert.innerHTML = '<div class="alert alert-error">' + U.escapeHtml(err.message) + "</div>";
          });
        });
      }
      Array.prototype.forEach.call(root.querySelectorAll("[data-action='role-member']"), function (sel) {
        sel.addEventListener("change", function () {
          try {
            Auth.updateMemberRole(sel.getAttribute("data-id"), sel.value);
            UI.toast("Member role updated.");
            renderDashboard();
          } catch (err) {
            UI.toast(err.message, true);
            renderDashboard();
          }
        });
      });
      Array.prototype.forEach.call(root.querySelectorAll("[data-action='toggle-member']"), function (btn) {
        btn.addEventListener("click", function () {
          try {
            Auth.toggleMemberActive(btn.getAttribute("data-id"));
            UI.toast("Member status updated.");
            renderDashboard();
          } catch (err) {
            UI.toast(err.message, true);
          }
        });
      });
      Array.prototype.forEach.call(root.querySelectorAll("[data-action='del-member']"), function (btn) {
        btn.addEventListener("click", function () {
          if (!confirm("Remove this team member permanently?")) return;
          try {
            Auth.deleteMember(btn.getAttribute("data-id"));
            UI.toast("Team member removed.");
            renderDashboard();
          } catch (err) {
            UI.toast(err.message, true);
          }
        });
      });
      Array.prototype.forEach.call(root.querySelectorAll("[data-action='reset-member-pw']"), function (btn) {
        btn.addEventListener("click", function () {
          var np = prompt("Enter a new password (min 8 characters) for " + btn.getAttribute("data-name") + ":");
          if (np === null) return;
          Auth.resetMemberPassword(btn.getAttribute("data-id"), np)
            .then(function () { UI.toast("Member password reset."); })
            .catch(function (err) { UI.toast(err.message, true); });
        });
      });
    } else if (state.tab === "settings") {
      var exportBtn = document.getElementById("exportCatalogBtn");
      if (exportBtn) {
        exportBtn.addEventListener("click", function () {
          var blob = new Blob([JSON.stringify(state.catalog, null, 2)], { type: "application/json" });
          var a = document.createElement("a");
          a.href = URL.createObjectURL(blob);
          a.download = "catalog.json";
          a.click();
          UI.toast("Exported catalog.json — replace data/catalog.json to deploy.");
        });
      }
      var importInput = document.getElementById("importCatalogInput");
      if (importInput) {
        importInput.addEventListener("change", function (e) {
          var f = e.target.files[0];
          if (!f) return;
          var reader = new FileReader();
          reader.onload = function () {
            try {
              var parsed = JSON.parse(reader.result);
              Store.importCatalog(parsed).then(function (cat) {
                state.catalog = cat;
                UI.toast("Catalog imported successfully.");
                renderDashboard();
              });
            } catch (err) {
              UI.toast("Invalid JSON file.", true);
            }
          };
          reader.readAsText(f);
        });
      }
      var resetBtn = document.getElementById("resetCatalogBtn");
      if (resetBtn) {
        resetBtn.addEventListener("click", function () {
          if (!confirm("Reset local catalog edits back to data/catalog.json?")) return;
          Store.resetToBaseline().then(function (cat) {
            state.catalog = cat;
            UI.toast("Catalog reset to baseline.");
            renderDashboard();
          });
        });
      }
      var syncGhForm = document.getElementById("syncGhForm");
      if (syncGhForm) {
        syncGhForm.addEventListener("submit", function (e) {
          e.preventDefault();
          var tok = syncGhForm.elements.token.value.trim();
          var st = document.getElementById("syncGhStatus");
          var btn = document.getElementById("syncGhBtn");
          if (!tok) return;
          btn.disabled = true;
          btn.textContent = "Publishing to GitHub...";
          syncCatalogToGitHub(state.catalog, tok, "Publish updated catalog.json from Team Workspace")
            .then(function () {
              syncGhForm.elements.token.value = "";
              btn.disabled = false;
              btn.innerHTML = I.icon("upload", 15) + " Publish Catalog Live to GitHub";
              st.innerHTML = '<div class="alert alert-success">Published live to <code>data/catalog.json</code>! Everyone will see updates in ~1 minute.</div>';
              UI.toast("Catalog published live to GitHub!");
            })
            .catch(function (err) {
              btn.disabled = false;
              btn.innerHTML = I.icon("upload", 15) + " Publish Catalog Live to GitHub";
              st.innerHTML = '<div class="alert alert-error">' + U.escapeHtml(err.message) + "</div>";
            });
        });
      }
      document.getElementById("changePwForm").addEventListener("submit", function (e) {
        e.preventDefault();
        var f = e.target;
        var pwStatus = document.getElementById("pwStatus");
        Auth.changePassword(f.elements.current.value, f.elements.next.value)
          .then(function () {
            f.reset();
            pwStatus.innerHTML = '<div class="alert alert-success">Password updated successfully.</div>';
          })
          .catch(function (err) {
            pwStatus.innerHTML = '<div class="alert alert-error">' + U.escapeHtml(err.message) + "</div>";
          });
      });
    }
  }

  function syncProductDraftFromForm(form) {
    var d = state.productDraft;
    d.name = form.elements.name.value;
    d.category = form.elements.category.value;
    d.platform = form.elements.platform.value;
    d.version = form.elements.version.value;
    d.fileSize = form.elements.fileSize.value;
    d.releaseDate = form.elements.releaseDate.value;
    d.shortDescription = form.elements.shortDescription.value;
    d.description = form.elements.description.value;
    d.features = form.elements.features.value.split("\n").map(function (s) { return s.trim(); }).filter(Boolean);
    d.whatsNew = form.elements.whatsNew.value;
    d.logo = form.elements.logo.value.trim();
    d.youtubeUrl = form.elements.youtubeUrl.value.trim();
    d.demoVideoUrl = form.elements.demoVideoUrl.value.trim();
    d.downloadUrl = form.elements.downloadUrl.value.trim();
    d.directFileUrl = form.elements.directFileUrl.value.trim();
    d.downloadStatus = form.elements.downloadStatus.value;
    d.published = form.elements.published.checked;
    d.featured = form.elements.featured.checked;
  }

  function bindProductEditorHandlers() {
    var form = document.getElementById("productEditorForm");
    var alertBox = document.getElementById("productFormAlert");
    function cancel() {
      state.productDraft = null;
      state.editingProductId = null;
      renderDashboard();
    }
    document.getElementById("cancelProductBtn").addEventListener("click", cancel);
    document.getElementById("cancelProductBtn2").addEventListener("click", cancel);

    document.getElementById("pe-logo-file").addEventListener("change", function (e) {
      if (!e.target.files[0]) return;
      syncProductDraftFromForm(form);
      U.saveUploadedImage(e.target.files[0], 512)
        .then(function (ref) {
          state.productDraft.logo = ref;
          UI.toast("Logo uploaded.");
          renderDashboard();
        })
        .catch(function (err) { UI.toast(err.message, true); });
    });

    document.getElementById("pe-shots-file").addEventListener("change", function (e) {
      syncProductDraftFromForm(form);
      handleMultiImageUpload(e.target.files, function (refs) {
        state.productDraft.screenshots = (state.productDraft.screenshots || []).concat(refs);
        UI.toast("Screenshots added.");
        renderDashboard();
      });
    });

    document.getElementById("pe-promo-file").addEventListener("change", function (e) {
      syncProductDraftFromForm(form);
      handleMultiImageUpload(e.target.files, function (refs) {
        state.productDraft.promoImages = (state.productDraft.promoImages || []).concat(refs);
        UI.toast("Promotional images added.");
        renderDashboard();
      });
    });

    Array.prototype.forEach.call(root.querySelectorAll("[data-action='rm-shot']"), function (btn) {
      btn.addEventListener("click", function () {
        syncProductDraftFromForm(form);
        var idx = Number(btn.getAttribute("data-idx"));
        state.productDraft.screenshots.splice(idx, 1);
        renderDashboard();
      });
    });

    Array.prototype.forEach.call(root.querySelectorAll("[data-action='rm-promo']"), function (btn) {
      btn.addEventListener("click", function () {
        syncProductDraftFromForm(form);
        var idx = Number(btn.getAttribute("data-idx"));
        state.productDraft.promoImages.splice(idx, 1);
        renderDashboard();
      });
    });

    var inlineApk = document.getElementById("pe-apk-file");
    if (inlineApk) {
      inlineApk.addEventListener("change", function (e) {
        var f = e.target.files[0];
        if (!f) return;
        syncProductDraftFromForm(form);
        if (Store.isDukaanSlug(state.productDraft.name)) {
          UI.toast("Dukaan Hisaab ERP cannot have an APK upload.", true);
          e.target.value = "";
          return;
        }
        UI.toast("Saving APK & computing SHA-256...");
        U.saveUploadedApk(f).then(function (meta) {
          state.productDraft.apkFileRef = meta.ref;
          state.productDraft.apkFileName = meta.fileName;
          state.productDraft.apkSha256 = meta.sha256;
          state.productDraft.fileSize = meta.sizeText;
          UI.toast("APK attached: " + meta.fileName + " (" + meta.sizeText + ")");
          renderDashboard();
        }).catch(function (err) {
          UI.toast(err.message, true);
        });
      });
    }

    var rmInlineApk = document.getElementById("removeInlineApkBtn");
    if (rmInlineApk) {
      rmInlineApk.addEventListener("click", function () {
        syncProductDraftFromForm(form);
        var oldRef = state.productDraft.apkFileRef;
        state.productDraft.apkFileRef = "";
        state.productDraft.apkFileName = "";
        state.productDraft.apkSha256 = "";
        U.deleteStoredAsset(oldRef).then(function () {
          UI.toast("Attached APK removed.");
          renderDashboard();
        });
      });
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      syncProductDraftFromForm(form);
      if (!state.productDraft.name.trim()) {
        alertBox.innerHTML = '<div class="alert alert-error">Product name is required.</div>';
        return;
      }
      if (state.editingProductId) state.productDraft.id = state.editingProductId;
      Store.saveProduct(state.productDraft)
        .then(function (cat) {
          state.catalog = cat;
          state.productDraft = null;
          state.editingProductId = null;
          UI.toast("Product saved.");
          renderDashboard();
        })
        .catch(function (err) {
          alertBox.innerHTML = '<div class="alert alert-error">' + U.escapeHtml(err.message) + "</div>";
        });
    });
  }

  function syncUpcomingFromForm(form) {
    var d = state.upcomingDraft;
    d.name = form.elements.name.value;
    d.platform = form.elements.platform.value;
    d.status = form.elements.status.value;
    d.description = form.elements.description.value;
    d.logo = form.elements.logo.value.trim();
    d.poster = form.elements.poster.value.trim();
    d.previewVideoUrl = form.elements.previewVideoUrl.value.trim();
    d.published = form.elements.published.checked;
  }

  function bindUpcomingEditorHandlers() {
    var form = document.getElementById("upcomingEditorForm");
    function cancel() {
      state.upcomingDraft = null;
      state.editingUpcomingId = null;
      renderDashboard();
    }
    document.getElementById("cancelUpcBtn").addEventListener("click", cancel);
    document.getElementById("cancelUpcBtn2").addEventListener("click", cancel);

    document.getElementById("ue-logo-file").addEventListener("change", function (e) {
      if (!e.target.files[0]) return;
      syncUpcomingFromForm(form);
      U.saveUploadedImage(e.target.files[0], 512).then(function (ref) {
        state.upcomingDraft.logo = ref;
        UI.toast("Logo uploaded.");
        renderDashboard();
      }).catch(function (err) { UI.toast(err.message, true); });
    });

    document.getElementById("ue-poster-file").addEventListener("change", function (e) {
      if (!e.target.files[0]) return;
      syncUpcomingFromForm(form);
      U.saveUploadedImage(e.target.files[0], 1400).then(function (ref) {
        state.upcomingDraft.poster = ref;
        UI.toast("Poster uploaded.");
        renderDashboard();
      }).catch(function (err) { UI.toast(err.message, true); });
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      syncUpcomingFromForm(form);
      if (state.editingUpcomingId) state.upcomingDraft.id = state.editingUpcomingId;
      Store.saveUpcoming(state.upcomingDraft).then(function (cat) {
        state.catalog = cat;
        state.upcomingDraft = null;
        state.editingUpcomingId = null;
        UI.toast("Upcoming project saved.");
        renderDashboard();
      });
    });
  }

  function buildPublicCatalogJson(catalog) {
    var clean = JSON.parse(JSON.stringify(catalog));
    clean.updatedAt = new Date().toISOString();
    // Strip device-local IndexedDB references so public visitors never get broken assets
    clean.products = (clean.products || []).map(function (p) {
      if (p.logo && p.logo.indexOf("idb:") === 0) p.logo = "";
      p.screenshots = (p.screenshots || []).filter(function (s) { return s && s.indexOf("idb:") !== 0; });
      p.promoImages = (p.promoImages || []).filter(function (s) { return s && s.indexOf("idb:") !== 0; });
      if (p.apkFileRef && p.apkFileRef.indexOf("idb-apk:") === 0) {
        p.apkFileRef = "";
      }
      return p;
    });
    clean.upcoming = (clean.upcoming || []).map(function (u) {
      if (u.logo && u.logo.indexOf("idb:") === 0) u.logo = "";
      if (u.poster && u.poster.indexOf("idb:") === 0) u.poster = "";
      return u;
    });
    if (clean.dukaanHisaab) {
      delete clean.dukaanHisaab.downloadUrl;
      delete clean.dukaanHisaab.directFileUrl;
      delete clean.dukaanHisaab.apkFileRef;
      delete clean.dukaanHisaab.apkFileName;
      delete clean.dukaanHisaab.apkSha256;
      delete clean.dukaanHisaab.exeUrl;
      delete clean.dukaanHisaab.apkUrl;
    }
    return JSON.stringify(clean, null, 2) + "\n";
  }

  function syncCatalogToGitHub(catalog, token, message) {
    var repo = "game-rx/alfa-k-developer-group";
    var url = "https://api.github.com/repos/" + repo + "/contents/data/catalog.json";
    var headers = {
      "Authorization": "Bearer " + token,
      "Accept": "application/vnd.github+json",
      "Content-Type": "application/json"
    };
    var contentStr = buildPublicCatalogJson(catalog);
    var encoded = btoa(unescape(encodeURIComponent(contentStr)));
    return fetch(url, { headers: headers }).then(function (res) {
      if (res.status === 404) return null;
      return res.json().then(function (data) {
        if (!res.ok) throw new Error(data.message || "Could not read data/catalog.json on GitHub.");
        return data.sha;
      });
    }).then(function (sha) {
      var body = {
        message: message || "Update catalog.json from Team Workspace",
        content: encoded,
        branch: "main"
      };
      if (sha) body.sha = sha;
      return fetch(url, {
        method: "PUT",
        headers: headers,
        body: JSON.stringify(body)
      }).then(function (res) {
        return res.json().then(function (data) {
          if (!res.ok) throw new Error(data.message || "Could not commit data/catalog.json to GitHub.");
          return data;
        });
      });
    });
  }

  function bindApkTabHandlers() {
    var targetSel = document.getElementById("apk-target");
    var newFields = document.getElementById("apkNewAppFields");
    if (targetSel && newFields) {
      targetSel.addEventListener("change", function () {
        newFields.style.display = targetSel.value === "__new__" ? "" : "none";
      });
    }
    var ghTargetSel = document.getElementById("gh-target");
    var ghNewFields = document.getElementById("ghNewAppFields");
    if (ghTargetSel && ghNewFields) {
      ghTargetSel.addEventListener("change", function () {
        ghNewFields.style.display = ghTargetSel.value === "__new__" ? "" : "none";
      });
    }

    var localForm = document.getElementById("apkLocalForm");
    var localAlert = document.getElementById("apkLocalAlert");
    if (localForm) {
      localForm.addEventListener("submit", function (e) {
        e.preventDefault();
        var file = localForm.elements.apkFile.files[0];
        var version = localForm.elements.version.value.trim();
        var notes = localForm.elements.whatsNew.value.trim();
        var targetId = localForm.elements.targetId.value;
        var submitBtn = document.getElementById("apkLocalSubmitBtn");

        if (!file) {
          localAlert.innerHTML = '<div class="alert alert-error">Please select a valid .apk file.</div>';
          return;
        }
        var targetProduct = null;
        if (targetId === "__new__") {
          var newName = (localForm.elements.newName.value || "").trim();
          if (!newName) {
            localAlert.innerHTML = '<div class="alert alert-error">Please enter a name for the new Android App.</div>';
            return;
          }
          if (Store.isDukaanSlug(newName)) {
            localAlert.innerHTML = '<div class="alert alert-error">Dukaan Hisaab ERP is showcase-only and cannot have an APK.</div>';
            return;
          }
          targetProduct = {
            name: newName,
            category: localForm.elements.newCategory.value || "Android Apps",
            platform: "Android",
            shortDescription: "Official Android release from Alfa K Developer Group.",
            description: "Official Android APK published by Alfa K Developer Group.",
            published: true,
            featured: true,
            downloadStatus: "auto"
          };
        } else {
          targetProduct = state.catalog.products.find(function (p) { return p.id === targetId; });
          if (!targetProduct || targetProduct.showcaseOnly) {
            localAlert.innerHTML = '<div class="alert alert-error">Selected product cannot accept an APK upload.</div>';
            return;
          }
        }

        submitBtn.disabled = true;
        submitBtn.textContent = "Uploading & hashing APK...";
        U.saveUploadedApk(file).then(function (meta) {
          var oldRef = targetProduct.apkFileRef;
          targetProduct.apkFileRef = meta.ref;
          targetProduct.apkFileName = meta.fileName;
          targetProduct.apkSha256 = meta.sha256;
          targetProduct.fileSize = meta.sizeText;
          targetProduct.version = version || targetProduct.version || "1.0.0";
          targetProduct.releaseDate = new Date().toISOString().slice(0, 10);
          if (notes) targetProduct.whatsNew = notes;
          return Store.saveProduct(targetProduct).then(function (cat) {
            if (oldRef && oldRef !== meta.ref) return U.deleteStoredAsset(oldRef).then(function () { return cat; });
            return cat;
          }).then(function (cat) {
            state.catalog = cat;
            UI.toast("APK uploaded & attached: " + meta.fileName);
            renderDashboard();
          });
        }).catch(function (err) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = I.icon("upload", 16) + " Save Local Preview Only";
          localAlert.innerHTML = '<div class="alert alert-error">' + U.escapeHtml(err.message) + "</div>";
        });
      });
    }

    var ghForm = document.getElementById("apkGhForm");
    var ghAlert = document.getElementById("apkGhAlert");
    if (ghForm) {
      ghForm.addEventListener("submit", function (e) {
        e.preventDefault();
        var file = ghForm.elements.apkFile.files[0];
        var tag = ghForm.elements.tag.value.trim();
        var token = ghForm.elements.token.value.trim();
        var targetId = ghForm.elements.targetId.value;
        var submitBtn = document.getElementById("apkGhSubmitBtn");
        var targetProduct = null;
        if (targetId === "__new__") {
          var newName = (ghForm.elements.newName.value || "").trim();
          if (!newName) {
            ghAlert.innerHTML = '<div class="alert alert-error">Please enter a name for the new App or Game.</div>';
            return;
          }
          if (Store.isDukaanSlug(newName)) {
            ghAlert.innerHTML = '<div class="alert alert-error">Dukaan Hisaab ERP is showcase-only and cannot have an APK.</div>';
            return;
          }
          targetProduct = {
            name: newName,
            category: ghForm.elements.newCategory.value || "Android Apps",
            platform: "Android",
            shortDescription: (ghForm.elements.newDesc.value || "").trim() || "Official Android release from Alfa K Developer Group.",
            description: (ghForm.elements.newDesc.value || "").trim() || "Official Android APK published by Alfa K Developer Group.",
            published: true,
            featured: true,
            downloadStatus: "auto"
          };
        } else {
          targetProduct = state.catalog.products.find(function (p) { return p.id === targetId; });
        }

        if (!targetProduct || targetProduct.showcaseOnly) {
          ghAlert.innerHTML = '<div class="alert alert-error">Select a valid App or Game (not Dukaan Hisaab ERP).</div>';
          return;
        }
        if (!file || !/\.apk$/i.test(file.name)) {
          ghAlert.innerHTML = '<div class="alert alert-error">Only Android .apk files can be uploaded.</div>';
          return;
        }
        if (!tag || !token) {
          ghAlert.innerHTML = '<div class="alert alert-error">Release tag and GitHub token are required.</div>';
          return;
        }

        submitBtn.disabled = true;
        submitBtn.textContent = "Step 1/3: Creating GitHub Release...";
        var repo = "game-rx/alfa-k-developer-group";
        var headers = {
          "Authorization": "Bearer " + token,
          "Accept": "application/vnd.github+json",
          "Content-Type": "application/json"
        };

        U.computeSha256(file).then(function (sha256) {
          return fetch("https://api.github.com/repos/" + repo + "/releases", {
            method: "POST",
            headers: headers,
            body: JSON.stringify({
              tag_name: tag,
              name: targetProduct.name + " " + tag,
              body: "Official Android APK release for " + targetProduct.name + (sha256 ? "\n\nSHA-256: `" + sha256 + "`" : ""),
              draft: false,
              prerelease: false
            })
          }).then(function (res) {
            return res.json().then(function (data) {
              if (!res.ok) throw new Error(data.message || "Could not create GitHub Release.");
              return data;
            });
          }).then(function (release) {
            submitBtn.textContent = "Step 2/3: Uploading APK binary...";
            var uploadBase = release.upload_url.split("{")[0];
            return fetch(uploadBase + "?name=" + encodeURIComponent(file.name), {
              method: "POST",
              headers: {
                "Authorization": "Bearer " + token,
                "Content-Type": "application/vnd.android.package-archive"
              },
              body: file
            }).then(function (res) {
              return res.json().then(function (asset) {
                if (!res.ok) throw new Error(asset.message || "APK binary upload failed.");
                return asset;
              });
            }).then(function (asset) {
              targetProduct.directFileUrl = asset.browser_download_url;
              targetProduct.apkFileRef = "";
              targetProduct.apkFileName = asset.name;
              targetProduct.fileSize = U.formatFileSize(asset.size || file.size);
              targetProduct.version = tag.replace(/^v/i, "");
              targetProduct.releaseDate = new Date().toISOString().slice(0, 10);
              var notes = (ghForm.elements.whatsNew.value || "").trim();
              if (notes) targetProduct.whatsNew = notes;
              if (sha256) targetProduct.apkSha256 = sha256;
              return Store.saveProduct(targetProduct).then(function (cat) {
                submitBtn.textContent = "Step 3/3: Publishing catalog live...";
                return syncCatalogToGitHub(cat, token, "Publish " + targetProduct.name + " " + tag + " APK").then(function () {
                  state.catalog = cat;
                  ghForm.elements.token.value = "";
                  UI.toast("APK published LIVE for everyone! (~1 min to refresh GitHub Pages)");
                  renderDashboard();
                });
              });
            });
          });
        }).catch(function (err) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = I.icon("upload", 16) + " Upload APK &amp; Publish Live to Everyone";
          ghAlert.innerHTML = '<div class="alert alert-error">' + U.escapeHtml(err.message) + "</div>";
        });
      });
    }

    Array.prototype.forEach.call(root.querySelectorAll("[data-action='rm-prod-apk']"), function (btn) {
      btn.addEventListener("click", function () {
        var found = state.catalog.products.find(function (p) { return p.id === btn.getAttribute("data-id"); });
        if (!found || !confirm("Remove the browser-stored APK from " + found.name + "?")) return;
        var oldRef = found.apkFileRef;
        found.apkFileRef = "";
        found.apkFileName = "";
        found.apkSha256 = "";
        Store.saveProduct(found).then(function (cat) {
          return U.deleteStoredAsset(oldRef).then(function () { return cat; });
        }).then(function (cat) {
          state.catalog = cat;
          UI.toast("Browser-stored APK removed.");
          renderDashboard();
        });
      });
    });
  }

  function handleMultiImageUpload(fileList, done) {
    var files = Array.prototype.slice.call(fileList || []);
    if (!files.length) return;
    Promise.all(files.map(function (f) { return U.saveUploadedImage(f, 1400); }))
      .then(done)
      .catch(function (err) { UI.toast(err.message, true); });
  }

  boot();
})();
