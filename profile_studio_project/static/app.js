const $ = (s, root=document) => root.querySelector(s);
const $$ = (s, root=document) => [...root.querySelectorAll(s)];
const state = { profiles: [], editingId: null, deletingId: null, uploadedImage: "" };
const fallbackAvatar = name => (name || "?").trim().split(/\s+/).slice(0,2).map(x=>x[0]).join("").toUpperCase();
const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const safeUrl = value => {
  const v = String(value || "").trim();
  if (!v) return "";
  try { const u = new URL(v, location.origin); return ["http:","https:"].includes(u.protocol) ? u.href : ""; } catch { return ""; }
};
const imageSrc = value => {
  if (!value) return "";
  if (value.startsWith("/uploads/")) return value;
  return safeUrl(value);
};
async function api(url, options={}) {
  const response = await fetch(url, {headers: {"Content-Type":"application/json", ...(options.headers||{})}, ...options});
  const data = await response.json().catch(()=>({}));
  if (!response.ok) throw new Error(data.error || "Something went wrong. Please try again.");
  return data;
}
function toast(message, type="success") {
  const el=document.createElement("div"); el.className=`toast ${type==="error"?"error":""}`; el.textContent=message;
  $("#toastRegion").append(el); setTimeout(()=>el.remove(),3200);
}
function showPage(page) {
  $$(".page").forEach(p=>p.classList.toggle("active",p.id===`page-${page}`));
  $$(".nav-link[data-page]").forEach(b=>b.classList.toggle("active",b.dataset.page===page));
  $("#crumb").textContent=({dashboard:"Overview",profiles:"All profiles",create:state.editingId?"Edit profile":"Create profile",detail:"Profile details"})[page]||"Overview";
  $("#sidebar").classList.remove("open");
  if(page==="dashboard") renderDashboard();
  if(page==="profiles") renderProfiles();
  if(page==="create" && !state.editingId) updatePreview();
  window.scrollTo({top:0,behavior:"smooth"});
}
function avatarHTML(profile, cls="card-avatar") {
  const src=imageSrc(profile.image);
  return src ? `<img class="${cls}" src="${escapeHTML(src)}" alt="${escapeHTML(profile.name)}" onerror="this.outerHTML='<div class=&quot;${cls}&quot;>${escapeHTML(fallbackAvatar(profile.name))}</div>'">` : `<div class="${cls}">${escapeHTML(fallbackAvatar(profile.name))}</div>`;
}
function cardHTML(p) {
  const skills=(p.skills||[]).slice(0,3).map(s=>`<span class="skill-chip">${escapeHTML(s)}</span>`).join("");
  return `<article class="profile-card" style="--accent:${escapeHTML(p.accent||"#7567f8")}">
    <div class="card-cover"></div><div class="card-body">${avatarHTML(p)}
      <div class="card-name">${escapeHTML(p.name)}</div><div class="card-role">${escapeHTML(p.role||"Profile member")}</div>
      <p class="card-bio">${escapeHTML(p.bio||"No introduction added yet.")}</p><div class="skill-list">${skills}</div>
      <div class="card-foot"><span class="category-pill">${escapeHTML(p.category||"General")}</span><div class="card-actions">
      <button class="mini-action" title="View profile" data-action="view" data-id="${p.id}">↗</button><button class="mini-action" title="Edit profile" data-action="edit" data-id="${p.id}">✎</button><button class="mini-action" title="Delete profile" data-action="delete" data-id="${p.id}">×</button></div></div>
    </div></article>`;
}
function updateStats() {
  const p=state.profiles;
  $("#statTotal").textContent=p.length;
  $("#statCategories").textContent=new Set(p.map(x=>x.category||"General")).size;
  $("#statPhotos").textContent=p.filter(x=>x.image).length;
  $("#navCount").textContent=p.length;
}
function renderDashboard() {
  updateStats();
  const grid=$("#recentGrid"), recent=state.profiles.slice(0,3);
  grid.innerHTML=recent.map(cardHTML).join("");
  $("#dashboardEmpty").classList.toggle("show",pIsEmpty());
}
function pIsEmpty(){return state.profiles.length===0}
function renderProfiles() {
  const q=$("#searchInput").value.trim().toLowerCase(), cat=$("#categoryFilter").value;
  const filtered=state.profiles.filter(p=>{
    const hay=[p.name,p.role,p.bio,...(p.skills||[])].join(" ").toLowerCase();
    return (!q||hay.includes(q))&&(cat==="all"||p.category===cat);
  });
  $("#allGrid").innerHTML=filtered.map(cardHTML).join("");
  $("#profilesEmpty").classList.toggle("show",filtered.length===0);
  $("#resultCount").textContent=`${filtered.length} profile${filtered.length===1?"":"s"}`;
  const categories=[...new Set(state.profiles.map(p=>p.category||"General"))].sort();
  const old=$("#categoryFilter").value;
  $("#categoryFilter").innerHTML='<option value="all">All categories</option>'+categories.map(c=>`<option value="${escapeHTML(c)}">${escapeHTML(c)}</option>`).join("");
  $("#categoryFilter").value=categories.includes(old)?old:"all";
}
async function refresh() {
  state.profiles=await api("/api/profiles");
  updateStats(); renderDashboard(); renderProfiles();
}
function resetForm() {
  $("#profileForm").reset(); state.editingId=null; state.uploadedImage="";
  $("#formTitle").textContent="Create a profile"; $("#formEyebrow").textContent="MAKE IT PERSONAL"; $("#saveButton").innerHTML='Save profile <span>→</span>';
  $("#image").value=""; $("#bioCount").textContent="0"; $("#nameError").textContent="";
  updatePreview();
}
function formData() {
  const f=$("#profileForm");
  return {
    name:f.name.value.trim(), role:f.role.value.trim(), category:f.category.value,
    bio:f.bio.value.trim(), email:f.email.value.trim(), location:f.location.value.trim(),
    website:f.website.value.trim(), linkedin:f.linkedin.value.trim(), github:f.github.value.trim(),
    image:state.uploadedImage || f.image.value.trim(),
    skills:f.skills.value.split(",").map(s=>s.trim()).filter(Boolean),
    accent:$('input[name="accent"]:checked').value
  };
}
function updatePreview() {
  if(!$("#profileForm")) return;
  const p=formData(), src=imageSrc(p.image);
  $("#previewName").textContent=p.name||"Your name";
  $("#previewRole").textContent=p.role||"Your professional title";
  $("#previewBio").textContent=p.bio||"Your short introduction will appear here. Share a little about yourself.";
  $("#previewAvatar").innerHTML=src?`<img src="${escapeHTML(src)}" alt="Preview">`:escapeHTML(fallbackAvatar(p.name||"A"));
  $("#previewSkills").innerHTML=(p.skills.length?p.skills.slice(0,4).map(s=>`<span>${escapeHTML(s)}</span>`).join(""):"<span>Your skills</span>");
  $(".preview-cover").style.background=`linear-gradient(120deg,${p.accent},#c9c3ff)`;
  $(".preview-preview-footer span:first-child").textContent=p.email||"✉ hello@example.com";
}
async function editProfile(id) {
  try {
    const p=await api(`/api/profiles/${id}`); state.editingId=id; state.uploadedImage="";
    showPage("create");
    for(const key of ["name","role","category","bio","email","location","website","linkedin","github"]) $("#"+key).value=p[key]||"";
    $("#skills").value=(p.skills||[]).join(", "); $("#image").value=p.image||"";
    const color=$(`input[name="accent"][value="${p.accent}"]`); if(color) color.checked=true;
    $("#formTitle").textContent="Edit profile"; $("#formEyebrow").textContent="REFINE YOUR INTRODUCTION"; $("#saveButton").innerHTML='Update profile <span>→</span>';
    $("#bioCount").textContent=(p.bio||"").length; updatePreview();
  } catch(e){toast(e.message,"error")}
}
async function viewProfile(id) {
  try {
    const p=await api(`/api/profiles/${id}`);
    const links=[["Email",p.email?`mailto:${p.email}`:"",p.email],["Website",safeUrl(p.website),p.website],["LinkedIn",safeUrl(p.linkedin),p.linkedin],["GitHub",safeUrl(p.github),p.github]];
    $("#detailContent").innerHTML=`<article class="detail-card" style="--accent:${escapeHTML(p.accent||"#7567f8")}"><div class="detail-cover"></div><div class="detail-inner">
      ${avatarHTML(p,"detail-avatar")}<div class="detail-head"><div><h2>${escapeHTML(p.name)}</h2><div class="detail-role">${escapeHTML(p.role||"Profile member")} · ${escapeHTML(p.category||"General")}</div></div><div class="detail-actions"><button class="outline-button" data-action="download" data-id="${p.id}">⇩ Download card</button><button class="primary-button" data-action="edit" data-id="${p.id}">Edit profile ✎</button></div></div>
      <p class="detail-bio">${escapeHTML(p.bio||"No bio has been added yet.")}</p><div class="detail-meta">${p.location?`<span>⌖ ${escapeHTML(p.location)}</span>`:""}${p.email?`<span>✉ ${escapeHTML(p.email)}</span>`:""}</div>
      <div class="detail-section"><h3>Skills & expertise</h3><div class="detail-skills">${(p.skills||[]).length?p.skills.map(s=>`<span class="skill-chip">${escapeHTML(s)}</span>`).join(""):"<span class='category-pill'>No skills added</span>"}</div></div>
      <div class="detail-section"><h3>Find me online</h3><div class="detail-meta">${links.filter(x=>x[2]).map(x=>x[1]?`<a href="${escapeHTML(x[1])}" target="_blank" rel="noopener">${escapeHTML(x[0])} ↗</a>`:`<span>${escapeHTML(x[0])}: ${escapeHTML(x[2])}</span>`).join("")||"No links added yet."}</div></div>
    </div></article>`;
    showPage("detail");
  } catch(e){toast(e.message,"error")}
}
function downloadCard(id) {
  const p=state.profiles.find(x=>x.id===id); if(!p)return;
  const skills=(p.skills||[]).map(s=>`<span>${escapeHTML(s)}</span>`).join("");
  const html=`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${escapeHTML(p.name)} — Profile</title><style>*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f3f3fa;font-family:Arial,sans-serif;padding:25px}.card{width:min(430px,100%);background:white;border-radius:22px;overflow:hidden;box-shadow:0 20px 60px #25234b20;color:#25243a}.cover{height:130px;background:linear-gradient(120deg,${escapeHTML(p.accent)},#c9c3ff)}.body{padding:0 28px 28px}.avatar{width:88px;height:88px;object-fit:cover;border-radius:24px;border:6px solid white;margin-top:-44px;background:#eeeaff;display:grid;place-items:center;font-size:28px;font-weight:bold;color:#7567f8}.name{font-size:24px;font-weight:bold;margin-top:16px}.role{color:#777;margin-top:5px}.bio{color:#666;line-height:1.7;margin:18px 0}.skills{display:flex;gap:7px;flex-wrap:wrap}.skills span{background:#f0efff;color:#6e60e8;padding:7px 10px;border-radius:7px;font-size:12px}.meta{border-top:1px solid #eee;padding-top:15px;margin-top:20px;color:#777;font-size:12px}</style></head><body><article class="card"><div class="cover"></div><div class="body">${p.image?`<img class="avatar" src="${escapeHTML(imageSrc(p.image))}" alt="">`:`<div class="avatar">${escapeHTML(fallbackAvatar(p.name))}</div>`}<div class="name">${escapeHTML(p.name)}</div><div class="role">${escapeHTML(p.role||"")}</div><p class="bio">${escapeHTML(p.bio||"")}</p><div class="skills">${skills}</div><div class="meta">${escapeHTML([p.email,p.location].filter(Boolean).join(" · "))}</div></div></article></body></html>`;
  const blob=new Blob([html],{type:"text/html"}), url=URL.createObjectURL(blob), a=document.createElement("a");
  a.href=url; a.download=`${p.name.toLowerCase().replace(/[^a-z0-9]+/g,"-")}-profile.html`; a.click(); URL.revokeObjectURL(url);
}
function exportData() {
  const blob=new Blob([JSON.stringify(state.profiles,null,2)],{type:"application/json"});
  const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="profile-studio-backup.json";a.click();URL.revokeObjectURL(url);
}
function confirmDelete(id){state.deletingId=id;$("#confirmModal").classList.add("show")}
async function deleteProfile() {
  if(!state.deletingId)return;
  try {await api(`/api/profiles/${state.deletingId}`,{method:"DELETE"});$("#confirmModal").classList.remove("show");state.deletingId=null;await refresh();showPage("profiles");toast("Profile deleted successfully.");}
  catch(e){toast(e.message,"error")}
}
$$("[data-page]").forEach(b=>b.addEventListener("click",()=>{if(b.dataset.page==="create"&&!state.editingId)resetForm();showPage(b.dataset.page)}));
document.addEventListener("click",e=>{
  const b=e.target.closest("[data-action]");if(!b)return;
  const {action,id}=b.dataset;
  if(action==="view")viewProfile(id);if(action==="edit")editProfile(id);if(action==="delete")confirmDelete(id);if(action==="download")downloadCard(id);
});
$("#profileForm").addEventListener("input",e=>{if(e.target.name==="bio")$("#bioCount").textContent=e.target.value.length;updatePreview()});
$("#profileForm").addEventListener("change",updatePreview);
$("#profileForm").addEventListener("submit",async e=>{
  e.preventDefault();const p=formData();$("#nameError").textContent="";
  if(!p.name){$("#nameError").textContent="Please enter a name.";return}
  const button=$("#saveButton");button.disabled=true;button.textContent="Saving...";
  try {
    const saved=await api(state.editingId?`/api/profiles/${state.editingId}`:"/api/profiles",{method:state.editingId?"PUT":"POST",body:JSON.stringify(p)});
    await refresh();resetForm();showPage("profiles");toast(state.editingId?"Profile updated.":"Profile created successfully.");
  } catch(err){toast(err.message,"error")}
  finally{button.disabled=false;button.innerHTML='Save profile <span>→</span>'}
});
$("#imageFile").addEventListener("change",async e=>{
  const file=e.target.files[0];if(!file)return;
  if(file.size>5*1024*1024){toast("Image must be smaller than 5 MB.","error");e.target.value="";return}
  const data=new FormData();data.append("image",file);
  try {const res=await fetch("/api/upload",{method:"POST",body:data});const out=await res.json();if(!res.ok)throw new Error(out.error);state.uploadedImage=out.url;$("#image").value="";updatePreview();toast("Photo uploaded.");}
  catch(err){toast(err.message,"error")}
});
$("#resetForm").addEventListener("click",resetForm);
$("#searchInput").addEventListener("input",renderProfiles);
$("#categoryFilter").addEventListener("change",renderProfiles);
$("#exportAll").addEventListener("click",exportData);
$("#themeToggle").addEventListener("click",()=>document.body.classList.toggle("dark"));
$("#topTheme").addEventListener("click",()=>document.body.classList.toggle("dark"));
$("#mobileMenu").addEventListener("click",()=>$("#sidebar").classList.toggle("open"));
$("#cancelDelete").addEventListener("click",()=>$("#confirmModal").classList.remove("show"));
$("#confirmDelete").addEventListener("click",deleteProfile);
$("#confirmModal").addEventListener("click",e=>{if(e.target.id==="confirmModal")$("#confirmModal").classList.remove("show")});
(async()=>{try{await refresh()}catch(e){toast("Could not connect to the backend. Start the Flask server and refresh.","error")}})();
