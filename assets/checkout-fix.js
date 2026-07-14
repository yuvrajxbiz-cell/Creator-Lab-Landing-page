(function creatorLabCheckoutFix() {
  "use strict";

  var CHECKOUT_URL = "https://whop.com/checkout/plan_EpMzrh54jbZxQ/";
  var CTA_PATTERN = /get (?:instant )?access|join creator lab vip|new tab|complete (?:my )?enrollment/i;

  window.__CREATOR_LAB_CHECKOUT_URL__ = CHECKOUT_URL;

  function normalizeText(element) {
    return (element.textContent || "").replace(/\s+/g, " ").trim();
  }

  function isCheckoutControl(element) {
    if (element.id === "header-cta") return true;
    if (element.matches("a[href*='whop.com']")) return true;
    return CTA_PATTERN.test(normalizeText(element));
  }

  function redirectToCheckout(event, control) {
    if (control.dataset.creatorLabCheckoutDirect === "true") return;

    event.preventDefault();
    event.stopPropagation();

    if (event.metaKey || event.ctrlKey || event.button === 1) {
      window.open(CHECKOUT_URL, "_blank", "noopener,noreferrer");
      return;
    }

    window.location.assign(CHECKOUT_URL);
  }

  function repairWhopLinks() {
    document.querySelectorAll("a[href*='whop.com']").forEach(function updateLink(link) {
      link.href = CHECKOUT_URL;
      link.rel = "noopener noreferrer";
      link.dataset.creatorLabCheckoutDirect = "true";
    });
  }

  function makeElement(tagName, text, styles) {
    var element = document.createElement(tagName);
    if (text) element.textContent = text;
    Object.assign(element.style, styles || {});
    return element;
  }

  function findCheckoutHost() {
    var section = document.querySelector("#checkout-section");
    if (!section) return null;

    var form = Array.from(section.querySelectorAll("form")).find(function findPaymentForm(candidate) {
      return /GET INSTANT ACCESS/i.test(candidate.textContent || "");
    });
    if (form) {
      form.inert = true;
      form.setAttribute("aria-hidden", "true");
      form.style.display = "none";

      var candidate = form.parentElement;
      while (candidate && candidate !== section) {
        if (candidate.classList.contains("bg-white") && candidate.classList.contains("relative")) {
          return candidate;
        }
        candidate = candidate.parentElement;
      }
    }

    var iframe = section.querySelector('iframe[title="Secure Whop Payment Portal"]');
    if (iframe) {
      iframe.style.visibility = "hidden";
      return iframe.parentElement;
    }

    return null;
  }

  function mountCheckoutFallback() {
    var host = findCheckoutHost();
    if (!host || host.querySelector("[data-creator-lab-checkout-fix]")) return;
    host.style.minHeight = "640px";

    var overlay = makeElement("div", "", {
      position: "absolute",
      inset: "0",
      zIndex: "50",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      gap: "18px",
      minHeight: "100%",
      padding: "clamp(28px, 6vw, 52px) 28px",
      textAlign: "center",
      color: "#111827",
      background: "linear-gradient(180deg, #ffffff 0%, #f7fbff 100%)"
    });
    overlay.dataset.creatorLabCheckoutFix = "true";

    var badge = makeElement("div", "SECURE WHOP CHECKOUT", {
      padding: "7px 12px",
      border: "1px solid #bae6fd",
      borderRadius: "999px",
      color: "#0369a1",
      background: "#f0f9ff",
      fontFamily: "monospace",
      fontSize: "12px",
      fontWeight: "800",
      letterSpacing: "0.08em"
    });
    var heading = makeElement("h3", "Join Creator Lab VIP", {
      maxWidth: "430px",
      margin: "0",
      color: "#0f172a",
      fontSize: "clamp(24px, 4vw, 34px)",
      fontWeight: "900",
      lineHeight: "1.08"
    });
    var price = makeElement("p", "$97 / month", {
      margin: "-2px 0 0",
      color: "#0f172a",
      fontSize: "26px",
      fontWeight: "900"
    });
    var copy = makeElement(
      "p",
      "Complete payment on Whop's verified checkout and get access to the course, community, templates, and live coaching.",
      {
        maxWidth: "470px",
        margin: "0",
        color: "#475569",
        fontSize: "15px",
        lineHeight: "1.6"
      }
    );
    var button = makeElement("a", "CONTINUE TO SECURE CHECKOUT", {
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      width: "min(100%, 430px)",
      minHeight: "56px",
      padding: "12px 20px",
      borderRadius: "10px",
      color: "#ffffff",
      background: "linear-gradient(90deg, #06b6d4, #2563eb)",
      boxShadow: "0 12px 30px rgba(37, 99, 235, 0.24)",
      fontSize: "14px",
      fontWeight: "900",
      textDecoration: "none"
    });
    button.href = CHECKOUT_URL;
    button.rel = "noopener noreferrer";
    button.dataset.creatorLabCheckoutDirect = "true";

    var methods = makeElement("p", "Card · Apple Pay · Cash App", {
      margin: "0",
      color: "#334155",
      fontSize: "13px",
      fontWeight: "800"
    });
    var trust = makeElement("p", "Encrypted payment · Cancel anytime in Whop", {
      margin: "0",
      color: "#64748b",
      fontFamily: "monospace",
      fontSize: "11px",
      fontWeight: "700",
      letterSpacing: "0.04em"
    });

    overlay.append(badge, heading, price, copy, button, methods, trust);
    host.appendChild(overlay);
  }

  function repairCheckout() {
    repairWhopLinks();
    mountCheckoutFallback();
  }

  document.addEventListener(
    "click",
    function handleCheckoutClick(event) {
      var target = event.target instanceof Element ? event.target.closest("a, button") : null;
      if (!target || !isCheckoutControl(target)) return;
      redirectToCheckout(event, target);
    },
    true
  );

  var scheduled = false;
  var observer = new MutationObserver(function onMutation() {
    if (scheduled) return;
    scheduled = true;
    window.requestAnimationFrame(function applyRepairs() {
      scheduled = false;
      repairCheckout();
    });
  });

  observer.observe(document.documentElement, { childList: true, subtree: true });
  repairCheckout();
})();
