(function () {
  "use strict";

  var activeModal = null;
  var lastTrigger = null;
  var FOCUSABLE_SELECTOR = [
    "a[href]",
    "button:not([disabled])",
    "input:not([disabled])",
    "select:not([disabled])",
    "textarea:not([disabled])",
    "[tabindex]:not([tabindex='-1'])"
  ].join(", ");

  function getFocusable(container) {
    if (!container) return [];
    return Array.prototype.slice.call(container.querySelectorAll(FOCUSABLE_SELECTOR));
  }

  function open(modalId, triggerEl) {
    var modal = document.getElementById(modalId);
    if (!modal) return;

    if (activeModal && activeModal !== modal) {
      close();
    }

    lastTrigger = triggerEl || document.activeElement;
    activeModal = modal;
    modal.hidden = false;
    modal.classList.add("modal--open");
    document.body.style.overflow = "hidden";

    var closeBtn = modal.querySelector(".modal__close");
    var dialog = modal.querySelector(".modal__dialog");
    if (closeBtn) {
      closeBtn.focus();
    } else if (dialog) {
      dialog.setAttribute("tabindex", "-1");
      dialog.focus();
    }
  }

  function close() {
    if (!activeModal) return;
    activeModal.classList.remove("modal--open");
    activeModal.hidden = true;
    document.body.style.overflow = "";

    var toFocus = lastTrigger;
    activeModal = null;
    lastTrigger = null;

    if (toFocus && typeof toFocus.focus === "function" && document.contains(toFocus)) {
      toFocus.focus();
    }
  }

  function handleKeydown(event) {
    if (!activeModal) return;

    if (event.key === "Escape") {
      event.preventDefault();
      close();
      return;
    }

    if (event.key === "Tab") {
      var dialog = activeModal.querySelector(".modal__dialog");
      var focusable = getFocusable(dialog);
      if (focusable.length === 0) {
        event.preventDefault();
        return;
      }

      var first = focusable[0];
      var last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  }

  document.addEventListener("click", function (event) {
    var trigger = event.target.closest("[data-modal-open]");
    if (trigger) {
      var targetId = trigger.getAttribute("data-modal-open");
      if (targetId) {
        event.preventDefault();
        open(targetId, trigger);
      }
      return;
    }

    if (!activeModal) return;

    if (event.target.closest(".modal__close") || event.target === activeModal) {
      event.preventDefault();
      close();
    }
  });

  document.addEventListener("keydown", handleKeydown);

  window.OlistModal = {
    open: open,
    close: close
  };
})();
