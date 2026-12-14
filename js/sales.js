(function () {
  "use strict";

  var utils = window.OlistUtils;
  if (!utils) return;

  var STORAGE_KEYS = {
    period: "olist.sales.period",
    metric: "olist.sales.metric",
    catLimit: "olist.sales.catLimit",
    catMetric: "olist.sales.catMetric"
  };

  var monthlyData = null;
  var categoriesData = null;
  var monthlyChart = null;
  var categoriesChart = null;

  function getPalette() {
    return {
      primary: utils.getCssVar("--color-primary", "#1D3557"),
      secondary: utils.getCssVar("--color-secondary", "#457B9D"),
      accent: utils.getCssVar("--color-accent", "#E63946"),
      text: utils.getCssVar("--color-text", "#1D3557"),
      border: utils.getCssVar("--color-border", "#C9D8DF")
    };
  }

  function filterMonths(months, period) {
    if (period === "2017" || period === "2018") {
      return months.filter(function (item) {
        return typeof item.month === "string" && item.month.indexOf(period + "-") === 0;
      });
    }
    return months.slice();
  }

  function sumField(items, field) {
    return items.reduce(function (acc, item) {
      return acc + (utils.isValidNumber(item[field]) ? item[field] : 0);
    }, 0);
  }

  function updateMonthlyCaption(captionEl, allMonths, filtered, period, metric) {
    if (!captionEl) return;
    if (filtered.length === 0) {
      captionEl.textContent = utils.MISSING_TEXT;
      return;
    }

    var totalOrders = sumField(filtered, "orders");
    var totalRevenue = sumField(filtered, "revenue");
    var avgCheck = totalOrders > 0 ? totalRevenue / totalOrders : null;

    var peak = filtered.reduce(function (best, cur) {
      return (cur[metric] || 0) > (best[metric] || 0) ? cur : best;
    }, filtered[0]);

    if (period === "2017") {
      if (metric === "revenue") {
        captionEl.textContent =
          "Выручка за 2017 год составила " + utils.formatCurrency(totalRevenue, 2) +
          " (" + utils.formatInt(totalOrders) + " " + utils.pluralOrders(totalOrders) +
          ", средний чек " + utils.formatCurrency(avgCheck, 2) +
          ", максимум в " + utils.formatMonthPrep(peak.month) + " — " + utils.formatCurrency(peak.revenue, 2) + ").";
      } else {
        captionEl.textContent =
          "Число заказов за 2017 год составило " + utils.formatInt(totalOrders) +
          " (выручка " + utils.formatCurrency(totalRevenue, 2) +
          ", максимум в " + utils.formatMonthPrep(peak.month) + " — " + utils.formatInt(peak.orders) + ").";
      }
      return;
    }

    if (period === "2018") {
      var year2017 = filterMonths(allMonths, "2017");
      var prevRevenue = sumField(year2017, "revenue");
      var prevOrders = sumField(year2017, "orders");

      if (metric === "revenue") {
        var diffPctRev = prevRevenue > 0 ? ((totalRevenue - prevRevenue) / prevRevenue) * 100 : null;
        captionEl.textContent =
          "Выручка в 2018 году (январь – август) составила " + utils.formatCurrency(totalRevenue, 2) +
          ", что на " + utils.formatPercent(diffPctRev, 1) +
          " больше итога 2017 года (" + utils.formatCurrency(prevRevenue, 2) + ").";
      } else {
        var diffPctOrd = prevOrders > 0 ? ((totalOrders - prevOrders) / prevOrders) * 100 : null;
        captionEl.textContent =
          "Число заказов в 2018 году (январь – август) составило " + utils.formatInt(totalOrders) +
          ", что на " + utils.formatPercent(diffPctOrd, 1) +
          " больше итога 2017 года (" + utils.formatInt(prevOrders) + ").";
      }
      return;
    }

    if (metric === "revenue") {
      captionEl.textContent =
        "Выручка за январь 2017 – август 2018 года составила " + utils.formatCurrency(totalRevenue, 2) +
        " (" + utils.formatInt(totalOrders) + " " + utils.pluralOrders(totalOrders) +
        ", средний чек " + utils.formatCurrency(avgCheck, 2) + ").";
    } else {
      captionEl.textContent =
        "Число заказов за январь 2017 – август 2018 года составило " + utils.formatInt(totalOrders) +
        " (выручка " + utils.formatCurrency(totalRevenue, 2) +
        ", средний чек " + utils.formatCurrency(avgCheck, 2) + ").";
    }
  }

  function renderMonthly() {
    if (!monthlyData || typeof window.Chart !== "function") return;

    var periodSelect = document.getElementById("period-filter");
    var metricSelect = document.getElementById("metric-filter");
    var statusEl = document.getElementById("monthly-status");
    var captionEl = document.getElementById("monthly-dynamic-caption");
    var canvas = document.getElementById("monthly-chart");
    if (!canvas) return;

    var period = periodSelect ? periodSelect.value : "all";
    var metric = metricSelect ? metricSelect.value : "revenue";
    var allMonths = Array.isArray(monthlyData.months) ? monthlyData.months : [];
    var filtered = filterMonths(allMonths, period);

    var periodNames = {
      all: "январь 2017 – август 2018",
      "2017": "2017 год",
      "2018": "январь – август 2018 года"
    };
    utils.setStatus(
      statusEl,
      "Показаны данные: " + (periodNames[period] || period) + " (" + filtered.length + " " +
      utils.pluralMonths(filtered.length) + "). Красный столбец — максимум периода.",
      false
    );
    updateMonthlyCaption(captionEl, allMonths, filtered, period, metric);

    var palette = getPalette();
    var maxVal = -Infinity;
    for (var i = 0; i < filtered.length; i++) {
      var val = filtered[i][metric];
      if (utils.isValidNumber(val) && val > maxVal) maxVal = val;
    }

    var labels = filtered.map(function (m) {
      return utils.formatMonthShort(m.month);
    });
    var values = filtered.map(function (m) {
      return m[metric];
    });
    var barColors = filtered.map(function (m) {
      return m[metric] === maxVal ? palette.accent : palette.secondary;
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
            label: metric === "revenue" ? "Выручка, R$" : "Заказы, шт.",
            data: values,
            backgroundColor: barColors,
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
                var idx = items[0].dataIndex;
                return utils.formatMonthLong(filtered[idx].month);
              },
              label: function (ctx) {
                var m = filtered[ctx.dataIndex];
                if (metric === "revenue") {
                  return "Выручка: " + utils.formatCurrency(m.revenue, 2);
                }
                return "Заказы: " + utils.formatInt(m.orders);
              },
              afterLabel: function (ctx) {
                var m = filtered[ctx.dataIndex];
                return [
                  metric === "revenue"
                    ? "Заказы: " + utils.formatInt(m.orders)
                    : "Выручка: " + utils.formatCurrency(m.revenue, 2),
                  "Средний чек: " + utils.formatCurrency(m.avg_check, 2),
                  "Доля просрочек: " + utils.formatPercent(m.late_share, 2)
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
                if (metric === "revenue") {
                  return value >= 1000
                    ? utils.formatNumber(value / 1000, 0) + " тыс. R$"
                    : utils.formatInt(value) + " R$";
                }
                return utils.formatInt(value);
              }
            },
            grid: { color: palette.border }
          }
        }
      }
    });
  }

  function renderCategories() {
    if (!categoriesData || typeof window.Chart !== "function") return;

    var limitSelect = document.getElementById("category-limit");
    var metricSelect = document.getElementById("category-metric");
    var statusEl = document.getElementById("categories-status");
    var captionEl = document.getElementById("categories-dynamic-caption");
    var canvas = document.getElementById("categories-chart");
    if (!canvas) return;

    var limit = parseInt(limitSelect ? limitSelect.value : "10", 10) || 10;
    var metric = metricSelect ? metricSelect.value : "revenue";
    var allCats = Array.isArray(categoriesData.categories) ? categoriesData.categories.slice() : [];

    allCats.sort(function (a, b) {
      return (b[metric] || 0) - (a[metric] || 0);
    });
    var topCats = allCats.slice(0, limit);

    var wrap = canvas.parentElement;
    if (wrap) {
      wrap.style.height = (limit > 10 ? 500 : 360) + "px";
    }

    var totalShare = sumField(topCats, "share");
    var topRevenue = sumField(topCats, "revenue");
    var topOrders = sumField(topCats, "orders");

    utils.setStatus(
      statusEl,
      "Показаны топ-" + topCats.length + " из " + allCats.length + " категорий. Тёмный столбец — лидер рейтинга.",
      false
    );

    if (captionEl) {
      if (metric === "revenue") {
        captionEl.textContent =
          "Первые " + topCats.length + " категорий по выручке принесли " +
          utils.formatCurrency(topRevenue, 2) + " (" + utils.formatPercent(totalShare, 2) + " общей выручки).";
      } else {
        captionEl.textContent =
          "Первые " + topCats.length + " категорий по числу заказов собрали " +
          utils.formatInt(topOrders) + " позиций заказов (" + utils.formatCurrency(topRevenue, 2) + ").";
      }
    }

    var palette = getPalette();
    var labels = topCats.map(function (c) {
      return utils.formatCategoryName(c);
    });
    var values = topCats.map(function (c) {
      return c[metric];
    });
    var colors = topCats.map(function (c, idx) {
      return idx === 0 ? palette.primary : palette.secondary;
    });

    if (categoriesChart) {
      categoriesChart.destroy();
    }

    categoriesChart = new window.Chart(canvas.getContext("2d"), {
      type: "bar",
      data: {
        labels: labels,
        datasets: [
          {
            label: metric === "revenue" ? "Выручка, R$" : "Заказы, шт.",
            data: values,
            backgroundColor: colors,
            borderRadius: 4
          }
        ]
      },
      options: {
        indexAxis: "y",
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: function (ctx) {
                var c = topCats[ctx.dataIndex];
                if (metric === "revenue") {
                  return "Выручка: " + utils.formatCurrency(c.revenue, 2) + " (" + utils.formatPercent(c.share, 2) + ")";
                }
                return "Заказы: " + utils.formatInt(c.orders);
              },
              afterLabel: function (ctx) {
                var c = topCats[ctx.dataIndex];
                return metric === "revenue"
                  ? "Заказов: " + utils.formatInt(c.orders)
                  : "Выручка: " + utils.formatCurrency(c.revenue, 2) + " (" + utils.formatPercent(c.share, 2) + ")";
              }
            }
          }
        },
        scales: {
          x: {
            beginAtZero: true,
            ticks: {
              color: palette.text,
              font: { size: 12 },
              callback: function (value) {
                if (metric === "revenue") {
                  return value >= 1000
                    ? utils.formatNumber(value / 1000, 0) + " тыс. R$"
                    : utils.formatInt(value) + " R$";
                }
                return utils.formatInt(value);
              }
            },
            grid: { color: palette.border }
          },
          y: {
            ticks: { color: palette.text, font: { size: 12 } },
            grid: { display: false }
          }
        }
      }
    });
  }

  function restoreSelect(selectEl, storageKey, allowed) {
    if (!selectEl) return;
    var saved = utils.storageGet(storageKey, null);
    if (saved && allowed.indexOf(saved) !== -1) {
      selectEl.value = saved;
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    var periodSelect = document.getElementById("period-filter");
    var metricSelect = document.getElementById("metric-filter");
    var catLimitSelect = document.getElementById("category-limit");
    var catMetricSelect = document.getElementById("category-metric");

    restoreSelect(periodSelect, STORAGE_KEYS.period, ["all", "2017", "2018"]);
    restoreSelect(metricSelect, STORAGE_KEYS.metric, ["revenue", "orders"]);
    restoreSelect(catLimitSelect, STORAGE_KEYS.catLimit, ["10", "15"]);
    restoreSelect(catMetricSelect, STORAGE_KEYS.catMetric, ["revenue", "orders"]);

    if (periodSelect) {
      periodSelect.addEventListener("change", function () {
        utils.storageSet(STORAGE_KEYS.period, periodSelect.value);
        renderMonthly();
      });
    }
    if (metricSelect) {
      metricSelect.addEventListener("change", function () {
        utils.storageSet(STORAGE_KEYS.metric, metricSelect.value);
        renderMonthly();
      });
    }
    if (catLimitSelect) {
      catLimitSelect.addEventListener("change", function () {
        utils.storageSet(STORAGE_KEYS.catLimit, catLimitSelect.value);
        renderCategories();
      });
    }
    if (catMetricSelect) {
      catMetricSelect.addEventListener("change", function () {
        utils.storageSet(STORAGE_KEYS.catMetric, catMetricSelect.value);
        renderCategories();
      });
    }

    var monthlyStatus = document.getElementById("monthly-status");
    var categoriesStatus = document.getElementById("categories-status");

    utils.fetchJson("data/monthly.json", monthlyStatus, "Загрузка помесячных данных...")
      .then(function (data) {
        monthlyData = data;
        renderMonthly();
      })
      .catch(function () {});

    utils.fetchJson("data/categories.json", categoriesStatus, "Загрузка рейтинга категорий...")
      .then(function (data) {
        categoriesData = data;
        renderCategories();
      })
      .catch(function () {});
  });
})();
