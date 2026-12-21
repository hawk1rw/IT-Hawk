/* IT HAWK_RW — public site configuration
   Only browser-safe values belong here.
   Replace the two Supabase placeholders with Project URL + anon/publishable key.
   NEVER add a service_role key, database password, or private API secret.
*/
(() => {
  const config = {
    // Supabase Dashboard → Project Settings → API
    supabaseUrl: "YOUR_SUPABASE_PROJECT_URL",
    supabaseAnonKey: "YOUR_SUPABASE_ANON_OR_PUBLISHABLE_KEY",

    // These names must match the tables and Storage bucket you create in Supabase.
    projectsTable: "portfolio_projects",
    profileTable: "portfolio_profile",
    storageBucket: "portfolio-media",

    // Public pages and feature switches.
    adminPage: "admin.html",
    enableProjectVideos: true,
    enablePublicProfile: true,

    // Social/contact links are intentionally blank until you supply real details.
    // Profile data saved in Supabase can override these later.
    socialLinks: {
      whatsapp: "",
      facebook: "",
      instagram: "",
      tiktok: "",
      linkedin: "",
      github: "",
      email: ""
    }
  };

  // Freeze nested settings too, so scripts cannot accidentally mutate them.
  Object.freeze(config.socialLinks);
  window.PORTFOLIO_CONFIG = Object.freeze(config);
})();