(function () {
  "use strict";

  var MISSING_TEXT = "нет данных";

  var SHORT_MONTHS = [
    "янв", "фев", "мар", "апр", "май", "июн",
    "июл", "авг", "сен", "окт", "ноя", "дек"
  ];

  var LONG_MONTHS = [
    "январь", "февраль", "март", "апрель", "май", "июнь",
    "июль", "август", "сентябрь", "октябрь", "ноябрь", "декабрь"
  ];

  function isValidNumber(value) {
    return typeof value === "number" && Number.isFinite(value);
  }

  function formatInt(value) {
    if (!isValidNumber(value)) return MISSING_TEXT;
    return Math.round(value).toLocaleString("ru-RU");
  }

  function formatNumber(value, decimals) {
    if (!isValidNumber(value)) return MISSING_TEXT;
    var digits = typeof decimals === "number" ? decimals : 2;
    return value.toLocaleString("ru-RU", {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits
    });
  }

  function formatCurrency(value, decimals) {
    if (!isValidNumber(value)) return MISSING_TEXT;
    return formatNumber(value, decimals) + " R$";
  }

  function formatPercent(value, decimals) {
    if (!isValidNumber(value)) return MISSING_TEXT;
    return formatNumber(value, decimals) + " %";
  }

  function formatMonthShort(ym) {
    if (typeof ym !== "string" || ym.indexOf("-") === -1) return MISSING_TEXT;
    var parts = ym.split("-");
    var monthIndex = parseInt(parts[1], 10) - 1;
    var yearShort = parts[0].slice(-2);
    if (monthIndex < 0 || monthIndex > 11) return ym;
    return SHORT_MONTHS[monthIndex] + " " + yearShort;
  }

  function formatMonthLong(ym) {
    if (typeof ym !== "string" || ym.indexOf("-") === -1) return MISSING_TEXT;
    var parts = ym.split("-");
    var monthIndex = parseInt(parts[1], 10) - 1;
    if (monthIndex < 0 || monthIndex > 11) return ym;
    return LONG_MONTHS[monthIndex] + " " + parts[0];
  }

  function formatCategoryName(category) {
    if (!category) return MISSING_TEXT;
    return category.category_ru || category.category_en || category.category_pt || MISSING_TEXT;
  }

  function pluralOrders(count) {
    if (!isValidNumber(count)) return "заказов";
    var abs = Math.abs(Math.round(count)) % 100;
    var last = abs % 10;
    if (abs >= 11 && abs <= 19) return "заказов";
    if (last === 1) return "заказ";
    if (last >= 2 && last <= 4) return "заказа";
    return "заказов";
  }

  function setStatus(el, text, isError) {
    if (!el) return;
    el.textContent = text;
    if (isError) {
      el.dataset.state = "error";
    } else {
      delete el.dataset.state;
    }
  }

  function fetchJson(url, statusEl, loadingText) {
    if (statusEl) {
      statusEl.hidden = false;
      setStatus(statusEl, loadingText || "Загрузка данных...", false);
    }

    return fetch(url)
      .then(function (response) {
        if (!response.ok) {
          throw new Error("HTTP " + response.status);
        }
        return response.json();
      })
      .catch(function (error) {
        if (statusEl) {
          statusEl.hidden = false;
          setStatus(
            statusEl,
            "Не удалось загрузить данные. Откройте сайт через локальный сервер или GitHub Pages.",
            true
          );
        }
        throw error;
      });
  }

  function storageGet(key, fallback) {
    try {
      var val = window.localStorage.getItem(key);
      return val !== null ? val : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function storageSet(key, value) {
    try {
      window.localStorage.setItem(key, String(value));
    } catch (e) {
      // ignore storage errors in restricted environments
    }
  }

  function getCssVar(name, fallback) {
    var val = getComputedStyle(document.documentElement).getPropertyValue(name);
    return val ? val.trim() : (fallback || "");
  }

  window.OlistUtils = {
    MISSING_TEXT: MISSING_TEXT,
    isValidNumber: isValidNumber,
    formatInt: formatInt,
    formatNumber: formatNumber,
    formatCurrency: formatCurrency,
    formatPercent: formatPercent,
    formatMonthShort: formatMonthShort,
    formatMonthLong: formatMonthLong,
    formatCategoryName: formatCategoryName,
    pluralOrders: pluralOrders,
    setStatus: setStatus,
    fetchJson: fetchJson,
    storageGet: storageGet,
    storageSet: storageSet,
    getCssVar: getCssVar
  };
})();
