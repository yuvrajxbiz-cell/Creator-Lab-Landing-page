(() => {
  const CHECKOUT_SELECTOR = "#checkout-section .creator-lab-embed-host, #checkout-section iframe";
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let initialized = false;

  const createDecoration = (className, parent = document.body) => {
    const element = document.createElement("div");
    element.className = className;
    element.setAttribute("aria-hidden", "true");
    parent.appendChild(element);
    return element;
  };

  const isCheckoutContent = (element) => element.closest(CHECKOUT_SELECTOR) !== null;

  const findRevealTargets = (section) => {
    const targets = new Set();
    const heading = section.querySelector("h1, h2, h3");

    if (heading) {
      targets.add(heading);
      const headingBlock = heading.parentElement;
      if (headingBlock && headingBlock !== section) targets.add(headingBlock);
    }

    Array.from(section.querySelectorAll("div")).forEach((element) => {
      if (isCheckoutContent(element)) return;

      const rect = element.getBoundingClientRect();
      const classes = String(element.className);
      const isSurface =
        rect.width > 220 &&
        rect.height > 100 &&
        classes.includes("rounded") &&
        classes.includes("border");

      if (isSurface) targets.add(element);
    });

    return Array.from(targets).filter((element) => {
      if (element === section || isCheckoutContent(element)) return false;
      return !Array.from(targets).some(
        (candidate) => candidate !== element && candidate.contains(element)
      );
    });
  };

  const addSectionDecorations = (sections) => {
    const decoratedSections = [0, 2, 3, 4, 6, 7, 8];

    decoratedSections.forEach((index) => {
      const section = sections[index];
      if (!section) return;

      createDecoration("cl-section-orbit", section);
      createDecoration("cl-section-rail", section);
    });

    if (sections[0]) {
      createDecoration("cl-hero-grid", sections[0]);
      createDecoration("cl-hero-orbit cl-hero-orbit--outer", sections[0]);
      createDecoration("cl-hero-orbit cl-hero-orbit--inner", sections[0]);
      createDecoration("cl-hero-playhead", sections[0]);
    }
  };

  const addRevealMotion = (sections) => {
    const revealTargets = [];

    sections.forEach((section, sectionIndex) => {
      section.dataset.clSection = String(sectionIndex);

      findRevealTargets(section).forEach((target, targetIndex) => {
        target.classList.add("cl-reveal");
        target.style.setProperty("--cl-delay", `${Math.min(targetIndex * 65, 260)}ms`);
        revealTargets.push(target);
      });
    });

    if (reducedMotion.matches || !("IntersectionObserver" in window)) {
      revealTargets.forEach((target) => target.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      },
      { rootMargin: "0px 0px -8%", threshold: 0.08 }
    );

    revealTargets.forEach((target) => observer.observe(target));
  };

  const addInteractiveSurfaces = (sections) => {
    if (reducedMotion.matches || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      return;
    }

    sections.forEach((section) => {
      if (section.id === "checkout-section") return;

      Array.from(section.querySelectorAll("div")).forEach((surface) => {
        const rect = surface.getBoundingClientRect();
        const classes = String(surface.className);
        const isInteractiveSurface =
          rect.width > 240 &&
          rect.height > 110 &&
          classes.includes("rounded") &&
          classes.includes("border") &&
          !surface.parentElement?.closest(".cl-interactive-surface");

        if (!isInteractiveSurface) return;

        surface.classList.add("cl-interactive-surface");

        surface.addEventListener("pointermove", (event) => {
          const bounds = surface.getBoundingClientRect();
          const x = event.clientX - bounds.left;
          const y = event.clientY - bounds.top;
          const rotateX = ((y / bounds.height) - 0.5) * -1.4;
          const rotateY = ((x / bounds.width) - 0.5) * 1.4;

          surface.style.setProperty("--cl-pointer-x", `${x}px`);
          surface.style.setProperty("--cl-pointer-y", `${y}px`);
          surface.style.setProperty("--cl-rotate-x", `${rotateX.toFixed(2)}deg`);
          surface.style.setProperty("--cl-rotate-y", `${rotateY.toFixed(2)}deg`);
        });

        surface.addEventListener("pointerleave", () => {
          surface.style.removeProperty("--cl-rotate-x");
          surface.style.removeProperty("--cl-rotate-y");
        });
      });
    });
  };

  const addScrollSignals = () => {
    const progress = createDecoration("cl-scroll-progress");
    const progressBar = createDecoration("cl-scroll-progress__bar", progress);
    let ticking = false;

    const update = () => {
      const scrollRange = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
      const progressValue = Math.min(Math.max(window.scrollY / scrollRange, 0), 1);
      const driftValue = Math.min(window.scrollY * 0.045, 280);

      progressBar.style.transform = `scaleX(${progressValue})`;
      document.documentElement.style.setProperty("--cl-scroll", String(progressValue));
      document.documentElement.style.setProperty("--cl-drift", `${driftValue}px`);
      ticking = false;
    };

    const requestUpdate = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(update);
    };

    window.addEventListener("scroll", requestUpdate, { passive: true });
    window.addEventListener("resize", requestUpdate, { passive: true });
    update();
  };

  const initialize = () => {
    if (initialized) return true;

    const sections = Array.from(document.querySelectorAll("section"));
    if (sections.length < 9) return false;

    initialized = true;
    document.documentElement.classList.add("cl-experience-ready");
    addSectionDecorations(sections);
    addRevealMotion(sections);
    addInteractiveSurfaces(sections);
    addScrollSignals();
    return true;
  };

  if (!initialize()) {
    const observer = new MutationObserver(() => {
      if (!initialize()) return;
      observer.disconnect();
    });

    observer.observe(document.documentElement, { childList: true, subtree: true });
  }
})();
