(function () {
  "use strict";

  var utils = window.OlistUtils;
  if (!utils) return;

  function setText(selector, value) {
    var els = document.querySelectorAll(selector);
    for (var i = 0; i < els.length; i++) {
      els[i].textContent = value;
    }
  }

  function applyMonthly(data) {
    var summary = data && data.summary ? data.summary : null;
    if (!summary) return;

    setText('[data-kpi="orders"]', utils.formatInt(summary.orders));
    setText('[data-kpi="revenue"]', utils.formatCurrency(summary.revenue, 0));
    setText('[data-kpi="avg-check"]', utils.formatCurrency(summary.avg_check, 2));
    setText('[data-kpi="late-share"]', utils.formatPercent(summary.late_share, 2));
    setText(
      '[data-kpi="avg-score"]',
      utils.isValidNumber(summary.avg_score)
        ? utils.formatNumber(summary.avg_score, 2) + " из 5"
        : utils.MISSING_TEXT
    );

    if (utils.isValidNumber(summary.orders) && utils.isValidNumber(summary.late_share)) {
      var lateCount = Math.round(summary.orders * summary.late_share / 100);
      setText(
        '[data-kpi="late-count"]',
        "\u25B2 Опоздание: " + utils.formatInt(lateCount) + " " + utils.pluralOrders(lateCount)
      );
    } else {
      setText('[data-kpi="late-count"]', "\u25B2 Опоздание: " + utils.MISSING_TEXT);
    }

    var months = Array.isArray(data.months) ? data.months : [];
    if (months.length > 0) {
      var peak = months.reduce(function (best, cur) {
        return (cur.revenue || 0) > (best.revenue || 0) ? cur : best;
      }, months[0]);
      setText(
        '[data-finding="peak-revenue"]',
        utils.isValidNumber(peak.revenue)
          ? utils.formatNumber(peak.revenue / 1000, 1) + " тыс. R$"
          : utils.MISSING_TEXT
      );
    }
  }

  function applyStates(data) {
    var states = data && Array.isArray(data.states) ? data.states : [];
    var al = null;
    for (var i = 0; i < states.length; i++) {
      if (states[i].state === "AL") {
        al = states[i];
        break;
      }
    }
    if (!al) return;
    setText(
      '[data-finding="al-days"]',
      utils.isValidNumber(al.avg_delivery_days)
        ? utils.formatNumber(al.avg_delivery_days, 1) + " дня"
        : utils.MISSING_TEXT
    );
  }

  function applyReviews(data) {
    var groups = data && Array.isArray(data.by_lateness) ? data.by_lateness : [];
    var onTime = null;
    var overSeven = null;
    var lateTotal = 0;
    var hasLateGroups = false;
    for (var i = 0; i < groups.length; i++) {
      if (groups[i].group === "вовремя") {
        onTime = groups[i];
      } else if (utils.isValidNumber(groups[i].orders)) {
        lateTotal += groups[i].orders;
        hasLateGroups = true;
      }
      if (groups[i].group === "больше 7 дней") overSeven = groups[i];
    }
    if (hasLateGroups) {
      setText(
        '[data-kpi="late-count"]',
        "\u25B2 Опоздание: " + utils.formatInt(lateTotal) + " " + utils.pluralOrders(lateTotal)
      );
    }
    if (onTime && overSeven) {
      var startScore = utils.formatNumber(onTime.avg_score, 2);
      var endScore = utils.formatNumber(overSeven.avg_score, 2);
      setText('[data-finding="score-drop"]', startScore + " \u2192 " + endScore);
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    var statusEl = document.getElementById("kpi-status");

    Promise.allSettled([
      utils.fetchJson("data/monthly.json", statusEl, "Обновление показателей..."),
      utils.fetchJson("data/delivery-states.json"),
      utils.fetchJson("data/reviews.json")
    ]).then(function (results) {
      if (results[0].status === "fulfilled") {
        applyMonthly(results[0].value);
        if (statusEl) {
          statusEl.hidden = true;
          utils.setStatus(statusEl, "", false);
        }
      }
      if (results[1].status === "fulfilled") {
        applyStates(results[1].value);
      }
      if (results[2].status === "fulfilled") {
        applyReviews(results[2].value);
      }
    });
  });
})();
