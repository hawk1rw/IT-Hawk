(() => {
  const cfg = window.PORTFOLIO_CONFIG || {};
  const valid = cfg.supabaseUrl && cfg.supabaseAnonKey &&
    !cfg.supabaseUrl.startsWith("YOUR_") && !cfg.supabaseAnonKey.startsWith("YOUR_");
  if (!valid || !window.supabase?.createClient) {
    console.info("Portfolio is running in preview mode. Configure js/config.js to enable Supabase.");
    window.portfolioSupabase = null;
    return;
  }
  window.portfolioSupabase = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  });
})();
