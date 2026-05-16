(function () {
  "use strict";

  const COPY = {
    underdevelopment: {
      label: "Under Development",
      title: "Something great is on the way",
      message:
        "{name} is being rebuilt. Our team is crafting a better experience — thank you for your patience.",
    },
    maintenance: {
      label: "Scheduled Maintenance",
      title: "We'll be back shortly",
      message:
        "{name} is temporarily offline for scheduled maintenance. We're upgrading our systems to serve you better.",
    },
  };

  function decodeEmail(encoded) {
    if (!encoded || !encoded.l || !encoded.d) return null;
    const local = String.fromCharCode.apply(null, encoded.l);
    const domain = String.fromCharCode.apply(null, encoded.d);
    return local + String.fromCharCode(64) + domain;
  }

  function getConfig() {
    const cfg = window.SITE_CONFIG || {};
    const mode =
      cfg.mode === "maintenance" ? "maintenance" : "underdevelopment";
    return {
      mode,
      comebackAt: cfg.comebackAt || null,
      companyName: cfg.companyName || "Your Company",
      websiteUrl: cfg.websiteUrl || null,
      logoUrl: cfg.logoUrl || null,
      contactEmail: decodeEmail(cfg.contactEmail),
      poweredBy: cfg.poweredBy !== false,
    };
  }

  function pad(n) {
    return String(n).padStart(2, "0");
  }

  function setText(id, text) {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  }

  function fill(template, name) {
    return template.replace(/\{name\}/g, name);
  }

  function applyBranding(config) {
    const { companyName, websiteUrl, logoUrl, contactEmail, poweredBy } = config;

    setText("brand-name", companyName);
    setText("footer-company", companyName);

    const defaultMark = document.getElementById("brand-mark-default");
    const logoEl = document.getElementById("brand-logo");

    if (logoUrl && logoEl) {
      logoEl.src = logoUrl;
      logoEl.alt = companyName + " logo";
      logoEl.hidden = false;
      if (defaultMark) defaultMark.hidden = true;
    }

    const websiteBtn = document.getElementById("website-btn");
    if (websiteUrl && websiteBtn) {
      websiteBtn.href = websiteUrl;
      websiteBtn.hidden = false;
    }

    const contactBtn = document.getElementById("contact-btn");
    const footerContact = document.getElementById("footer-contact");
    const emailLink = document.getElementById("email-link");

    if (contactEmail && emailLink) {
      if (contactBtn) contactBtn.hidden = false;
      if (footerContact) footerContact.hidden = false;
      bindEmail(emailLink, contactBtn, companyName, contactEmail);
    }

    const poweredEl = document.getElementById("powered-by");
    if (poweredBy && poweredEl) poweredEl.hidden = false;

    document
      .querySelector('meta[name="description"]')
      ?.setAttribute(
        "content",
        companyName + " is temporarily unavailable. We'll be back online shortly."
      );
  }

  function applyMode(mode, companyName) {
    document.body.dataset.mode = mode;
    const copy = COPY[mode];
    setText("status-label", copy.label);
    setText("status-title", copy.title);
    setText("status-message", fill(copy.message, companyName));
    document.title = companyName + " — " + copy.label;
  }

  function revealEmail(linkEl, email) {
    linkEl.textContent = email.replace("@", "\u200b@\u200b");
    linkEl.hidden = false;
    linkEl.setAttribute("aria-label", "Email support at " + email);
    linkEl.dataset.ready = "1";
    return email;
  }

  function bindEmail(linkEl, contactBtn, companyName, contactEmail) {
    const openMail = () => {
      const email = linkEl.dataset.ready
        ? contactEmail
        : revealEmail(linkEl, contactEmail);
      window.location.href =
        "mailto:" +
        email +
        "?subject=" +
        encodeURIComponent(companyName + " — support request");
    };

    linkEl.addEventListener("click", openMail);
    if (contactBtn) {
      contactBtn.addEventListener("click", () => {
        if (!linkEl.dataset.ready) revealEmail(linkEl, contactEmail);
        openMail();
      });
    }
  }

  function formatTargetDate(iso) {
    try {
      return new Intl.DateTimeFormat(undefined, {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
        timeZoneName: "short",
      }).format(new Date(iso));
    } catch {
      return new Date(iso).toUTCString();
    }
  }

  function hostnameFromUrl(url) {
    try {
      return new URL(url).hostname.replace(/^www\./, "");
    } catch {
      return url;
    }
  }

  function initCountdown(comebackAt, websiteUrl, companyName) {
    const section = document.getElementById("countdown-section");
    const targetEl = document.getElementById("countdown-target");
    if (!section || !comebackAt) return;

    const targetMs = Date.parse(comebackAt);
    if (Number.isNaN(targetMs)) return;

    const ids = ["cd-days", "cd-hours", "cd-minutes", "cd-seconds"];
    const els = ids.map((id) => document.getElementById(id));
    if (els.some((el) => !el)) return;

    section.hidden = false;
    if (targetEl) {
      targetEl.textContent = formatTargetDate(comebackAt);
    }

    const prev = ["", "", "", ""];

    function updateUnit(el, value, index) {
      if (prev[index] === value) return;
      if (prev[index] !== "") {
        el.classList.remove("is-tick");
        void el.offsetWidth;
        el.classList.add("is-tick");
      }
      el.textContent = value;
      prev[index] = value;
    }

    function tick() {
      const diff = targetMs - Date.now();

      if (diff <= 0) {
        section.classList.add("countdown--ended");
        const label = section.querySelector(".countdown__label");
        if (label) label.textContent = "We're back online soon";
        els.forEach((el) => {
          el.textContent = "00";
        });
        if (targetEl) {
          if (websiteUrl) {
            const host = hostnameFromUrl(websiteUrl);
            targetEl.innerHTML =
              "Maintenance window has ended — please refresh or visit <a href=\"" +
              websiteUrl +
              '" target="_blank" rel="noopener noreferrer">' +
              host +
              "</a>.";
          } else {
            targetEl.textContent =
              "Maintenance window has ended — please refresh the page.";
          }
        }
        return;
      }

      const sec = Math.floor(diff / 1000);
      const days = Math.floor(sec / 86400);
      const hours = Math.floor((sec % 86400) / 3600);
      const minutes = Math.floor((sec % 3600) / 60);
      const seconds = sec % 60;

      const values = [pad(days), pad(hours), pad(minutes), pad(seconds)];
      values.forEach((val, i) => updateUnit(els[i], val, i));

      window.setTimeout(tick, 1000);
    }

    tick();
  }

  function init() {
    const config = getConfig();
    applyBranding(config);
    applyMode(config.mode, config.companyName);
    setText("year", String(new Date().getFullYear()));
    initCountdown(config.comebackAt, config.websiteUrl, config.companyName);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
