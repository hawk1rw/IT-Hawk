(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const cfg = window.PORTFOLIO_CONFIG || {};
  const configured = cfg.supabaseUrl && cfg.supabaseAnonKey &&
    !String(cfg.supabaseUrl).startsWith("YOUR_") &&
    !String(cfg.supabaseAnonKey).startsWith("YOUR_");
  const db = configured && window.supabase?.createClient
    ? window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
      }) : null;
  const PROJECTS = cfg.projectsTable || "portfolio_projects";
  const PROFILE = cfg.profileTable || "portfolio_profile";
  const BUCKET = cfg.storageBucket || "portfolio-media";
  const MAX_FILE = 100 * 1024 * 1024;
  let projectRows = [];
  let activeUser = null;
  let authSubscription = null;

  const say = (id, value, error = false) => {
    const el = $(id);
    if (!el) return;
    el.textContent = value || "";
    el.classList.toggle("is-error", error);
    el.setAttribute("aria-live", "polite");
  };
  const safeUrl = value => {
    try {
      const url = new URL(value);
      return ["https:", "http:"].includes(url.protocol) ? url.href : null;
    } catch { return null; }
  };
  const setBusy = (button, busy, label) => {
    if (!button) return;
    if (busy) {
      button.dataset.originalText = button.textContent;
      button.disabled = true;
      button.textContent = label || "Please wait…";
    } else {
      button.disabled = false;
      button.textContent = button.dataset.originalText || "Save";
      delete button.dataset.originalText;
    }
  };
  const showLogin = () => {
    $("loginPanel").hidden = false;
    $("dashboard").hidden = true;
    $("signOut").hidden = !activeUser;
  };
  const showDashboard = () => {
    $("loginPanel").hidden = true;
    $("dashboard").hidden = false;
    $("signOut").hidden = false;
  };

  async function isAdmin() {
    const { data, error } = await db.rpc("is_portfolio_admin");
    if (error) throw new Error("Cannot verify administrator access. Run supabase/schema.sql and add your Auth user to portfolio_admins. " + error.message);
    return data === true;
  }

  async function uploadMedia(file, folder) {
    if (!file) return null;
    if (file.size > MAX_FILE) throw new Error("The selected file is larger than 100 MB.");
    const allowed = /^(image\/(jpeg|png|webp|gif)|video\/(mp4|webm|quicktime))$/i;
    if (!allowed.test(file.type)) throw new Error("Supported formats: JPG, PNG, WEBP, GIF, MP4, WEBM and MOV.");
    const extension = (file.name.split(".").pop() || "file").toLowerCase().replace(/[^a-z0-9]/g, "");
    const cleanName = file.name.replace(/\.[^.]+$/, "").normalize("NFKD").replace(/[^a-zA-Z0-9_-]+/g, "-").slice(0, 40);
    const path = folder + "/" + crypto.randomUUID() + "-" + (cleanName || "upload") + "." + extension;
    const { error } = await db.storage.from(BUCKET).upload(path, file, {
      cacheControl: "31536000", upsert: false, contentType: file.type
    });
    if (error) throw error;
    const { data } = db.storage.from(BUCKET).getPublicUrl(path);
    return {
      path,
      url: data.publicUrl,
      type: file.type.startsWith("video/") ? "video" : "image"
    };
  }

  async function activateUser(user) {
    activeUser = user;
    try {
      if (!(await isAdmin())) {
        await db.auth.signOut();
        activeUser = null;
        showLogin();
        say("loginMessage", "This account is not an approved portfolio administrator. Grant its Auth user UUID in portfolio_admins.", true);
        return;
      }
      showDashboard();
      say("globalMessage", "Administrator session active.");
      await Promise.all([loadProfile(), loadProjects()]);
    } catch (error) {
      activeUser = null;
      await db.auth.signOut();
      showLogin();
      say("loginMessage", error.message || "Could not verify administrator access.", true);
    }
  }

  async function init() {
    if (!db) {
      showLogin();
      $("loginForm").querySelector("button[type=submit]").disabled = true;
      say("loginMessage", "Add your Supabase Project URL and public anon/publishable key in js/config.js before signing in.", true);
      return;
    }
    const { data, error } = await db.auth.getSession();
    if (error) say("loginMessage", error.message, true);
    if (data?.session?.user) await activateUser(data.session.user);
    else showLogin();
    const { data: listener } = db.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT" || !session?.user) {
        activeUser = null;
        showLogin();
      } else if (!activeUser || activeUser.id !== session.user.id) {
        queueMicrotask(() => activateUser(session.user));
      }
    });
    authSubscription = listener?.subscription;
  }

  $("loginForm")?.addEventListener("submit", async event => {
    event.preventDefault();
    if (!db) return;
    const button = event.currentTarget.querySelector("button[type=submit]");
    setBusy(button, true, "Signing in…");
    say("loginMessage", "");
    try {
      const { data, error } = await db.auth.signInWithPassword({
        email: $("email").value.trim(),
        password: $("password").value
      });
      if (error) throw error;
      await activateUser(data.user);
    } catch (error) {
      say("loginMessage", error.message || "Sign in failed.", true);
    } finally { setBusy(button, false); }
  });

  $("signOut")?.addEventListener("click", async () => {
    if (!db) return;
    const { error } = await db.auth.signOut();
    if (error) say("globalMessage", error.message, true);
    else {
      activeUser = null;
      showLogin();
      say("loginMessage", "You have signed out.");
    }
  });

  async function loadProfile() {
    const { data, error } = await db.from(PROFILE).select("*").eq("id", 1).maybeSingle();
    if (error) throw error;
    if (!data) return;
    $("displayName").value = data.display_name || "";
    $("tagline").value = data.tagline || "";
    $("contactEmail").value = data.contact_email || "";
    $("whatsappUrl").value = data.whatsapp_url || "";
    $("socialLinks").value = JSON.stringify(data.social_links || {}, null, 2);
  }

  $("profileForm")?.addEventListener("submit", async event => {
    event.preventDefault();
    const button = event.currentTarget.querySelector("button[type=submit]");
    setBusy(button, true, "Saving profile…");
    say("profileMessage", "");
    try {
      let socials;
      try { socials = JSON.parse($("socialLinks").value || "{}"); }
      catch { throw new Error("Social links must contain valid JSON."); }
      if (!socials || Array.isArray(socials) || typeof socials !== "object") {
        throw new Error("Social links must be a JSON object.");
      }
      const safeSocials = {};
      for (const [key, value] of Object.entries(socials)) {
        if (typeof value !== "string" || !value.trim()) continue;
        if (key.toLowerCase() === "email") {
          if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())) safeSocials[key] = value.trim();
        } else {
          const url = safeUrl(value.trim());
          if (url) safeSocials[key] = url;
        }
      }
      const payload = {
        id: 1,
        display_name: $("displayName").value.trim() || "IT HAWK_RW",
        tagline: $("tagline").value.trim() || "Creative Mind. Digital Builder.",
        contact_email: $("contactEmail").value.trim() || null,
        whatsapp_url: $("whatsappUrl").value.trim() ? safeUrl($("whatsappUrl").value.trim()) : null,
        social_links: safeSocials,
        updated_at: new Date().toISOString()
      };
      if ($("whatsappUrl").value.trim() && !payload.whatsapp_url) throw new Error("WhatsApp link must start with http:// or https://.");
      const photo = $("profilePhoto").files[0];
      if (photo) {
        const uploaded = await uploadMedia(photo, "profile");
        payload.profile_image_url = uploaded.url;
      }
      const { error } = await db.from(PROFILE).upsert(payload, { onConflict: "id" });
      if (error) throw error;
      $("profilePhoto").value = "";
      say("profileMessage", "Profile details saved successfully.");
    } catch (error) {
      say("profileMessage", error.message || "Could not save profile.", true);
    } finally { setBusy(button, false); }
  });

  function clearProjectForm() {
    $("projectForm").reset();
    $("projectId").value = "";
    $("projectPublished").checked = true;
    say("projectMessage", "");
  }
  $("resetProject")?.addEventListener("click", clearProjectForm);

  $("projectForm")?.addEventListener("submit", async event => {
    event.preventDefault();
    const button = event.currentTarget.querySelector("button[type=submit]");
    setBusy(button, true, "Saving project…");
    say("projectMessage", "");
    try {
      const title = $("projectTitle").value.trim();
      if (!title) throw new Error("Enter a project title.");
      const rawLink = $("projectUrl").value.trim();
      const projectUrl = rawLink ? safeUrl(rawLink) : null;
      if (rawLink && !projectUrl) throw new Error("Project link must be a valid http or https URL.");
      const payload = {
        title,
        category: $("projectCategory").value,
        description: $("projectDescription").value.trim(),
        project_url: projectUrl,
        published: $("projectPublished").checked,
        updated_at: new Date().toISOString()
      };
      const file = $("projectMedia").files[0];
      if (file) {
        const uploaded = await uploadMedia(file, "projects");
        payload.media_url = uploaded.url;
        payload.media_type = uploaded.type;
      }
      const id = $("projectId").value;
      const result = id
        ? await db.from(PROJECTS).update(payload).eq("id", id)
        : await db.from(PROJECTS).insert(payload);
      if (result.error) throw result.error;
      clearProjectForm();
      say("projectMessage", "Project saved successfully.");
      await loadProjects();
    } catch (error) {
      say("projectMessage", error.message || "Could not save project.", true);
    } finally { setBusy(button, false); }
  });

  async function loadProjects() {
    const host = $("adminProjects");
    host.textContent = "Loading projects…";
    const { data, error } = await db.from(PROJECTS).select("*").order("created_at", { ascending: false });
    if (error) {
      host.textContent = "Could not load projects: " + error.message;
      return;
    }
    projectRows = data || [];
    host.replaceChildren();
    if (!projectRows.length) {
      host.textContent = "No projects yet. Add your first project above.";
      return;
    }
    projectRows.forEach(project => {
      const row = document.createElement("article");
      row.className = "admin-project";
      const info = document.createElement("div");
      const title = document.createElement("h3");
      title.textContent = project.title;
      const details = document.createElement("p");
      details.textContent = (project.category || "Project") + " · " + (project.published ? "Published" : "Draft");
      info.append(title, details);
      const actions = document.createElement("div");
      actions.className = "admin-project-actions";
      const makeButton = (label, handler) => {
        const button = document.createElement("button");
        button.type = "button"; button.className = "secondary"; button.textContent = label;
        button.addEventListener("click", handler);
        return button;
      };
      actions.append(
        makeButton("Edit", () => editProject(project.id)),
        makeButton(project.published ? "Unpublish" : "Publish", () => setPublished(project.id, !project.published)),
        makeButton("Delete", () => deleteProject(project.id))
      );
      row.append(info, actions);
      host.append(row);
    });
  }

  function editProject(id) {
    const project = projectRows.find(item => item.id === id);
    if (!project) return;
    $("projectId").value = project.id;
    $("projectTitle").value = project.title || "";
    $("projectCategory").value = project.category || "websites";
    $("projectDescription").value = project.description || "";
    $("projectUrl").value = project.project_url || "";
    $("projectPublished").checked = !!project.published;
    $("projectMedia").value = "";
    say("projectMessage", "Editing project. Leave the file field empty to keep its current media.");
    $("projectForm").scrollIntoView({ behavior: "smooth", block: "center" });
  }

  async function setPublished(id, published) {
    const { error } = await db.from(PROJECTS).update({ published, updated_at: new Date().toISOString() }).eq("id", id);
    if (error) say("globalMessage", error.message, true);
    else await loadProjects();
  }

  async function deleteProject(id) {
    const project = projectRows.find(item => item.id === id);
    if (!project || !window.confirm("Delete “" + project.title + "”? The database record will be deleted. Uploaded media may remain in Storage.")) return;
    const { error } = await db.from(PROJECTS).delete().eq("id", id);
    if (error) say("globalMessage", error.message, true);
    else await loadProjects();
  }

  $("refreshProjects")?.addEventListener("click", () => loadProjects().catch(error => say("globalMessage", error.message, true)));
  window.addEventListener("beforeunload", () => authSubscription?.unsubscribe());
  init().catch(error => say("loginMessage", error.message || "Admin initialization failed.", true));
})();