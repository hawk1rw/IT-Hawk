/* IT HAWK_RW — public interactions and profile */
(() => {
  "use strict";
  const $ = (selector, root = document) => root.querySelector(selector);
  const safeHttp = value => {
    try { const url = new URL(String(value || ""), window.location.href); return ["https:", "http:"].includes(url.protocol) ? url.href : null; }
    catch { return null; }
  };
  const validEmail = value => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || "").trim());
  const loader = $("#siteLoader");
  const hideLoader = () => loader?.classList.add("is-hidden");
  window.addEventListener("load", hideLoader, { once: true });
  window.setTimeout(hideLoader, 1800);

  const header = $(".site-header");
  const updateHeader = () => header?.classList.toggle("scrolled", window.scrollY > 12);
  window.addEventListener("scroll", updateHeader, { passive: true });
  updateHeader();

  const toggle = $("#menuToggle"), nav = $("#navLinks");
  const closeMenu = () => {
    if (!toggle || !nav) return;
    nav.classList.remove("is-open");
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", "Open navigation");
    toggle.innerHTML = '<i data-lucide="menu"></i>';
    window.lucide?.createIcons();
  };
  toggle?.addEventListener("click", () => {
    const open = nav?.classList.toggle("is-open") || false;
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
    toggle.innerHTML = open ? '<i data-lucide="x"></i>' : '<i data-lucide="menu"></i>';
    window.lucide?.createIcons();
  });
  nav?.querySelectorAll("a").forEach(link => link.addEventListener("click", closeMenu));
  document.addEventListener("keydown", event => { if (event.key === "Escape") closeMenu(); });
  document.addEventListener("click", event => {
    if (nav?.classList.contains("is-open") && !nav.contains(event.target) && !toggle?.contains(event.target)) closeMenu();
  });

  const year = $("#currentYear");
  if (year) year.textContent = String(new Date().getFullYear());

  function renderSocials(socialData) {
    const host = $("#socialLinks");
    if (!host) return;
    const data = socialData && typeof socialData === "object" && !Array.isArray(socialData) ? socialData : {};
    const names = ["WhatsApp", "Facebook", "Instagram", "TikTok", "LinkedIn", "GitHub", "Email"];
    const icons = { WhatsApp: "message-circle", Facebook: "facebook", Instagram: "instagram", TikTok: "music-2", LinkedIn: "linkedin", GitHub: "github", Email: "mail" };
    const fragment = document.createDocumentFragment();
    names.forEach(name => {
      const key = Object.keys(data).find(item => item.toLowerCase() === name.toLowerCase());
      const raw = String(key ? data[key] : "").trim();
      const href = name === "Email" ? (validEmail(raw) ? "mailto:" + raw : null) : safeHttp(raw);
      if (!href) return;
      const anchor = document.createElement("a");
      anchor.href = href; anchor.setAttribute("aria-label", name); anchor.title = name;
      if (!href.startsWith("mailto:")) { anchor.target = "_blank"; anchor.rel = "noopener noreferrer"; }
      const icon = document.createElement("i"); icon.setAttribute("data-lucide", icons[name]);
      anchor.append(icon); fragment.append(anchor);
    });
    host.replaceChildren(fragment);
    window.lucide?.createIcons();
  }

  function applyContact(profile) {
    const contact = $("#contactPrimary"), hint = $("#contactHint");
    const whatsapp = safeHttp(profile.whatsapp_url);
    const email = validEmail(profile.contact_email) ? String(profile.contact_email).trim() : "";
    const href = whatsapp || (email ? "mailto:" + email : "");
    if (contact) {
      if (href) { contact.href = href; contact.hidden = false; }
      else contact.hidden = true;
    }
    if (hint) hint.hidden = Boolean(href);
  }

  async function loadProfile() {
    const cfg = window.PORTFOLIO_CONFIG || {};
    const client = window.portfolioSupabase;
    if (!client || cfg.enablePublicProfile === false) {
      renderSocials(cfg.socialLinks || {});
      applyContact({});
      return;
    }
    const table = cfg.profileTable || "portfolio_profile";
    const { data, error } = await client.from(table)
      .select("display_name,tagline,contact_email,whatsapp_url,social_links,profile_image_url")
      .eq("id", 1).maybeSingle();
    if (error) {
      console.warn("Portfolio profile could not be loaded:", error.message);
      renderSocials(cfg.socialLinks || {});
      applyContact({});
      return;
    }
    if (!data) {
      renderSocials(cfg.socialLinks || {});
      applyContact({});
      return;
    }
    if (data.display_name) document.querySelectorAll("[data-profile-name]").forEach(el => { el.textContent = data.display_name; });
    if (data.tagline) document.querySelectorAll("[data-profile-tagline]").forEach(el => { el.textContent = data.tagline; });
    const photoHost = $("[data-profile-photo]");
    const photoUrl = safeHttp(data.profile_image_url);
    if (photoHost && photoUrl) {
      const image = document.createElement("img");
      image.src = photoUrl; image.alt = (data.display_name || "IT HAWK_RW") + " profile photo";
      image.loading = "eager";
      image.style.cssText = "width:100%;height:100%;object-fit:cover;border-radius:inherit";
      image.onerror = () => { image.remove(); };
      photoHost.replaceChildren(image);
    }
    const socials = Object.keys(data.social_links || {}).length ? data.social_links : (cfg.socialLinks || {});
    renderSocials(socials);
    applyContact(data);
  }
  loadProfile().catch(error => {
    console.warn("Portfolio profile initialization failed:", error);
    renderSocials(window.PORTFOLIO_CONFIG?.socialLinks || {});
    applyContact({});
  });
})();