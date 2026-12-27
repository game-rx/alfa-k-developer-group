(function () {
  var I = window.AlfaKIcons;
  var U = window.AlfaKUtils;
  var UI = window.AlfaKUI;
  var cfg = window.ALFAK_CONFIG;

  UI.init("products");
  Array.prototype.forEach.call(document.querySelectorAll("[data-icon]"), function (el) {
    el.innerHTML = I.icon(el.getAttribute("data-icon"), Number(el.getAttribute("data-size")) || 18);
  });

  var params = new URLSearchParams(window.location.search);
  var activeCategory = params.get("category") || "All";
  var allCategories = ["All"].concat(cfg.categories);
  if (allCategories.indexOf(activeCategory) === -1) activeCategory = "All";

  var searchInput = document.getElementById("productSearchInput");
  var filterMount = document.getElementById("categoryFilterMount");
  var gridMount = document.getElementById("productsGridMount");
  var allProducts = [];

  function renderPills() {
    filterMount.innerHTML = allCategories.map(function (cat) {
      return (
        '<button type="button" class="pill-btn ' + (cat === activeCategory ? "active" : "") + '" data-cat="' + U.escapeHtml(cat) + '">' +
        U.escapeHtml(cat) +
        "</button>"
      );
    }).join("");
    Array.prototype.forEach.call(filterMount.querySelectorAll(".pill-btn"), function (btn) {
      btn.addEventListener("click", function () {
        activeCategory = btn.getAttribute("data-cat");
        var nextUrl = activeCategory === "All" ? "products.html" : "products.html?category=" + encodeURIComponent(activeCategory);
        window.history.replaceState(null, "", nextUrl);
        renderPills();
        renderGrid();
      });
    });
  }

  function renderGrid() {
    var query = (searchInput.value || "").trim().toLowerCase();
    var filtered = allProducts.filter(function (p) {
      var matchCat = activeCategory === "All" || p.category === activeCategory;
      var hay = (p.name + " " + p.category + " " + p.platform + " " + p.shortDescription + " " + p.description).toLowerCase();
      var matchQ = !query || hay.indexOf(query) !== -1;
      return matchCat && matchQ;
    });

    if (!filtered.length) {
      var title = allProducts.length === 0
        ? (activeCategory === "All" ? "No Published Apps or Games Yet" : "No Published " + activeCategory + " Yet")
        : "No Matching Products Found";
      var body = allProducts.length === 0
        ? "This catalog displays verified products published by Alfa K Developer Group only. No placeholder or fake downloads are listed. New releases added via the Admin Panel appear here instantly."
        : "Try clearing your search filter or switching to another category.";

      gridMount.innerHTML =
        '<div class="empty-state">' +
        '<div class="icon-box icon-box-blue" style="margin:0 auto 16px;">' + I.icon(activeCategory === "All" ? "layers" : UI.categoryIconName(activeCategory), 24) + "</div>" +
        "<h3>" + U.escapeHtml(title) + "</h3>" +
        "<p>" + U.escapeHtml(body) + "</p>" +
        '<div class="empty-actions">' +
        (allProducts.length > 0 ? '<button type="button" class="btn btn-primary btn-sm" id="resetFiltersBtn">Reset Filters</button>' : "") +
        '<a href="upcoming.html" class="btn btn-outline-light btn-sm">Explore Upcoming Projects</a>' +
        '<a href="dukaan-hisaab.html" class="btn btn-navy btn-sm">View Dukaan Hisaab ERP</a>' +
        "</div></div>";

      var resetBtn = document.getElementById("resetFiltersBtn");
      if (resetBtn) {
        resetBtn.addEventListener("click", function () {
          activeCategory = "All";
          searchInput.value = "";
          renderPills();
          renderGrid();
        });
      }
      return;
    }

    gridMount.innerHTML = '<div class="grid-3">' + filtered.map(UI.buildProductCardHtml).join("") + "</div>";
    U.hydrateMediaElements(gridMount);
    UI.initReveal();
  }

  renderPills();
  searchInput.addEventListener("input", renderGrid);

  window.AlfaKStore.getPublishedProducts().then(function (list) {
    allProducts = list;
    renderGrid();
  });
})();
