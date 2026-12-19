(function () {
  "use strict";

  var utils = window.OlistUtils;
  if (!utils) return;

  var STORAGE_KEYS = {
    period: "olist.sales.period",
    metric: "olist.sales.metric",
    catLimit: "olist.sales.catLimit",
    catMetric: "olist.sales.catMetric",
    forecastGrowth: "olist.sales.forecastGrowth"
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
        var cmpRev = diffPctRev === null ? "" : (diffPctRev >= 0 ? " больше" : " меньше");
        captionEl.textContent =
          "Выручка в 2018 году (январь – август) составила " + utils.formatCurrency(totalRevenue, 2) +
          (diffPctRev === null
            ? " (итог 2017 года: " + utils.formatCurrency(prevRevenue, 2) + ")."
            : ", что на " + utils.formatPercent(Math.abs(diffPctRev), 1) +
              cmpRev + " итога 2017 года (" + utils.formatCurrency(prevRevenue, 2) + ").");
      } else {
        var diffPctOrd = prevOrders > 0 ? ((totalOrders - prevOrders) / prevOrders) * 100 : null;
        var cmpOrd = diffPctOrd === null ? "" : (diffPctOrd >= 0 ? " больше" : " меньше");
        captionEl.textContent =
          "Число заказов в 2018 году (январь – август) составило " + utils.formatInt(totalOrders) +
          (diffPctOrd === null
            ? " (итог 2017 года: " + utils.formatInt(prevOrders) + ")."
            : ", что на " + utils.formatPercent(Math.abs(diffPctOrd), 1) +
              cmpOrd + " итога 2017 года (" + utils.formatInt(prevOrders) + ").");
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

    var allRevenue = sumField(allCats, "revenue");
    var topRevenue = sumField(topCats, "revenue");
    var totalShare = allRevenue > 0 ? (topRevenue / allRevenue) * 100 : sumField(topCats, "share");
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
          utils.formatInt(topOrders) + " заказов по категориям (" + utils.formatCurrency(topRevenue, 2) + ").";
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

  function setForecastField(key, text) {
    var els = document.querySelectorAll('[data-forecast="' + key + '"]');
    for (var i = 0; i < els.length; i++) {
      els[i].textContent = text;
    }
  }

  function renderForecast() {
    var forecastPeriodSelect = document.getElementById("forecast-period");
    var growthInput = document.getElementById("forecast-growth");
    var statusEl = document.getElementById("forecast-status");
    if (!forecastPeriodSelect || !growthInput) return;

    var allMonths = monthlyData && Array.isArray(monthlyData.months) ? monthlyData.months : [];
    var filtered = filterMonths(allMonths, forecastPeriodSelect.value);
    if (filtered.length === 0) {
      setForecastField("current", utils.MISSING_TEXT);
      setForecastField("projected", utils.MISSING_TEXT);
      setForecastField("delta", utils.MISSING_TEXT);
      setForecastField("avg-check", utils.MISSING_TEXT);
      return;
    }

    var currentRevenue = sumField(filtered, "revenue");
    var totalOrders = sumField(filtered, "orders");
    var avgCheck = totalOrders > 0 ? currentRevenue / totalOrders : null;

    setForecastField("current", utils.formatCurrency(currentRevenue, 2));
    setForecastField("avg-check", utils.formatCurrency(avgCheck, 2));

    var rawGrowth = String(growthInput.value || "").trim().replace(",", ".");
    var growth = rawGrowth === "" ? NaN : Number(rawGrowth);
    if (!utils.isValidNumber(growth) || growth < -90 || growth > 500) {
      if (statusEl) {
        statusEl.hidden = false;
        utils.setStatus(statusEl, "Введите процент роста от -90 до 500.", true);
      }
      setForecastField("projected", utils.MISSING_TEXT);
      setForecastField("delta", utils.MISSING_TEXT);
      return;
    }

    if (statusEl) {
      statusEl.hidden = true;
      utils.setStatus(statusEl, "", false);
    }

    var projected = currentRevenue * (1 + growth / 100);
    var delta = projected - currentRevenue;
    var sign = delta > 0 ? "+" : "";

    setForecastField("projected", utils.formatCurrency(projected, 2));
    setForecastField("delta", sign + utils.formatCurrency(delta, 2));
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
    var forecastPeriodSelect = document.getElementById("forecast-period");
    var forecastGrowthInput = document.getElementById("forecast-growth");

    restoreSelect(periodSelect, STORAGE_KEYS.period, ["all", "2017", "2018"]);
    restoreSelect(metricSelect, STORAGE_KEYS.metric, ["revenue", "orders"]);
    restoreSelect(catLimitSelect, STORAGE_KEYS.catLimit, ["10", "15"]);
    restoreSelect(catMetricSelect, STORAGE_KEYS.catMetric, ["revenue", "orders"]);

    if (forecastPeriodSelect && periodSelect) {
      forecastPeriodSelect.value = periodSelect.value;
    }
    if (forecastGrowthInput) {
      var savedGrowth = utils.storageGet(STORAGE_KEYS.forecastGrowth, null);
      if (savedGrowth !== null && savedGrowth !== "") {
        var parsedGrowth = Number(String(savedGrowth).replace(",", "."));
        if (utils.isValidNumber(parsedGrowth) && parsedGrowth >= -90 && parsedGrowth <= 500) {
          forecastGrowthInput.value = String(parsedGrowth);
        }
      }
    }

    if (periodSelect) {
      periodSelect.addEventListener("change", function () {
        utils.storageSet(STORAGE_KEYS.period, periodSelect.value);
        if (forecastPeriodSelect) forecastPeriodSelect.value = periodSelect.value;
        renderMonthly();
        renderForecast();
      });
    }
    if (forecastPeriodSelect) {
      forecastPeriodSelect.addEventListener("change", function () {
        renderForecast();
      });
    }
    if (forecastGrowthInput) {
      forecastGrowthInput.addEventListener("input", function () {
        var raw = String(forecastGrowthInput.value || "").trim().replace(",", ".");
        var val = raw === "" ? NaN : Number(raw);
        if (utils.isValidNumber(val) && val >= -90 && val <= 500) {
          utils.storageSet(STORAGE_KEYS.forecastGrowth, val);
        }
        renderForecast();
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
        renderForecast();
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
