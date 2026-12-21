(() => {
  const $ = (s, root = document) => root.querySelector(s);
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
    const client = window.portfolioSupabase;
    if (!client) return;
    const table = window.PORTFOLIO_CONFIG?.profileTable || "portfolio_profile";
    const { data, error } = await client.from(table).select("display_name,tagline,contact_email,whatsapp_url,social_links,profile_image_url").eq("id", 1).maybeSingle();
    if (error || !data) return;
    if (data.display_name) document.querySelectorAll("[data-profile-name]").forEach(el => el.textContent = data.display_name);
    if (data.tagline) document.querySelectorAll("[data-profile-tagline]").forEach(el => el.textContent = data.tagline);
    const photo = $(".profile-placeholder");
    if (photo && data.profile_image_url) photo.innerHTML = '<img src="' + String(data.profile_image_url).replace(/["<>]/g, "") + '" alt="IT HAWK_RW profile photo" style="width:100%;height:100%;object-fit:cover;border-radius:inherit">';
    const primary = $("#contactPrimary");
    if (primary) {
      if (data.whatsapp_url) primary.href = data.whatsapp_url;
      else if (data.contact_email) primary.href = "mailto:" + data.contact_email;
      else primary.hidden = true;
    }
    const socials = $("#socialLinks");
    if (socials && data.social_links && typeof data.social_links === "object") {
      const allowed = ["WhatsApp","Facebook","Instagram","TikTok","LinkedIn","GitHub","Email"];
      const icons = { WhatsApp:"message-circle", Facebook:"facebook", Instagram:"instagram", TikTok:"music-2", LinkedIn:"linkedin", GitHub:"github", Email:"mail" };
      socials.innerHTML = allowed.filter(k => data.social_links[k]).map(k => {
        const url = String(data.social_links[k]).trim();
        if (!/^(https:\/\/|mailto:|tel:)/i.test(url)) return "";
        return '<a href="' + url.replace(/["<>]/g, "") + '" target="_blank" rel="noopener noreferrer" aria-label="' + k + '" title="' + k + '"><i data-lucide="' + icons[k] + '"></i></a>';
      }).join("");
      window.lucide?.createIcons();
    }
  }
  loadProfile();
})();
