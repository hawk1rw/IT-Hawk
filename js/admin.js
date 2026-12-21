(() => {
  const $ = id => document.getElementById(id);
  const cfg = window.PORTFOLIO_CONFIG || {};
  const configured = cfg.supabaseUrl && cfg.supabaseAnonKey && !cfg.supabaseUrl.startsWith("YOUR_") && !cfg.supabaseAnonKey.startsWith("YOUR_");
  const client = configured && window.supabase?.createClient ? window.supabase.createClient(cfg.supabaseUrl,cfg.supabaseAnonKey) : null;
  const loginPanel=$("loginPanel"), dashboard=$("dashboard"), signOut=$("signOut");
  const say=(id,msg)=>{const el=$(id);if(el)el.textContent=msg};
  if(!client){say("loginMessage","Configure the Supabase URL and anon/publishable key in js/config.js first.");$("loginForm").querySelector("button").disabled=true;return;}
  const bucket=cfg.storageBucket||"portfolio-media", table=cfg.projectsTable||"portfolio_projects";
  let projects=[];
  const safeUrl=value=>{try{const u=new URL(value);return ["https:","http:"].includes(u.protocol)?u.href:null}catch{return null}};
  async function isAdmin(user){
    if(!user)return false;
    const {data,error}=await client.rpc("is_portfolio_admin");
    return !error && data===true;
  }
  async function showSession(session){
    if(!session){loginPanel.hidden=false;dashboard.hidden=true;signOut.hidden=true;return;}
    const allowed=await isAdmin(session.user);
    if(!allowed){loginPanel.hidden=false;dashboard.hidden=true;signOut.hidden=false;say("loginMessage","This account has not been granted portfolio administrator access. Sign out and use an approved administrator account.");return;}
    loginPanel.hidden=true;dashboard.hidden=false;signOut.hidden=false;
    await Promise.all([loadProfile(),loadProjects()]);
  }
  $("loginForm").addEventListener("submit",async e=>{
    e.preventDefault();const button=e.submitter;button.disabled=true;say("loginMessage","Signing in…");
    const {data,error}=await client.auth.signInWithPassword({email:$("email").value.trim(),password:$("password").value});
    button.disabled=false;if(error){say("loginMessage",error.message);return;}await showSession(data.session);
  });
  signOut.addEventListener("click",async()=>{await client.auth.signOut();await showSession(null);});
  client.auth.onAuthStateChange((_event,session)=>{showSession(session);});

  async function loadProfile(){
    const {data,error}=await client.from(cfg.profileTable||"portfolio_profile").select("*").eq("id",1).maybeSingle();
    if(error){say("profileMessage",error.message);return;}if(!data)return;
    $("displayName").value=data.display_name||"";$("tagline").value=data.tagline||"";
    $("contactEmail").value=data.contact_email||"";$("whatsappUrl").value=data.whatsapp_url||"";
    $("socialLinks").value=JSON.stringify(data.social_links||{},null,2);
  }
  async function upload(file,path){
    const {error}=await client.storage.from(bucket).upload(path,file,{upsert:true,contentType:file.type});
    if(error)throw error;
    const {data}=client.storage.from(bucket).getPublicUrl(path);return data.publicUrl;
  }
  $("profileForm").addEventListener("submit",async e=>{
    e.preventDefault();say("profileMessage","Saving…");
    try{
      let imageUrl;
      const file=$("profilePhoto").files[0];
      if(file){if(!file.type.startsWith("image/"))throw Error("Choose an image file.");imageUrl=await upload(file,"profile/"+Date.now()+"-"+file.name.replace(/[^a-zA-Z0-9._-]/g,"_"));}
      let socials=JSON.parse($("socialLinks").value||"{}");
      if(!socials||typeof socials!=="object"||Array.isArray(socials))throw Error("Social links must be a JSON object.");
      for(const [key,value] of Object.entries(socials)){if(typeof value!=="string"||!safeUrl(value))throw Error("Invalid URL for social link: "+key);}
      const payload={id:1,display_name:$("displayName").value.trim(),tagline:$("tagline").value.trim(),contact_email:$("contactEmail").value.trim()||null,whatsapp_url:$("whatsappUrl").value.trim()||null,social_links:socials,updated_at:new Date().toISOString()};
      if(imageUrl)payload.profile_image_url=imageUrl;
      const {error}=await client.from(cfg.profileTable||"portfolio_profile").upsert(payload);if(error)throw error;
      say("profileMessage","Profile saved.");
    }catch(err){say("profileMessage",err.message||"Could not save profile.");}
  });
  function resetForm(){$("projectForm").reset();$("projectId").value="";$("projectPublished").checked=true;}
  $("resetProject").addEventListener("click",resetForm);
  $("projectForm").addEventListener("submit",async e=>{
    e.preventDefault();const button=e.submitter;button.disabled=true;say("projectMessage","Saving project…");
    try{
      const title=$("projectTitle").value.trim();if(!title)throw Error("Project title is required.");
      const projectUrl=$("projectUrl").value.trim();if(projectUrl&&!safeUrl(projectUrl))throw Error("Project link must be a valid http(s) URL.");
      const file=$("projectMedia").files[0];let mediaUrl=null,mediaType=null;
      if(file){
        if(!(file.type.startsWith("image/")||["video/mp4","video/webm","video/quicktime"].includes(file.type)))throw Error("Choose an image or supported video file.");
        if(file.size>100*1024*1024)throw Error("Media file must be smaller than 100 MB.");
        mediaType=file.type.startsWith("video/")?"video":"image";
        mediaUrl=await upload(file,"projects/"+Date.now()+"-"+file.name.replace(/[^a-zA-Z0-9._-]/g,"_"));
      }
      const payload={title,category:$("projectCategory").value,description:$("projectDescription").value.trim(),project_url:projectUrl||null,published:$("projectPublished").checked,updated_at:new Date().toISOString()};
      if(mediaUrl){payload.media_url=mediaUrl;payload.media_type=mediaType;}
      const projectId=$("projectId").value;
      const result=projectId?await client.from(table).update(payload).eq("id",projectId):await client.from(table).insert(payload);
      if(result.error)throw result.error;
      say("projectMessage","Project saved successfully.");resetForm();await loadProjects();window.portfolioProjects?.reload();
    }catch(err){say("projectMessage",err.message||"Could not save project.");}
    finally{button.disabled=false;}
  });
  async function loadProjects(){
    const {data,error}=await client.from(table).select("*").order("created_at",{ascending:false});
    if(error){$("adminProjects").textContent="Could not load projects: "+error.message;return;}
    projects=data||[];const root=$("adminProjects");
    if(!projects.length){root.textContent="No projects have been added yet.";return;}
    root.innerHTML=projects.map(p=>'<article class="admin-project"><div><h3></h3><p></p></div><div class="admin-project-actions"><button class="secondary edit">Edit</button><button class="secondary visibility"></button><button class="secondary delete">Delete</button></div></article>').join("");
    [...root.children].forEach((el,i)=>{
      const p=projects[i];el.querySelector("h3").textContent=p.title;el.querySelector("p").textContent=(p.category||"Project")+" · "+(p.published?"Published":"Draft");
      el.querySelector(".visibility").textContent=p.published?"Unpublish":"Publish";
      el.querySelector(".edit").addEventListener("click",()=>{ $("projectId").value=p.id;$("projectTitle").value=p.title;$("projectCategory").value=p.category||"websites";$("projectDescription").value=p.description||"";$("projectUrl").value=p.project_url||"";$("projectPublished").checked=!!p.published;window.scrollTo({top:$("projectForm").offsetTop,behavior:"smooth"}); });
      el.querySelector(".visibility").addEventListener("click",async()=>{const {error}=await client.from(table).update({published:!p.published}).eq("id",p.id);if(error)alert(error.message);else{await loadProjects();window.portfolioProjects?.reload();}});
      el.querySelector(".delete").addEventListener("click",async()=>{if(!confirm("Delete this project record? Uploaded files in Storage are not automatically deleted."))return;const {error}=await client.from(table).delete().eq("id",p.id);if(error)alert(error.message);else{await loadProjects();window.portfolioProjects?.reload();}});
    });
  }
  $("refreshProjects").addEventListener("click",loadProjects);
  client.auth.getSession().then(({data})=>showSession(data.session));
})();
