(function () {
  "use strict";

  var utils = window.OlistUtils;
  if (!utils) return;

  var PAGE_SIZE = 20;
  var COUNTRY_AVG_LATE = 6.79;
  var allSellers = [];
  var filteredSellers = [];
  var currentPage = 1;

  function makeCell(label, contentNodeOrText) {
    var td = document.createElement("td");
    td.className = "data-table__cell";
    td.setAttribute("data-label", label);
    if (typeof contentNodeOrText === "string") {
      td.textContent = contentNodeOrText;
    } else if (contentNodeOrText) {
      td.appendChild(contentNodeOrText);
    }
    return td;
  }

  function fillSellerModal(seller) {
    if (!seller) return;
    var shortId = "#" + seller.id.slice(0, 8);
    var map = {
      "short-id": shortId,
      "full-id": seller.id,
      state: seller.state || utils.MISSING_TEXT,
      orders: utils.formatInt(seller.orders),
      revenue: utils.formatCurrency(seller.revenue, 2),
      days: utils.isValidNumber(seller.avg_delivery_days)
        ? utils.formatNumber(seller.avg_delivery_days, 1) + " дня"
        : utils.MISSING_TEXT,
      late: utils.formatPercent(seller.late_share, 2),
      score: utils.formatNumber(seller.avg_score, 2)
    };

    Object.keys(map).forEach(function (key) {
      var els = document.querySelectorAll('[data-modal-seller="' + key + '"]');
      for (var i = 0; i < els.length; i++) {
        els[i].textContent = map[key];
      }
    });

    var links = document.querySelectorAll('[data-modal-seller="profile-link"]');
    for (var j = 0; j < links.length; j++) {
      links[j].setAttribute("href", "seller.html?id=" + encodeURIComponent(seller.id));
    }
  }

  function createSellerRow(seller) {
    var tr = document.createElement("tr");
    tr.className = "data-table__row";

    var codeEl = document.createElement("code");
    codeEl.className = "data-table__code";
    codeEl.textContent = "#" + seller.id.slice(0, 8);
    tr.appendChild(makeCell("Продавец", codeEl));

    tr.appendChild(makeCell("Штат", seller.state || utils.MISSING_TEXT));
    tr.appendChild(makeCell("Заказы", utils.formatInt(seller.orders)));
    tr.appendChild(makeCell("Выручка, R$", utils.formatCurrency(seller.revenue, 2)));
    tr.appendChild(makeCell("Срок, дн.", utils.formatNumber(seller.avg_delivery_days, 1)));

    var lateText = utils.isValidNumber(seller.late_share)
      ? (seller.late_share > COUNTRY_AVG_LATE ? "\u25B2 " : "") + utils.formatPercent(seller.late_share, 2)
      : utils.MISSING_TEXT;
    tr.appendChild(makeCell("Просрочки", lateText));
    tr.appendChild(makeCell("Оценка", utils.formatNumber(seller.avg_score, 2)));

    var actions = document.createElement("div");
    actions.className = "data-table__actions";

    var link = document.createElement("a");
    link.className = "card__link";
    link.href = "seller.html?id=" + encodeURIComponent(seller.id);
    link.textContent = "Профиль";

    var btn = document.createElement("button");
    btn.className = "button button--secondary";
    btn.type = "button";
    btn.setAttribute("data-modal-open", "modal-seller");
    btn.setAttribute("data-seller-id", seller.id);
    btn.textContent = "Кратко";

    actions.appendChild(link);
    actions.appendChild(btn);
    tr.appendChild(makeCell("Действия", actions));

    return tr;
  }

  function renderTable() {
    var tbody = document.getElementById("sellers-tbody");
    var statusEl = document.getElementById("sellers-status");
    var infoEls = document.querySelectorAll("[data-pagination-info]");
    var prevBtns = document.querySelectorAll("[data-page-prev]");
    var nextBtns = document.querySelectorAll("[data-page-next]");
    if (!tbody) return;

    var total = filteredSellers.length;
    var totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    if (currentPage > totalPages) currentPage = totalPages;
    if (currentPage < 1) currentPage = 1;

    var start = (currentPage - 1) * PAGE_SIZE;
    var end = Math.min(start + PAGE_SIZE, total);
    var pageItems = filteredSellers.slice(start, end);

    tbody.textContent = "";
    if (pageItems.length === 0) {
      var emptyRow = document.createElement("tr");
      emptyRow.className = "data-table__row";
      var emptyCell = document.createElement("td");
      emptyCell.className = "data-table__cell";
      emptyCell.colSpan = 8;
      emptyCell.textContent = "По заданным условиям продавцы не найдены.";
      emptyRow.appendChild(emptyCell);
      tbody.appendChild(emptyRow);
    } else {
      var frag = document.createDocumentFragment();
      for (var i = 0; i < pageItems.length; i++) {
        frag.appendChild(createSellerRow(pageItems[i]));
      }
      tbody.appendChild(frag);
    }

    if (statusEl) {
      if (total === 0) {
        utils.setStatus(statusEl, "Найдено 0 из " + allSellers.length + " продавцов.", false);
      } else {
        var totalAbs = total % 100;
        var totalWord = (totalAbs !== 11 && totalAbs % 10 === 1) ? "продавца" : "продавцов";
        var rangeText = (start + 1 === end) ? String(end) : ((start + 1) + "–" + end);
        utils.setStatus(
          statusEl,
          "Показано: " + rangeText + " из " + total + " " + totalWord +
          " (всего в каталоге " + allSellers.length + ").",
          false
        );
      }
    }

    var pageText = "Страница " + currentPage + " из " + totalPages + " (по " + PAGE_SIZE + " продавцов на странице)";
    for (var j = 0; j < infoEls.length; j++) {
      infoEls[j].textContent = pageText;
    }
    for (var k = 0; k < prevBtns.length; k++) {
      prevBtns[k].disabled = currentPage <= 1;
    }
    for (var m = 0; m < nextBtns.length; m++) {
      nextBtns[m].disabled = currentPage >= totalPages || total === 0;
    }
  }

  function applyFiltersAndSort() {
    var searchEl = document.getElementById("seller-search");
    var sortEl = document.getElementById("seller-sort");
    var scoreEl = document.getElementById("seller-score-filter");

    var query = searchEl ? searchEl.value.trim().toLowerCase().replace(/^#/, "") : "";
    var sortMode = sortEl ? sortEl.value : "orders_desc";
    var scoreFilter = scoreEl ? scoreEl.value : "all";

    filteredSellers = allSellers.filter(function (s) {
      if (query) {
        var idMatch = s.id.toLowerCase().indexOf(query) !== -1;
        var stateMatch = (s.state || "").toLowerCase().indexOf(query) !== -1;
        if (!idMatch && !stateMatch) return false;
      }

      var score = s.avg_score;
      if (scoreFilter === "4.5") return utils.isValidNumber(score) && score >= 4.5;
      if (scoreFilter === "4.0") return utils.isValidNumber(score) && score >= 4.0;
      if (scoreFilter === "below4") return utils.isValidNumber(score) && score < 4.0;
      return true;
    });

    filteredSellers.sort(function (a, b) {
      if (sortMode === "revenue_desc") return (b.revenue || 0) - (a.revenue || 0);
      if (sortMode === "score_desc") return (b.avg_score || 0) - (a.avg_score || 0);
      if (sortMode === "late_desc") return (b.late_share || 0) - (a.late_share || 0);
      if (sortMode === "late_asc") return (a.late_share || 0) - (b.late_share || 0);
      return (b.orders || 0) - (a.orders || 0);
    });

    currentPage = 1;
    renderTable();
  }

  document.addEventListener("DOMContentLoaded", function () {
    var searchEl = document.getElementById("seller-search");
    var sortEl = document.getElementById("seller-sort");
    var scoreEl = document.getElementById("seller-score-filter");
    var prevBtns = document.querySelectorAll("[data-page-prev]");
    var nextBtns = document.querySelectorAll("[data-page-next]");
    var tableSection = document.getElementById("sellers-table-section");
    var tbody = document.getElementById("sellers-tbody");
    var statusEl = document.getElementById("sellers-status");

    if (searchEl) searchEl.addEventListener("input", applyFiltersAndSort);
    if (sortEl) sortEl.addEventListener("change", applyFiltersAndSort);
    if (scoreEl) scoreEl.addEventListener("change", applyFiltersAndSort);

    function changePage(delta, scrollToTop) {
      var totalPages = Math.max(1, Math.ceil(filteredSellers.length / PAGE_SIZE));
      var nextPage = currentPage + delta;
      if (nextPage < 1 || nextPage > totalPages) return;
      currentPage = nextPage;
      renderTable();
      if (scrollToTop && tableSection && typeof tableSection.scrollIntoView === "function") {
        tableSection.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }

    for (var p = 0; p < prevBtns.length; p++) {
      (function (btn) {
        btn.addEventListener("click", function () {
          changePage(-1, btn.id === "page-prev");
        });
      })(prevBtns[p]);
    }
    for (var n = 0; n < nextBtns.length; n++) {
      (function (btn) {
        btn.addEventListener("click", function () {
          changePage(1, btn.id === "page-next");
        });
      })(nextBtns[n]);
    }

    if (tbody) {
      tbody.addEventListener("click", function (event) {
        var btn = event.target.closest("[data-seller-id]");
        if (!btn) return;
        var id = btn.getAttribute("data-seller-id");
        for (var i = 0; i < allSellers.length; i++) {
          if (allSellers[i].id === id) {
            fillSellerModal(allSellers[i]);
            break;
          }
        }
      });
    }

    utils.fetchJson("data/sellers.json", statusEl, "Загрузка каталога продавцов...")
      .then(function (data) {
        allSellers = Array.isArray(data.sellers) ? data.sellers : [];
        applyFiltersAndSort();
      })
      .catch(function () {});
  });
})();
