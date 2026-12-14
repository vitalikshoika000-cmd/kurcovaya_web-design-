(function () {
  "use strict";

  var utils = window.OlistUtils;
  if (!utils) return;

  var STORAGE_KEYS = {
    metric: "olist.logistics.metric",
    filter: "olist.logistics.filter",
    state: "olist.logistics.state"
  };

  var COUNTRY_AVG_LATE = 6.79;
  var statesData = null;
  var selectedCode = "AL";
  var statesChart = null;

  function getPalette() {
    return {
      primary: utils.getCssVar("--color-primary", "#1D3557"),
      secondary: utils.getCssVar("--color-secondary", "#457B9D"),
      accent: utils.getCssVar("--color-accent", "#E63946"),
      text: utils.getCssVar("--color-text", "#1D3557"),
      border: utils.getCssVar("--color-border", "#C9D8DF")
    };
  }

  function findState(code) {
    if (!statesData || !Array.isArray(statesData.states)) return null;
    for (var i = 0; i < statesData.states.length; i++) {
      if (statesData.states[i].state === code) return statesData.states[i];
    }
    return statesData.states[0] || null;
  }

  function populateStateSelect(selectEl, states) {
    if (!selectEl || !Array.isArray(states)) return;
    var sorted = states.slice().sort(function (a, b) {
      return (b.late_share || 0) - (a.late_share || 0);
    });
    selectEl.textContent = "";
    for (var i = 0; i < sorted.length; i++) {
      var st = sorted[i];
      var opt = document.createElement("option");
      opt.value = st.state;
      opt.textContent =
        (st.name || st.state) + " (" + st.state + ")" +
        (st.few_orders ? " (мало заказов)" : "");
      selectEl.appendChild(opt);
    }
  }

  function updateStatePanel(st) {
    if (!st) return;

    var nameEls = document.querySelectorAll('[data-state="name"]');
    for (var i = 0; i < nameEls.length; i++) {
      nameEls[i].textContent = (st.name || utils.MISSING_TEXT) + " (" + st.state + ")";
    }

    var setField = function (attr, val) {
      var els = document.querySelectorAll('[data-state="' + attr + '"]');
      for (var j = 0; j < els.length; j++) {
        els[j].textContent = val;
      }
    };

    setField("orders", utils.formatInt(st.orders));
    setField("revenue", utils.formatCurrency(st.revenue, 2));
    setField(
      "days",
      utils.isValidNumber(st.avg_delivery_days)
        ? utils.formatNumber(st.avg_delivery_days, 1) + " дня"
        : utils.MISSING_TEXT
    );
    setField("late", utils.formatPercent(st.late_share, 2));
    setField(
      "score",
      utils.isValidNumber(st.avg_score)
        ? utils.formatNumber(st.avg_score, 2) + " из 5"
        : utils.MISSING_TEXT
    );

    var badgeEl = document.querySelector('[data-state="badge"]');
    var lateCard = badgeEl ? badgeEl.closest(".card") : null;
    if (badgeEl && utils.isValidNumber(st.late_share)) {
      if (st.late_share > COUNTRY_AVG_LATE) {
        badgeEl.textContent = "\u25B2 Выше среднего по стране (6,79 %)";
        if (lateCard) lateCard.classList.add("card--accent");
      } else {
        badgeEl.textContent = "\u25BC Ниже или на уровне среднего (6,79 %)";
        if (lateCard) lateCard.classList.remove("card--accent");
      }
    }

    var panelStatus = document.getElementById("state-panel-status");
    if (panelStatus) {
      if (st.few_orders) {
        panelStatus.textContent =
          "Малая выборка: всего " + utils.formatInt(st.orders) + " " + utils.pluralOrders(st.orders) +
          " (меньше 100), поэтому показатели ненадёжны и не включаются в основной рейтинг.";
      } else {
        panelStatus.textContent =
          "Выбран штат " + st.name + " (" + st.state + "): доля просрочек " +
          utils.formatPercent(st.late_share, 2) + ", средний срок " +
          utils.formatNumber(st.avg_delivery_days, 1) + " дня.";
      }
    }
  }

  function renderStatesChart() {
    if (!statesData || typeof window.Chart !== "function") return;

    var metricSelect = document.getElementById("states-metric");
    var filterSelect = document.getElementById("states-filter");
    var stateSelect = document.getElementById("state-select");
    var statusEl = document.getElementById("states-status");
    var captionEl = document.getElementById("states-dynamic-caption");
    var canvas = document.getElementById("states-chart");
    if (!canvas) return;

    var metric = metricSelect ? metricSelect.value : "late_share";
    var filterMode = filterSelect ? filterSelect.value : "ranked";

    var items = (statesData.states || []).filter(function (st) {
      return filterMode === "all" ? true : !st.few_orders;
    });
    items.sort(function (a, b) {
      return (b[metric] || 0) - (a[metric] || 0);
    });

    if (items.length === 0) return;

    var wrap = canvas.parentElement;
    if (wrap) {
      wrap.style.minWidth = Math.max(560, items.length * 32) + "px";
    }

    var top = items[0];
    if (captionEl) {
      if (metric === "late_share") {
        captionEl.textContent =
          "Наибольшая доля просрочек в выбранной группе у штата " + top.name + " (" + top.state + "): " +
          utils.formatPercent(top.late_share, 2) + " при сроке доставки " +
          utils.formatNumber(top.avg_delivery_days, 1) + " дня.";
      } else if (metric === "avg_delivery_days") {
        captionEl.textContent =
          "Наибольший срок доставки в выбранной группе у штата " + top.name + " (" + top.state + "): " +
          utils.formatNumber(top.avg_delivery_days, 1) + " дня (просрочки " +
          utils.formatPercent(top.late_share, 2) + ").";
      } else {
        captionEl.textContent =
          "Больше всего доставленных заказов в штате " + top.name + " (" + top.state + "): " +
          utils.formatInt(top.orders) + " (срок " + utils.formatNumber(top.avg_delivery_days, 1) + " дня).";
      }
    }

    var hintParts = ["тёмный столбец — выбранный штат"];
    if (metric === "late_share") {
      hintParts.push("красный — просрочки выше 10 %");
    }
    if (filterMode === "all") {
      hintParts.push("* — меньше 100 заказов");
    }

    utils.setStatus(
      statusEl,
      "Показано " + items.length + " " + utils.pluralStates(items.length) +
      " (" + hintParts.join(", ") + "). Клик по столбцу открывает детали ниже.",
      false
    );

    var palette = getPalette();
    var labels = items.map(function (st) {
      return st.few_orders ? st.state + "*" : st.state;
    });
    var values = items.map(function (st) {
      return st[metric];
    });
    var colors = items.map(function (st) {
      if (st.state === selectedCode) return palette.primary;
      if (metric === "late_share" && st.late_share > 10) return palette.accent;
      return palette.secondary;
    });

    if (statesChart) {
      statesChart.destroy();
    }

    statesChart = new window.Chart(canvas.getContext("2d"), {
      type: "bar",
      data: {
        labels: labels,
        datasets: [
          {
            label: metric === "late_share" ? "Доля просрочек, %" :
              (metric === "avg_delivery_days" ? "Средний срок, дн." : "Заказы, шт."),
            data: values,
            backgroundColor: colors,
            borderRadius: 4
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        onClick: function (_event, elements) {
          if (!elements || elements.length === 0) return;
          var clicked = items[elements[0].index];
          if (!clicked) return;
          selectedCode = clicked.state;
          utils.storageSet(STORAGE_KEYS.state, selectedCode);
          if (stateSelect) stateSelect.value = selectedCode;
          updateStatePanel(clicked);
          renderStatesChart();
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              title: function (ctxItems) {
                var st = items[ctxItems[0].dataIndex];
                return st.name + " (" + st.state + ")" + (st.few_orders ? " — мало заказов" : "");
              },
              label: function (ctx) {
                var st = items[ctx.dataIndex];
                if (metric === "late_share") {
                  return "Доля просрочек: " + utils.formatPercent(st.late_share, 2);
                }
                if (metric === "avg_delivery_days") {
                  return "Средний срок: " + utils.formatNumber(st.avg_delivery_days, 1) + " дня";
                }
                return "Заказы: " + utils.formatInt(st.orders);
              },
              afterLabel: function (ctx) {
                var st = items[ctx.dataIndex];
                return [
                  "Заказы: " + utils.formatInt(st.orders),
                  "Средний срок: " + utils.formatNumber(st.avg_delivery_days, 1) + " дня",
                  "Доля просрочек: " + utils.formatPercent(st.late_share, 2),
                  "Оценка: " + utils.formatNumber(st.avg_score, 2)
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
            ticks: {
              color: palette.text,
              font: { size: 12 },
              callback: function (value) {
                if (metric === "late_share") return utils.formatNumber(value, 0) + " %";
                if (metric === "avg_delivery_days") return utils.formatNumber(value, 0) + " дн.";
                return utils.formatInt(value);
              }
            },
            grid: { color: palette.border }
          }
        }
      }
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    var metricSelect = document.getElementById("states-metric");
    var filterSelect = document.getElementById("states-filter");
    var stateSelect = document.getElementById("state-select");
    var statusEl = document.getElementById("states-status");

    var savedMetric = utils.storageGet(STORAGE_KEYS.metric, null);
    if (metricSelect && savedMetric && ["late_share", "avg_delivery_days", "orders"].indexOf(savedMetric) !== -1) {
      metricSelect.value = savedMetric;
    }
    var savedFilter = utils.storageGet(STORAGE_KEYS.filter, null);
    if (filterSelect && savedFilter && ["ranked", "all"].indexOf(savedFilter) !== -1) {
      filterSelect.value = savedFilter;
    }

    if (metricSelect) {
      metricSelect.addEventListener("change", function () {
        utils.storageSet(STORAGE_KEYS.metric, metricSelect.value);
        renderStatesChart();
      });
    }
    if (filterSelect) {
      filterSelect.addEventListener("change", function () {
        utils.storageSet(STORAGE_KEYS.filter, filterSelect.value);
        renderStatesChart();
      });
    }
    if (stateSelect) {
      stateSelect.addEventListener("change", function () {
        selectedCode = stateSelect.value;
        utils.storageSet(STORAGE_KEYS.state, selectedCode);
        updateStatePanel(findState(selectedCode));
        renderStatesChart();
      });
    }

    utils.fetchJson("data/delivery-states.json", statusEl, "Загрузка данных по штатам...")
      .then(function (data) {
        statesData = data;
        populateStateSelect(stateSelect, data.states);
        var savedState = utils.storageGet(STORAGE_KEYS.state, "AL");
        var initialState = findState(savedState) || findState("AL");
        if (initialState) {
          selectedCode = initialState.state;
          if (stateSelect) stateSelect.value = selectedCode;
          updateStatePanel(initialState);
        }
        renderStatesChart();
      })
      .catch(function () {});
  });
})();
