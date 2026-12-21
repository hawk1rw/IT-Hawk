(() => {
  const grid = document.getElementById("projectGrid");
  if (!grid) return;
  const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
  const safeHttpUrl = value => {
    try { const u = new URL(value); return ["https:", "http:"].includes(u.protocol) ? u.href : null; }
    catch { return null; }
  };
  const placeholder = '<div class="projects-empty"><i data-lucide="folder-open"></i><h3>Projects coming soon.</h3><p>Published projects will appear here.</p></div>';
  let projects = [];
  function render(filter = "all") {
    const visible = projects.filter(p => filter === "all" || (p.category || "").toLowerCase() === filter);
    if (!visible.length) { grid.innerHTML = placeholder; window.lucide?.createIcons(); return; }
    grid.innerHTML = visible.map(p => {
      const mediaUrl = safeHttpUrl(p.media_url || "");
      const media = mediaUrl ? (p.media_type === "video"
        ? '<video src="' + esc(mediaUrl) + '" controls preload="metadata" playsinline></video>'
        : '<img src="' + esc(mediaUrl) + '" alt="' + esc(p.title) + '" loading="lazy">')
        : '<div class="project-media-fallback" aria-label="Project image unavailable"></div>';
      const projectUrl = safeHttpUrl(p.project_url || "");
      const link = projectUrl ? '<a class="project-open" href="' + esc(projectUrl) + '" target="_blank" rel="noopener noreferrer">View project ↗</a>' : "";
      return '<article class="project-card"><div class="project-card-media">' + media + '</div><div class="project-card-content"><span class="project-card-category">' + esc(p.category || "Project") + '</span><h3>' + esc(p.title) + '</h3><p>' + esc(p.description || "") + '</p>' + link + '</div></article>';
    }).join("");
    window.lucide?.createIcons();
  }
  document.querySelectorAll("[data-filter]").forEach(button => button.addEventListener("click", () => {
    document.querySelectorAll("[data-filter]").forEach(b => b.classList.toggle("active", b === button));
    render(button.dataset.filter);
  }));
  async function load() {
    const client = window.portfolioSupabase;
    if (!client) return;
    const table = window.PORTFOLIO_CONFIG?.projectsTable || "portfolio_projects";
    const { data, error } = await client.from(table).select("id,title,description,category,media_url,media_type,project_url,created_at").eq("published", true).order("sort_order", { ascending: true }).order("created_at", { ascending: false });
    if (error) { console.warn("Could not load portfolio projects:", error.message); return; }
    projects = data || [];
    render(document.querySelector("[data-filter].active")?.dataset.filter || "all");
  }
  window.portfolioProjects = { reload: load };
  load();
})();
