/* IT HAWK_RW — public project gallery */
(() => {
  "use strict";
  const grid = document.getElementById("projectGrid");
  if (!grid) return;
  const safeHttpUrl = value => {
    try { const url = new URL(String(value || ""), window.location.href); return ["https:", "http:"].includes(url.protocol) ? url.href : null; }
    catch { return null; }
  };
  const make = (tag, className, value) => {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (value !== undefined && value !== null) el.textContent = String(value);
    return el;
  };
  let projects = [];
  let currentFilter = "all";
  function showMessage(title, description) {
    const empty = make("div", "projects-empty");
    const heading = make("h3", "", title);
    const detail = make("p", "", description);
    empty.append(heading, detail);
    grid.replaceChildren(empty);
  }
  function render() {
    const visible = projects.filter(project => currentFilter === "all" || String(project.category || "").toLowerCase() === currentFilter);
    if (!visible.length) {
      showMessage(projects.length ? "No projects in this category yet." : "Projects coming soon.", projects.length ? "Try another category to explore more work." : "Published projects will appear here as they are added.");
      return;
    }
    const fragment = document.createDocumentFragment();
    visible.forEach(project => {
      const card = make("article", "project-card");
      const mediaHost = make("div", "project-card-media");
      const mediaUrl = safeHttpUrl(project.media_url);
      if (mediaUrl && project.media_type === "video" && window.PORTFOLIO_CONFIG?.enableProjectVideos !== false) {
        const video = make("video");
        video.src = mediaUrl; video.controls = true; video.preload = "metadata"; video.playsInline = true;
        video.setAttribute("aria-label", (project.title || "Project") + " video");
        mediaHost.append(video);
      } else if (mediaUrl && project.media_type !== "video") {
        const img = make("img");
        img.src = mediaUrl; img.alt = project.title || "Project preview"; img.loading = "lazy";
        img.onerror = () => { img.remove(); mediaHost.append(make("div", "project-media-fallback")); };
        mediaHost.append(img);
      } else {
        mediaHost.append(make("div", "project-media-fallback"));
      }
      const content = make("div", "project-card-content");
      content.append(make("span", "project-card-category", project.category || "Project"));
      content.append(make("h3", "", project.title || "Untitled project"));
      if (project.description) content.append(make("p", "", project.description));
      const href = safeHttpUrl(project.project_url);
      if (href) {
        const link = make("a", "project-open", "View project ↗");
        link.href = href; link.target = "_blank"; link.rel = "noopener noreferrer";
        content.append(link);
      }
      card.append(mediaHost, content); fragment.append(card);
    });
    grid.replaceChildren(fragment);
  }
  document.querySelectorAll("[data-filter]").forEach(button => button.addEventListener("click", () => {
    currentFilter = button.dataset.filter || "all";
    document.querySelectorAll("[data-filter]").forEach(item => {
      const active = item === button;
      item.classList.toggle("active", active);
      item.setAttribute("aria-pressed", String(active));
    });
    render();
  }));
  async function load() {
    const client = window.portfolioSupabase;
    if (!client) { showMessage("Portfolio preview", "Connect Supabase in js/config.js to load published projects."); return; }
    showMessage("Loading projects…", "Fetching published work.");
    const table = window.PORTFOLIO_CONFIG?.projectsTable || "portfolio_projects";
    const { data, error } = await client.from(table)
      .select("id,title,description,category,media_url,media_type,project_url,published,sort_order,created_at")
      .eq("published", true)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false });
    if (error) {
      console.warn("Could not load portfolio projects:", error.message);
      showMessage("Projects couldn't load.", "Please check the Supabase connection, table permissions, and published project settings.");
      return;
    }
    projects = Array.isArray(data) ? data : [];
    render();
  }
  window.portfolioProjects = { reload: load };
  load().catch(error => {
    console.error("Project gallery error:", error);
    showMessage("Projects couldn't load.", "Please refresh the page and try again.");
  });
})();