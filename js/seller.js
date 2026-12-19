(function () {
  "use strict";

  var utils = window.OlistUtils;
  if (!utils) return;

  var COUNTRY_AVG_DAYS = 12.5;
  var COUNTRY_AVG_LATE = 6.79;
  var COUNTRY_AVG_SCORE = 4.16;
  var monthlyChart = null;

  function getPalette() {
    return {
      secondary: utils.getCssVar("--color-secondary", "#457B9D"),
      accent: utils.getCssVar("--color-accent", "#E63946"),
      text: utils.getCssVar("--color-text", "#1D3557"),
      border: utils.getCssVar("--color-border", "#C9D8DF")
    };
  }

  function findSellerById(sellers, queryId) {
    if (!Array.isArray(sellers) || sellers.length === 0) return { seller: null, notFound: false };
    if (!queryId) return { seller: sellers[0], notFound: false };

    var normalized = queryId.trim().toLowerCase().replace(/^#/, "");
    for (var i = 0; i < sellers.length; i++) {
      if (sellers[i].id.toLowerCase() === normalized) {
        return { seller: sellers[i], notFound: false };
      }
    }
    for (var j = 0; j < sellers.length; j++) {
      if (sellers[j].id.toLowerCase().indexOf(normalized) === 0) {
        return { seller: sellers[j], notFound: false };
      }
    }
    return { seller: sellers[0], notFound: true };
  }

  function setFields(prefix, map) {
    Object.keys(map).forEach(function (key) {
      var els = document.querySelectorAll('[data-' + prefix + '="' + key + '"]');
      for (var i = 0; i < els.length; i++) {
        els[i].textContent = map[key];
      }
    });
  }

  function renderProfile(seller, months) {
    var shortId = "#" + seller.id.slice(0, 8);
    document.title = "Продавец " + shortId + ": Olist Мониторинг";

    var daysText = utils.isValidNumber(seller.avg_delivery_days)
      ? utils.formatNumber(seller.avg_delivery_days, 1) + " дня"
      : utils.MISSING_TEXT;
    var scoreText = utils.isValidNumber(seller.avg_score)
      ? utils.formatNumber(seller.avg_score, 2) + " из 5"
      : utils.MISSING_TEXT;
    var ordersText = utils.formatInt(seller.orders) + " " + utils.pluralOrders(seller.orders);

    var daysNote = !utils.isValidNumber(seller.avg_delivery_days)
      ? "Нет данных для сравнения со средним сроком по стране (12,5 дня)."
      : seller.avg_delivery_days < COUNTRY_AVG_DAYS
        ? "Быстрее среднего срока по стране (12,5 дня)."
        : seller.avg_delivery_days > COUNTRY_AVG_DAYS
          ? "Медленнее среднего срока по стране (12,5 дня)."
          : "На уровне среднего срока по стране (12,5 дня).";

    setFields("seller", {
      "short-id": shortId,
      "full-id": seller.id,
      state: seller.state || utils.MISSING_TEXT,
      orders: ordersText,
      revenue: utils.formatCurrency(seller.revenue, 2),
      score: scoreText,
      days: daysText,
      "days-note": daysNote,
      late: utils.formatPercent(seller.late_share, 2),
      "similar-state": seller.state || utils.MISSING_TEXT
    });

    setFields("modal-seller", {
      "short-id": shortId,
      "full-id": seller.id,
      state: seller.state || utils.MISSING_TEXT,
      orders: utils.formatInt(seller.orders),
      revenue: utils.formatCurrency(seller.revenue, 2),
      days: daysText,
      late: utils.formatPercent(seller.late_share, 2),
      score: utils.formatNumber(seller.avg_score, 2)
    });

    var lateCard = document.getElementById("seller-late-card");
    var badgeEl = document.querySelector('[data-seller="late-badge"]');
    if (badgeEl && utils.isValidNumber(seller.late_share)) {
      if (seller.late_share > COUNTRY_AVG_LATE) {
        badgeEl.textContent = "\u25B2 Выше среднего по стране (6,79 %)";
        if (lateCard) lateCard.classList.add("card--accent");
      } else {
        badgeEl.textContent = "\u25BC Ниже или на уровне среднего (6,79 %)";
        if (lateCard) lateCard.classList.remove("card--accent");
      }
    }

    var captionEl = document.getElementById("seller-dynamic-caption");
    if (captionEl) {
      captionEl.textContent =
        "Продавец " + shortId + " выполнил " + ordersText +
        " за январь 2017 – август 2018 года на сумму " + utils.formatCurrency(seller.revenue, 2) + ".";
    }

    var series = Array.isArray(seller.monthly_orders) ? seller.monthly_orders : [];
    var activeMonths = 0;
    var firstActiveIdx = -1;
    var lastActiveIdx = -1;
    var peakVal = -1;
    var peakIdx = -1;
    for (var i = 0; i < series.length; i++) {
      if (series[i] > 0) {
        if (firstActiveIdx === -1) firstActiveIdx = i;
        lastActiveIdx = i;
        activeMonths++;
      }
      if (series[i] > peakVal) {
        peakVal = series[i];
        peakIdx = i;
      }
    }

    var noteEl = document.getElementById("seller-chart-conclusion");
    if (noteEl && peakIdx >= 0 && firstActiveIdx >= 0 && lastActiveIdx >= 0 &&
        months[peakIdx] && months[firstActiveIdx] && months[lastActiveIdx]) {
      var avgPerActive = activeMonths > 0 ? seller.orders / activeMonths : 0;
      var peakShare = seller.orders > 0 ? (peakVal / seller.orders) * 100 : 0;
      noteEl.textContent =
        "Продавец " + seller.id.slice(0, 8) + " был активен " + activeMonths +
        " " + utils.pluralMonths(activeMonths) + " из 20 (период активности: " +
        utils.formatMonthLong(months[firstActiveIdx]) + " – " +
        utils.formatMonthLong(months[lastActiveIdx]) + " года) и выполнил " + ordersText +
        ", в среднем по " + utils.formatNumber(avgPerActive, 1) +
        " заказа за активный месяц. Наибольший спрос пришёлся на " +
        utils.formatMonthLong(months[peakIdx]) + " года, когда было доставлено " +
        utils.formatInt(peakVal) + " " + utils.pluralOrders(peakVal) +
        ", или " + utils.formatPercent(peakShare, 1) + " всего объёма магазина.";
    }

    var summaryEl = document.getElementById("seller-summary-sentences");
    if (summaryEl) {
      var speedCmp = utils.isValidNumber(seller.avg_delivery_days)
        ? (seller.avg_delivery_days < COUNTRY_AVG_DAYS
            ? "быстрее среднего по площадке"
            : seller.avg_delivery_days > COUNTRY_AVG_DAYS
              ? "медленнее среднего по площадке"
              : "на уровне среднего по площадке") +
          " (" + daysText + " против 12,5 дня)"
        : "нет данных по сроку доставки";
      var scoreCmp = utils.isValidNumber(seller.avg_score)
        ? (seller.avg_score > COUNTRY_AVG_SCORE
            ? "выше среднего значения 4,16"
            : seller.avg_score < COUNTRY_AVG_SCORE
              ? "ниже среднего значения 4,16"
              : "на уровне среднего значения 4,16") +
          " (" + utils.formatNumber(seller.avg_score, 2) + " балла)"
        : "нет данных по оценке";

      summaryEl.textContent =
        "Магазин " + seller.id.slice(0, 8) + " из штата " + (seller.state || utils.MISSING_TEXT) +
        " доставил " + ordersText + " с выручкой " + utils.formatCurrency(seller.revenue, 2) +
        ". Посылки идут " + speedCmp + " при доле просрочек " + utils.formatPercent(seller.late_share, 2) +
        ", а средняя оценка покупателей " + scoreCmp + ".";
    }
  }

  function renderMonthlyChart(seller, months) {
    var canvas = document.getElementById("seller-monthly-chart");
    if (!canvas || typeof window.Chart !== "function") return;

    var series = Array.isArray(seller.monthly_orders) ? seller.monthly_orders : [];
    var maxVal = Math.max.apply(null, series.length ? series : [0]);
    var palette = getPalette();

    var labels = months.map(function (ym) {
      return utils.formatMonthShort(ym);
    });
    var colors = series.map(function (v) {
      return v === maxVal && maxVal > 0 ? palette.accent : palette.secondary;
    });

    if (monthlyChart) {
      monthlyChart.destroy();
    }

    monthlyChart = new window.Chart(canvas.getContext("2d"), {
      type: "bar",
      data: {
        labels: labels,
        datasets: [
          {
            label: "Доставлено заказов",
            data: series,
            backgroundColor: colors,
            borderRadius: 4
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              title: function (items) {
                return utils.formatMonthLong(months[items[0].dataIndex]);
              },
              label: function (ctx) {
                var val = ctx.parsed.y;
                return "Заказов: " + utils.formatInt(val);
              }
            }
          }
        },
        scales: {
          x: {
            ticks: { color: palette.text, font: { size: 12 } },
            grid: { display: false }
          },
          y: {
            beginAtZero: true,
            ticks: {
              color: palette.text,
              font: { size: 12 },
              callback: function (value) {
                return utils.formatInt(value);
              }
            },
            grid: { color: palette.border }
          }
        }
      }
    });
  }

  function renderSimilarSellers(seller, allSellers) {
    var grid = document.getElementById("similar-sellers-grid");
    if (!grid) return;

    var sameState = allSellers.filter(function (s) {
      return s.id !== seller.id && s.state === seller.state;
    });
    sameState.sort(function (a, b) {
      return Math.abs(a.orders - seller.orders) - Math.abs(b.orders - seller.orders);
    });

    var picked = sameState.slice(0, 3);
    if (picked.length < 3) {
      var used = new Set(picked.map(function (s) { return s.id; }));
      used.add(seller.id);
      var rest = allSellers.filter(function (s) { return !used.has(s.id); });
      rest.sort(function (a, b) {
        return Math.abs(a.orders - seller.orders) - Math.abs(b.orders - seller.orders);
      });
      picked = picked.concat(rest.slice(0, 3 - picked.length));
    }

    grid.textContent = "";
    var frag = document.createDocumentFragment();
    picked.forEach(function (item) {
      var card = document.createElement("article");
      card.className = "card";

      var h3 = document.createElement("h3");
      h3.className = "card__title";
      h3.textContent = "Продавец #" + item.id.slice(0, 8);

      var val = document.createElement("p");
      val.className = "card__value";
      val.textContent = utils.formatInt(item.orders) + " " + utils.pluralOrders(item.orders);

      var text = document.createElement("p");
      text.className = "card__text";
      text.textContent =
        "Штат " + item.state + ", выручка " + utils.formatCurrency(item.revenue, 2) +
        ", просрочки " + utils.formatPercent(item.late_share, 2) +
        ", оценка " + utils.formatNumber(item.avg_score, 2) + ".";

      var link = document.createElement("a");
      link.className = "card__link";
      link.href = "seller.html?id=" + encodeURIComponent(item.id);
      link.textContent = "Открыть профиль";

      card.appendChild(h3);
      card.appendChild(val);
      card.appendChild(text);
      card.appendChild(link);
      frag.appendChild(card);
    });
    grid.appendChild(frag);
  }

  document.addEventListener("DOMContentLoaded", function () {
    var statusEl = document.getElementById("seller-chart-status");
    var params = new URLSearchParams(window.location.search);
    var requestedId = params.get("id");

    utils.fetchJson("data/sellers.json", statusEl, "Загрузка профиля продавца...")
      .then(function (data) {
        var sellers = Array.isArray(data.sellers) ? data.sellers : [];
        var months = data.meta && Array.isArray(data.meta.months) ? data.meta.months : [];
        var found = findSellerById(sellers, requestedId);

        if (!found.seller) {
          utils.setStatus(statusEl, "В каталоге нет записей о продавцах.", true);
          return;
        }

        if (found.notFound) {
          utils.setStatus(
            statusEl,
            "Продавец по коду «" + requestedId + "» не найден в каталоге (порог от 30 заказов); показан лидер рейтинга.",
            false
          );
        } else {
          utils.setStatus(
            statusEl,
            "Показаны данные продавца #" + found.seller.id.slice(0, 8) + " (штат " + found.seller.state + "). Красный столбец — пиковый месяц.",
            false
          );
        }

        renderProfile(found.seller, months);
        renderMonthlyChart(found.seller, months);
        renderSimilarSellers(found.seller, sellers);
      })
      .catch(function () {});
  });
})();
