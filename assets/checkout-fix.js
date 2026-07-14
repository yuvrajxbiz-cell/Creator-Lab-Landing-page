(function creatorLabWhopCheckout() {
  "use strict";

  var PLAN_ID = "plan_EpMzrh54jbZxQ";
  var HOSTED_CHECKOUT_URL = "https://whop.com/checkout/" + PLAN_ID + "/";
  var WHOP_LOADER_URL = "https://js.whop.com/static/checkout/loader.js";
  var RETURN_URL = "https://www.thecreatorlab.online/?checkout=complete";
  var COUNTRY_CODE_PATTERN = /^[A-Z]{2}$/;
  var activeAlignmentObserver = null;
  var activeAlignmentTimer = null;

  window.__CREATOR_LAB_CHECKOUT_URL__ = HOSTED_CHECKOUT_URL;

  function addCheckoutStyles() {
    if (document.querySelector("#creator-lab-checkout-styles")) return;

    var style = document.createElement("style");
    style.id = "creator-lab-checkout-styles";
    style.textContent = [
      "html,body{overflow-x:hidden}",
      ".creator-lab-embed-host{padding:0!important;min-height:0!important;overflow:hidden!important;background:#fff!important;color:#0f172a!important;border-radius:24px!important;scroll-margin-top:82px}",
      ".creator-lab-checkout-shell{position:relative;width:100%;background:#fff;color:#0f172a}",
      ".creator-lab-checkout-intro{padding:28px 28px 22px;border-bottom:1px solid #e5e7eb;text-align:left}",
      ".creator-lab-checkout-title{margin:0;font-size:clamp(26px,3vw,36px);font-weight:900;line-height:1.06;letter-spacing:0;color:#05070d}",
      ".creator-lab-checkout-title span{text-decoration:underline;text-decoration-color:#06b6d4;text-decoration-thickness:4px;text-underline-offset:4px}",
      ".creator-lab-checkout-powered{display:flex;align-items:center;gap:8px;margin-top:14px;color:#475569;font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:.08em}",
      ".creator-lab-checkout-powered b{color:#06b6d4}",
      ".creator-lab-checkout-price{margin:20px 0 0;padding-top:18px;border-top:1px solid #e5e7eb;text-align:center}",
      ".creator-lab-checkout-price strong{display:block;color:#0891b2;font-size:34px;line-height:1;font-weight:950}",
      ".creator-lab-checkout-price span{display:block;margin-top:8px;color:#334155;font-size:16px;font-weight:700}",
      ".creator-lab-checkout-access{margin:12px auto 0;max-width:440px;color:#475569;font-size:14px;line-height:1.55;text-align:center}",
      ".creator-lab-checkout-mount{position:relative;min-height:690px;background:#fff}",
      ".creator-lab-checkout-mount iframe{display:block;width:100%!important;max-width:100%!important;min-height:690px!important;border:0!important}",
      ".creator-lab-checkout-loading{display:flex;min-height:300px;align-items:center;justify-content:center;padding:32px;color:#64748b;font:700 12px/1.5 ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.08em;text-align:center}",
      ".creator-lab-checkout-fallback{padding:0 28px 26px;text-align:center;background:#fff}",
      ".creator-lab-checkout-fallback a{color:#0369a1;font-size:12px;font-weight:800;text-decoration:underline;text-underline-offset:3px}",
      ".creator-lab-checkout-country{margin-top:8px;color:#64748b;font:700 10px/1.4 ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.06em;text-transform:uppercase}",
      ".creator-lab-checkout-status{margin:0 28px 20px;padding:12px 14px;border:1px solid #bae6fd;border-radius:10px;background:#f0f9ff;color:#075985;font-size:13px;font-weight:750;text-align:center}",
      "@media(min-width:1024px){.creator-lab-checkout-column{position:sticky!important;top:96px!important;align-self:start!important}}",
      "@media(max-width:640px){.creator-lab-checkout-intro{padding:24px 20px 18px}.creator-lab-checkout-title{font-size:27px}.creator-lab-checkout-mount,.creator-lab-checkout-mount iframe{min-height:720px!important}.creator-lab-checkout-fallback{padding:0 20px 22px}}"
    ].join("");
    document.head.appendChild(style);
  }

  function findCheckoutHost() {
    var section = document.querySelector("#checkout-section");
    if (!section) return null;

    var form = Array.from(section.querySelectorAll("form")).find(function findPaymentForm(candidate) {
      return /GET INSTANT ACCESS/i.test(candidate.textContent || "");
    });
    if (!form) return null;

    var host = form.parentElement;
    while (host && host !== section) {
      if (host.classList.contains("bg-white") && host.classList.contains("relative")) break;
      host = host.parentElement;
    }
    if (!host || host === section) return null;

    form.inert = true;
    form.setAttribute("aria-hidden", "true");
    var originalContent = form.parentElement;
    if (originalContent && originalContent !== host) {
      originalContent.inert = true;
      originalContent.setAttribute("aria-hidden", "true");
      originalContent.style.display = "none";
    }

    host.classList.add("creator-lab-embed-host");
    if (host.parentElement) host.parentElement.classList.add("creator-lab-checkout-column");
    return host;
  }

  function validCountry(value) {
    var normalized = String(value || "").trim().toUpperCase();
    return COUNTRY_CODE_PATTERN.test(normalized) ? normalized : "";
  }

  function localeCountry() {
    try {
      return validCountry(new Intl.Locale(navigator.language).region);
    } catch (_error) {
      return "";
    }
  }

  async function detectCountry() {
    var queryCountry = validCountry(new URLSearchParams(window.location.search).get("country"));
    if (queryCountry) return queryCountry;

    try {
      var response = await fetch("/api/country", {
        credentials: "same-origin",
        headers: { Accept: "application/json" }
      });
      if (response.ok) {
        var payload = await response.json();
        var detected = validCountry(payload.country);
        if (detected) return detected;
      }
    } catch (_error) {
      // Browser locale is the no-network fallback.
    }

    return localeCountry() || "US";
  }

  function createTextElement(tagName, className, text) {
    var element = document.createElement(tagName);
    element.className = className;
    element.textContent = text;
    return element;
  }

  function createCheckoutShell(host) {
    var shell = document.createElement("div");
    shell.className = "creator-lab-checkout-shell";
    shell.dataset.creatorLabCheckout = "true";

    var intro = document.createElement("div");
    intro.className = "creator-lab-checkout-intro";

    var title = document.createElement("h3");
    title.className = "creator-lab-checkout-title";
    title.append("Join Creator Lab VIP and Start Building in ");
    var titleAccent = document.createElement("span");
    titleAccent.textContent = "The Next 12 Hours";
    title.appendChild(titleAccent);

    var powered = document.createElement("div");
    powered.className = "creator-lab-checkout-powered";
    powered.append("Secure checkout powered by ");
    var provider = document.createElement("b");
    provider.textContent = "Whop";
    powered.appendChild(provider);

    var price = document.createElement("div");
    price.className = "creator-lab-checkout-price";
    var priceStrong = createTextElement("strong", "", "Only $97 Today");
    var recurring = createTextElement("span", "", "Then $97/month. Cancel anytime in Whop.");
    price.append(priceStrong, recurring);

    var access = createTextElement(
      "p",
      "creator-lab-checkout-access",
      "Instant access to the Creator Lab course, weekly coaching, script and editing systems, templates, dashboard, and private creator community."
    );
    intro.append(title, powered, price, access);

    var status = new URLSearchParams(window.location.search).get("status");
    var statusMessage = null;
    if (status === "error") {
      statusMessage = createTextElement(
        "div",
        "creator-lab-checkout-status",
        "Payment was not completed. Your checkout is ready to try again."
      );
    }

    var loading = createTextElement(
      "div",
      "creator-lab-checkout-loading",
      "LOADING SECURE WHOP CHECKOUT..."
    );
    loading.dataset.creatorLabCheckoutLoading = "true";

    var mount = document.createElement("div");
    mount.id = "creator-lab-whop-checkout";
    mount.className = "creator-lab-checkout-mount whop-checkout-embed";

    var fallback = document.createElement("div");
    fallback.className = "creator-lab-checkout-fallback";
    var fallbackLink = document.createElement("a");
    fallbackLink.href = HOSTED_CHECKOUT_URL;
    fallbackLink.rel = "noopener noreferrer";
    fallbackLink.textContent = "Checkout not loading? Open the secure Whop checkout";
    var countryLabel = createTextElement("div", "creator-lab-checkout-country", "Detecting your country...");
    countryLabel.dataset.creatorLabCountry = "true";
    fallback.append(fallbackLink, countryLabel);

    shell.append(intro);
    if (statusMessage) shell.append(statusMessage);
    shell.append(loading, mount, fallback);
    host.appendChild(shell);
    return { mount: mount, loading: loading, countryLabel: countryLabel };
  }

  function loadWhopScript() {
    var existing = document.querySelector('script[src="' + WHOP_LOADER_URL + '"]');
    if (existing) return;

    var script = document.createElement("script");
    script.src = WHOP_LOADER_URL;
    script.async = true;
    script.defer = true;
    script.dataset.creatorLabWhopLoader = "true";
    document.head.appendChild(script);
  }

  function bindCheckoutCtas() {
    if (document.documentElement.dataset.creatorLabCheckoutCtas === "true") return;
    document.documentElement.dataset.creatorLabCheckoutCtas = "true";

    document.addEventListener(
      "click",
      function scrollPurchaseCtaToCheckout(event) {
        var trigger = event.target.closest("#header-cta, #hero-primary-cta, #final-footer-cta");
        if (!trigger) return;

        var checkout = document.querySelector(".creator-lab-embed-host");
        if (!checkout) return;

        event.preventDefault();
        event.stopPropagation();
        alignCheckoutBelowHeader(checkout, "smooth");
        keepCheckoutAlignedWhileWhopLoads(checkout);
      },
      true
    );
  }

  function alignCheckoutBelowHeader(checkout, behavior) {
    var header = document.querySelector("header");
    var headerHeight = header ? header.getBoundingClientRect().height : 64;
    var checkoutTop = window.scrollY + checkout.getBoundingClientRect().top;
    window.scrollTo({
      top: Math.max(0, checkoutTop - headerHeight - 12),
      behavior: behavior
    });
  }

  function keepCheckoutAlignedWhileWhopLoads(checkout) {
    if (activeAlignmentObserver) activeAlignmentObserver.disconnect();
    if (activeAlignmentTimer) window.clearTimeout(activeAlignmentTimer);

    var iframe = checkout.querySelector("iframe");
    if (!iframe || typeof ResizeObserver === "undefined") {
      activeAlignmentTimer = window.setTimeout(function alignAfterLoad() {
        alignCheckoutBelowHeader(checkout, "auto");
      }, 5000);
      return;
    }

    var previousHeight = iframe.getBoundingClientRect().height;
    activeAlignmentObserver = new ResizeObserver(function onWhopResize() {
      var nextHeight = iframe.getBoundingClientRect().height;
      if (Math.abs(nextHeight - previousHeight) < 1) return;
      previousHeight = nextHeight;
      window.requestAnimationFrame(function realignCheckout() {
        alignCheckoutBelowHeader(checkout, "auto");
      });
    });
    activeAlignmentObserver.observe(iframe);
    activeAlignmentTimer = window.setTimeout(function stopAlignment() {
      activeAlignmentObserver.disconnect();
      activeAlignmentObserver = null;
      activeAlignmentTimer = null;
    }, 8000);
  }

  function watchEmbed(mount, loading) {
    function updateLoadingState() {
      var iframe = mount.querySelector("iframe");
      if (!iframe) return;
      loading.style.display = "none";
      iframe.setAttribute("title", "Secure Creator Lab checkout powered by Whop");
    }

    var observer = new MutationObserver(updateLoadingState);
    observer.observe(mount, { childList: true, subtree: true });
    updateLoadingState();
  }

  async function mountCheckout(host) {
    if (host.querySelector("[data-creator-lab-checkout]")) return;
    var elements = createCheckoutShell(host);
    var country = await detectCountry();

    elements.countryLabel.textContent = "Country selected: " + country;
    elements.mount.setAttribute("data-whop-checkout-plan-id", PLAN_ID);
    elements.mount.setAttribute("data-whop-checkout-return-url", RETURN_URL);
    elements.mount.setAttribute("data-whop-checkout-theme", "light");
    elements.mount.setAttribute("data-whop-checkout-theme-accent-color", "cyan");
    elements.mount.setAttribute("data-whop-checkout-hide-price", "false");
    elements.mount.setAttribute("data-whop-checkout-prefill-address-country", country);

    var affiliateCode = new URLSearchParams(window.location.search).get("a");
    if (affiliateCode) {
      elements.mount.setAttribute("data-whop-checkout-affiliate-code", affiliateCode);
    }

    watchEmbed(elements.mount, elements.loading);
    loadWhopScript();
  }

  function initialize() {
    addCheckoutStyles();
    var host = findCheckoutHost();
    if (host) {
      bindCheckoutCtas();
      mountCheckout(host);
    }
  }

  var scheduled = false;
  var observer = new MutationObserver(function onPageMutation() {
    if (scheduled) return;
    scheduled = true;
    window.requestAnimationFrame(function runInitialization() {
      scheduled = false;
      initialize();
    });
  });

  observer.observe(document.documentElement, { childList: true, subtree: true });
  initialize();
})();
