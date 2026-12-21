(() => {
  const $ = (s, root = document) => root.querySelector(s);
  const safeHttp = value => { try { const u = new URL(value); return ["https:","http:"].includes(u.protocol) ? u.href : null; } catch { return null; } };
  const loader = $("#siteLoader");
  const hideLoader = () => loader?.classList.add("is-hidden");
  window.addEventListener("load", () => setTimeout(hideLoader, 180));
  setTimeout(hideLoader, 1800);
  const header = $(".site-header");
  const onScroll = () => header?.classList.toggle("scrolled", window.scrollY > 12);
  window.addEventListener("scroll", onScroll, { passive: true }); onScroll();
  const toggle = $("#menuToggle"), nav = $("#navLinks");
  toggle?.addEventListener("click", () => {
    const open = nav?.classList.toggle("is-open") || false;
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
    toggle.innerHTML = open ? '<i data-lucide="x"></i>' : '<i data-lucide="menu"></i>';
    window.lucide?.createIcons();
  });
  nav?.querySelectorAll("a").forEach(a => a.addEventListener("click", () => {
    nav.classList.remove("is-open"); toggle?.setAttribute("aria-expanded", "false");
    if (toggle) toggle.innerHTML = '<i data-lucide="menu"></i>';
    window.lucide?.createIcons();
  }));
  const year = $("#currentYear"); if (year) year.textContent = new Date().getFullYear();
  async function loadProfile() {
    const db = window.portfolioSupabase;
    if (!db) return;
    const table = window.PORTFOLIO_CONFIG?.profileTable || "portfolio_profile";
    const { data, error } = await db.from(table).select("display_name,tagline,contact_email,whatsapp_url,social_links,profile_image_url").eq("id", 1).maybeSingle();
    if (error || !data) { if (error) console.warn("Profile load failed:", error.message); return; }
    if (data.display_name) document.querySelectorAll("[data-profile-name]").forEach(el => el.textContent = data.display_name);
    if (data.tagline) document.querySelectorAll("[data-profile-tagline]").forEach(el => el.textContent = data.tagline);
    const photo = $(".profile-placeholder"), photoUrl = safeHttp(data.profile_image_url || "");
    if (photo && photoUrl) {
      const img = document.createElement("img"); img.src = photoUrl; img.alt = "IT HAWK_RW profile photo";
      img.style.cssText = "width:100%;height:100%;object-fit:cover;border-radius:inherit"; photo.replaceChildren(img);
    }
    const contact = $("#contactPrimary"), whatsapp = safeHttp(data.whatsapp_url || "");
    if (contact) {
      if (whatsapp) contact.href = whatsapp;
      else if (data.contact_email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.contact_email)) contact.href = "mailto:" + encodeURIComponent(data.contact_email);
      else contact.hidden = true;
    }
    const socials = $("#socialLinks");
    if (socials && data.social_links && typeof data.social_links === "object") {
      const allowed = ["WhatsApp","Facebook","Instagram","TikTok","LinkedIn","GitHub","Email"];
      const icons = {WhatsApp:"message-circle",Facebook:"facebook",Instagram:"instagram",TikTok:"music-2",LinkedIn:"linkedin",GitHub:"github",Email:"mail"};
      socials.replaceChildren();
      allowed.forEach(key => {
        const raw = String(data.social_links[key] || "").trim();
        const href = key === "Email"
          ? (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw) ? "mailto:" + encodeURIComponent(raw) : null)
          : safeHttp(raw);
        if (!href) return;
        const a = document.createElement("a"); a.href = href; a.target = "_blank"; a.rel = "noopener noreferrer";
        a.setAttribute("aria-label", key); a.title = key;
        const icon = document.createElement("i"); icon.setAttribute("data-lucide", icons[key]); a.append(icon); socials.append(a);
      });
      window.lucide?.createIcons();
    }
  }
  loadProfile();
})();
