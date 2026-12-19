(function () {
  "use strict";

  var utils = window.OlistUtils;
  if (!utils) return;

  var STORAGE_KEYS = {
    latenessMetric: "olist.reviews.metric",
    scoreFilter: "olist.reviews.score",
    lateFilter: "olist.reviews.late",
    ruOnly: "olist.reviews.ruOnly"
  };

  var reviewsData = null;
  var distChart = null;
  var latenessChart = null;

  function getPalette() {
    return {
      primary: utils.getCssVar("--color-primary", "#1D3557"),
      secondary: utils.getCssVar("--color-secondary", "#457B9D"),
      accent: utils.getCssVar("--color-accent", "#E63946"),
      text: utils.getCssVar("--color-text", "#1D3557"),
      border: utils.getCssVar("--color-border", "#C9D8DF")
    };
  }

  function formatDelayLabel(comment) {
    if (!comment.is_late) return "Вовремя";
    return "Опоздание " + utils.formatInt(comment.days_late) + " " + utils.pluralDays(comment.days_late);
  }

  function fillReviewModal(comment) {
    if (!comment) return;
    var map = {
      ref: "#" + comment.ref,
      meta: comment.score + " из 5, штат " + (comment.state || utils.MISSING_TEXT) + ", " + formatDelayLabel(comment).toLowerCase(),
      text: comment.text || utils.MISSING_TEXT,
      translation: comment.ru || "перевод для этого отзыва не добавлен."
    };

    Object.keys(map).forEach(function (key) {
      var els = document.querySelectorAll('[data-modal-review="' + key + '"]');
      for (var i = 0; i < els.length; i++) {
        els[i].textContent = map[key];
      }
    });
  }

  function renderDistribution() {
    if (!reviewsData || typeof window.Chart !== "function") return;
    var dist = Array.isArray(reviewsData.distribution) ? reviewsData.distribution : [];
    var statusEl = document.getElementById("distribution-status");
    var captionEl = document.getElementById("distribution-dynamic-caption");
    var canvas = document.getElementById("distribution-chart");
    if (!canvas || dist.length === 0) return;

    var ratedTotal = dist.reduce(function (sum, item) { return sum + (item.count || 0); }, 0);
    var goodOrders = dist.reduce(function (sum, item) {
      return item.score >= 4 ? sum + (item.count || 0) : sum;
    }, 0);
    var lowShare = dist.reduce(function (sum, item) {
      return item.score <= 2 ? sum + (item.share || 0) : sum;
    }, 0);
    var goodShare = ratedTotal > 0 ? (goodOrders / ratedTotal) * 100 : null;

    utils.setStatus(
      statusEl,
      "Показаны данные по " + utils.formatInt(ratedTotal) + " оценённым заказам. Красные столбцы — оценки 1–2 балла, тёмные — 4–5 баллов.",
      false
    );
    if (captionEl) {
      captionEl.textContent =
        "Из " + utils.formatInt(ratedTotal) + " оценённых заказов оценки 4 и 5 баллов получили " +
        utils.formatInt(goodOrders) + " " + utils.pluralOrders(goodOrders) + " (" + utils.formatPercent(goodShare, 2) +
        "), а 1–2 балла составили " + utils.formatPercent(lowShare, 2) + ".";
    }

    var palette = getPalette();
    var labels = dist.map(function (d) { return d.score + " балл" + (d.score === 1 ? "" : (d.score <= 4 ? "а" : "ов")); });
    var values = dist.map(function (d) { return d.count; });
    var colors = dist.map(function (d) {
      if (d.score <= 2) return palette.accent;
      if (d.score === 3) return palette.secondary;
      return palette.primary;
    });

    if (distChart) distChart.destroy();

    distChart = new window.Chart(canvas.getContext("2d"), {
      type: "bar",
      data: {
        labels: labels,
        datasets: [
          {
            label: "Число заказов",
            data: values,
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
              label: function (ctx) {
                var item = dist[ctx.dataIndex];
                return "Заказов: " + utils.formatInt(item.count) + " (" + utils.formatPercent(item.share, 2) + ")";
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
              callback: function (value) { return utils.formatInt(value); }
            },
            grid: { color: palette.border }
          }
        }
      }
    });
  }

  function renderLatenessChart() {
    if (!reviewsData || typeof window.Chart !== "function") return;
    var groups = Array.isArray(reviewsData.by_lateness) ? reviewsData.by_lateness : [];
    var metricSelect = document.getElementById("lateness-review-metric");
    var statusEl = document.getElementById("lateness-score-status");
    var captionEl = document.getElementById("lateness-score-dynamic-caption");
    var canvas = document.getElementById("lateness-score-chart");
    if (!canvas || groups.length === 0) return;

    var metric = metricSelect ? metricSelect.value : "avg_score";
    var first = groups[0];
    var last = groups[groups.length - 1];

    var totalInGroups = groups.reduce(function (s, g) { return s + (g.orders || 0); }, 0);
    utils.setStatus(
      statusEl,
      "Показаны 4 группы срока доставки (" + utils.formatInt(totalInGroups) + " " +
      utils.pluralOrders(totalInGroups) + "). Тёмный столбец — вовремя, красные — задержка от 4 дней.",
      false
    );

    if (captionEl && first && last) {
      if (metric === "avg_score") {
        var diffScore = first.avg_score - last.avg_score;
        captionEl.textContent =
          "При доставке вовремя средняя оценка равна " + utils.formatNumber(first.avg_score, 2) +
          " балла, а при задержке больше 7 дней падает на " + utils.formatNumber(diffScore, 2) +
          " балла до " + utils.formatNumber(last.avg_score, 2) + ".";
      } else {
        captionEl.textContent =
          "Доля оценок 1–2 балла растёт с " + utils.formatPercent(first.share_low, 1) +
          " при доставке вовремя до " + utils.formatPercent(last.share_low, 1) + " при задержке больше 7 дней.";
      }
    }

    var palette = getPalette();
    var labels = groups.map(function (g) { return g.group; });
    var values = groups.map(function (g) { return g[metric]; });
    var colors = groups.map(function (_g, idx) {
      return idx === 0 ? palette.primary : (idx >= 2 ? palette.accent : palette.secondary);
    });

    if (latenessChart) latenessChart.destroy();

    latenessChart = new window.Chart(canvas.getContext("2d"), {
      type: "bar",
      data: {
        labels: labels,
        datasets: [
          {
            label: metric === "avg_score" ? "Средняя оценка" : "Доля 1–2 балла, %",
            data: values,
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
              label: function (ctx) {
                var g = groups[ctx.dataIndex];
                if (metric === "avg_score") {
                  return "Средняя оценка: " + utils.formatNumber(g.avg_score, 2) + " из 5";
                }
                return "Доля оценок 1–2: " + utils.formatPercent(g.share_low, 1);
              },
              afterLabel: function (ctx) {
                var g = groups[ctx.dataIndex];
                return [
                  "Заказов в группе: " + utils.formatInt(g.orders),
                  metric === "avg_score"
                    ? "Оценок 1–2: " + utils.formatPercent(g.share_low, 1)
                    : "Средняя оценка: " + utils.formatNumber(g.avg_score, 2)
                ];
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
            max: metric === "avg_score" ? 5 : 100,
            ticks: {
              color: palette.text,
              font: { size: 12 },
              callback: function (value) {
                return metric === "avg_score"
                  ? utils.formatNumber(value, 1)
                  : utils.formatNumber(value, 0) + " %";
              }
            },
            grid: { color: palette.border }
          }
        }
      }
    });
  }

  function createCommentCard(c) {
    var article = document.createElement("article");
    article.className = c.is_late ? "card card--accent" : "card";

    var badge = document.createElement("span");
    badge.className = "card__badge";
    badge.textContent = (c.is_late ? "\u25B2 " : "") + "Оценка " + c.score + " из 5 · " + formatDelayLabel(c);

    var title = document.createElement("h3");
    title.className = "card__title";
    title.textContent = "Отзыв #" + c.ref;

    var langName = (!c.lang || c.lang === "pt") ? "португальский" : c.lang;
    var meta = document.createElement("p");
    meta.className = "card__meta";
    meta.textContent = "Штат клиента: " + (c.state || utils.MISSING_TEXT) + " · Язык: " + langName +
      (c.ru ? " · есть перевод" : "");

    var quote = document.createElement("blockquote");
    quote.className = "card__quote";
    quote.setAttribute("lang", c.lang || "pt");
    quote.textContent = c.text || utils.MISSING_TEXT;

    var btn = document.createElement("button");
    btn.className = "button button--secondary";
    btn.type = "button";
    btn.setAttribute("data-modal-open", "modal-review");
    btn.setAttribute("data-review-ref", c.ref);
    btn.textContent = "Полный текст отзыва";

    article.appendChild(badge);
    article.appendChild(title);
    article.appendChild(meta);
    article.appendChild(quote);
    article.appendChild(btn);
    return article;
  }

  function renderComments() {
    if (!reviewsData) return;
    var scoreSelect = document.getElementById("comment-score-filter");
    var lateSelect = document.getElementById("comment-late-filter");
    var ruCheckbox = document.getElementById("comment-ru-only");
    var statusEl = document.getElementById("comments-status");
    var grid = document.getElementById("comments-grid");
    if (!grid) return;

    var scoreVal = scoreSelect ? scoreSelect.value : "all";
    var lateVal = lateSelect ? lateSelect.value : "all";
    var ruOnly = ruCheckbox ? ruCheckbox.checked : false;
    var comments = Array.isArray(reviewsData.comments) ? reviewsData.comments : [];

    var filtered = comments.filter(function (c) {
      if (ruOnly && !c.ru) return false;
      if (scoreVal !== "all" && String(c.score) !== scoreVal) return false;
      if (lateVal === "late" && !c.is_late) return false;
      if (lateVal === "ontime" && c.is_late) return false;
      return true;
    });

    var translatedCount = filtered.filter(function (c) { return Boolean(c.ru); }).length;

    grid.textContent = "";
    if (filtered.length === 0) {
      var emptyMsg = document.createElement("p");
      emptyMsg.className = "section__lead";
      emptyMsg.textContent = "По выбранным фильтрам комментарии не найдены.";
      grid.appendChild(emptyMsg);
    } else {
      var frag = document.createDocumentFragment();
      for (var i = 0; i < filtered.length; i++) {
        frag.appendChild(createCommentCard(filtered[i]));
      }
      grid.appendChild(frag);
    }

    utils.setStatus(
      statusEl,
      "Показано " + filtered.length + " " + utils.pluralReviews(filtered.length) +
      " из " + comments.length + " (с переводом на русский: " + translatedCount + ").",
      false
    );
  }

  document.addEventListener("DOMContentLoaded", function () {
    var metricSelect = document.getElementById("lateness-review-metric");
    var scoreSelect = document.getElementById("comment-score-filter");
    var lateSelect = document.getElementById("comment-late-filter");
    var ruCheckbox = document.getElementById("comment-ru-only");
    var grid = document.getElementById("comments-grid");
    var distStatusEl = document.getElementById("distribution-status");

    var savedMetric = utils.storageGet(STORAGE_KEYS.latenessMetric, null);
    if (metricSelect && savedMetric && ["avg_score", "share_low"].indexOf(savedMetric) !== -1) {
      metricSelect.value = savedMetric;
    }
    var savedScore = utils.storageGet(STORAGE_KEYS.scoreFilter, null);
    if (scoreSelect && savedScore && ["all", "5", "4", "3", "2", "1"].indexOf(savedScore) !== -1) {
      scoreSelect.value = savedScore;
    }
    var savedLate = utils.storageGet(STORAGE_KEYS.lateFilter, null);
    if (lateSelect && savedLate && ["all", "late", "ontime"].indexOf(savedLate) !== -1) {
      lateSelect.value = savedLate;
    }
    var savedRuOnly = utils.storageGet(STORAGE_KEYS.ruOnly, null);
    if (ruCheckbox && (savedRuOnly === "0" || savedRuOnly === "1")) {
      ruCheckbox.checked = savedRuOnly === "1";
    }

    if (metricSelect) {
      metricSelect.addEventListener("change", function () {
        utils.storageSet(STORAGE_KEYS.latenessMetric, metricSelect.value);
        renderLatenessChart();
      });
    }
    if (scoreSelect) {
      scoreSelect.addEventListener("change", function () {
        utils.storageSet(STORAGE_KEYS.scoreFilter, scoreSelect.value);
        renderComments();
      });
    }
    if (lateSelect) {
      lateSelect.addEventListener("change", function () {
        utils.storageSet(STORAGE_KEYS.lateFilter, lateSelect.value);
        renderComments();
      });
    }
    if (ruCheckbox) {
      ruCheckbox.addEventListener("change", function () {
        utils.storageSet(STORAGE_KEYS.ruOnly, ruCheckbox.checked ? "1" : "0");
        renderComments();
      });
    }

    if (grid) {
      grid.addEventListener("click", function (event) {
        var btn = event.target.closest("[data-review-ref]");
        if (!btn || !reviewsData) return;
        var ref = btn.getAttribute("data-review-ref");
        var comments = reviewsData.comments || [];
        for (var i = 0; i < comments.length; i++) {
          if (comments[i].ref === ref) {
            fillReviewModal(comments[i]);
            break;
          }
        }
      });
    }

    utils.fetchJson("data/reviews.json", distStatusEl, "Загрузка данных по отзывам...")
      .then(function (data) {
        reviewsData = data;
        renderDistribution();
        renderLatenessChart();
        renderComments();
      })
      .catch(function () {
        var msg = "Не удалось загрузить данные. Обновите страницу или проверьте подключение к сети.";
        utils.setStatus(document.getElementById("lateness-score-status"), msg, true);
        utils.setStatus(document.getElementById("comments-status"), msg, true);
      });
  });
})();
