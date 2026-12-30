const CWS_URL="https://bqyjqsweuybhktznftpi.supabase.co";
const CWS_KEY="sb_publishable_BJtcd_AAzLwznixndZnjnA_v3YOXvvi";
window.CWS_DB=window.supabase.createClient(CWS_URL,CWS_KEY);
const db=window.CWS_DB;
const el=id=>document.getElementById(id);
let currentUser=null,sites=[],sections=[],selectedSite=null;
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function notice(msg,type="info"){el("notice").textContent=msg;el("notice").className="notice "+type;}
function keyLabel(k){return String(k).replace(/[_-]+/g," ").replace(/\b\w/g,c=>c.toUpperCase());}
const FIELD_SCHEMAS={
 homepage:[["hero_title","Hero Title"],["hero_subtitle","Hero Subtitle"],["hero_description","Hero Description"],["hero_image","Hero Image"],["header_phone","Header Phone"],["header_email","Header Email"],["cta_button_text","Main Button Text"],["cta_button_url","Main Button URL"]],
 about:[["title","About Title"],["subtitle","Subtitle"],["heading_2","Section Heading"],["description","About Description"],["description_2","Additional Description"],["image_url","About Image"],["button_text","Button Text"],["button_url","Button URL"]],
 contact:[["title","Contact Title"],["subtitle","Subtitle"],["description","Contact Introduction"],["email","Email Address"],["phone","Phone Number"],["address","Office Address"],["map_url","Google Maps URL"],["button_text","Button Text"],["button_url","Button URL"]],
 services:[["title","Services Title"],["subtitle","Subtitle"],["description","Services Introduction"],["heading_2","Section Heading"],["description_2","Additional Details"],["image_url","Services Image"]],
 gallery:[["title","Gallery Title"],["subtitle","Subtitle"],["description","Gallery Introduction"]],
 blog:[["title","Blog Page Title"],["subtitle","Subtitle"],["description","Blog Introduction"]],
 product:[["title","Product Title"],["subtitle","Product Subtitle"],["description","Product Description"],["description_2","Additional Details"],["image_url","Product Image"],["button_text","Button Text"],["button_url","Button URL"]],
};
const PRODUCT_SECTIONS=new Set(["banana-ripening","cold-storage","commercial-freezer","humidifier","mortuary-cabinet","refrigeration-units","water-cooling"]);
const BLOG_SECTIONS=new Set(["blog-choose-right-cold-storage","blog-climate-control-mastery","blog-efficiency-unveiled","blog-preserving-perfection","blog-refrigeration-components","blog-water-cooling-innovation"]);
function schemaFor(key){
 if(key==="homepage")return FIELD_SCHEMAS.homepage;
 if(key==="about")return FIELD_SCHEMAS.about;
 if(key==="contact")return FIELD_SCHEMAS.contact;
 if(key==="services")return FIELD_SCHEMAS.services;
 if(key==="gallery")return FIELD_SCHEMAS.gallery;
 if(key==="blog"||BLOG_SECTIONS.has(key))return key==="blog"?FIELD_SCHEMAS.blog:[["title","Article Title"],["subtitle","Article Subtitle"],["description","Article Summary"],["description_2","Full Article Content"],["image_url","Featured Image"]];
 if(PRODUCT_SECTIONS.has(key))return FIELD_SCHEMAS.product;
 return [["title","Page Title"],["subtitle","Subtitle"],["heading_2","Section Heading"],["description","Page Description"],["description_2","Additional Details"],["image_url","Page Image"],["button_text","Button Text"],["button_url","Button URL"],["phone","Phone Number"],["email","Email Address"],["address","Address"],["footer_description","Footer Description"]];
}
let visualBaseUrl="";
function getVisualUrl(){
 const raw=String(selectedSite?.domain||"").trim();
 if(raw){try{const u=new URL((raw.startsWith("https://")||raw.startsWith("http://"))?raw:"https://"+raw);return u.href.endsWith("/")?u.href:u.href+"/";}catch(e){}}
 if((selectedSite?.site_name||"").toLowerCase().includes("pinnacle"))return "https://chauhan504-oss.github.io/PINNACLE-COMPANY/";
 return "";
}
function loadVisualPage(){
 const frame=el("visual-frame"),wrap=el("visual-frame-wrap"),hint=el("visual-hint");
 if(!frame)return;
 const base=getVisualUrl();
 if(!base){frame.removeAttribute("src");wrap.classList.remove("loading");hint.textContent="This website does not have a valid public URL in its site settings yet.";return;}
 visualBaseUrl=base;
 const page=el("visual-page")?.value||"";
 frame.src=new URL(page,base).href;
 wrap.classList.add("loading");
 hint.textContent="Loading website preview…";
}
function connectVisualFrame(){
 const frame=el("visual-frame");if(!frame)return;
 frame.addEventListener("load",()=>{
  const wrap=el("visual-frame-wrap"),hint=el("visual-hint");
  wrap.classList.remove("loading");
  try{
   const doc=frame.contentDocument;
   if(!doc)throw new Error("Preview document unavailable");
   doc.addEventListener("click",event=>{
    const target=event.target.closest("[data-cws-section][data-cws-field]");
    if(!target)return;
    event.preventDefault();event.stopPropagation();
    const sectionKey=target.getAttribute("data-cws-section"),fieldKey=target.getAttribute("data-cws-field");
    const section=sections.find(s=>s.section_key===sectionKey);
    if(!section){hint.textContent="This element is marked for editing, but its section (“"+sectionKey+"”) has not been added to this site's content records.";return;}
    const card=el("sections").querySelector('[data-section-id="'+CSS.escape(section.id)+'"]');
    let input=card?.querySelector('[data-field="'+CSS.escape(fieldKey)+'"]');
    if(!input){hint.textContent="The selected field (“"+fieldKey+"”) is not in the editor form yet. Add it as a custom field in the "+sectionKey+" section.";return;}
    el("sections").querySelectorAll(".section.open").forEach(node=>node.classList.remove("open"));
    card.classList.add("open");
    input.scrollIntoView({behavior:"smooth",block:"center"});input.focus();
    hint.textContent="Selected: "+sectionKey+" → "+fieldKey+". Edit the field below; save or publish to keep the change.";
    doc.querySelectorAll("[data-cws-section][data-cws-field]").forEach(node=>{node.style.outline="";node.style.outlineOffset="";});
    target.style.outline="3px solid #d4af37";target.style.outlineOffset="3px";
   },true);
   hint.textContent="Preview ready. Click a marked editable element to select its field below.";
  }catch(error){
   hint.textContent="Preview loaded, but click-to-edit is unavailable for this URL because the browser blocks cross-origin access. Use the editor fields below.";
  }
 });
}
function renderPreview(){
 const box=el("preview"); if(!sections.length){box.innerHTML="<h4>Your content preview</h4><p>Add a section and fields to see your changes here.</p>";return;}
 box.innerHTML=sections.map(s=>{const d=s.draft_content||{};const vals=Object.entries(d).filter(([k,v])=>typeof v==="string" && v.trim() && !/(image|photo|logo|banner)/i.test(k)).slice(0,2);return '<div style="padding:8px 0;border-bottom:1px solid #e7ebf2"><h4>'+esc(keyLabel(s.section_key))+'</h4>'+vals.map(([k,v])=>'<p><b>'+esc(keyLabel(k))+':</b> '+esc(v)+'</p>').join("")+'</div>';}).join("");
}
function renderSections(){
 const host=el("sections");el("section-count").textContent=sections.length+" section"+(sections.length===1?"":"s");
 if(!sections.length){host.innerHTML='<div class="empty"><b>No content sections yet.</b>Use “Add Section” to start adding editable content for this website.</div>';renderPreview();return;}
 host.innerHTML=sections.map((s,i)=>{
  const schema=schemaFor(s.section_key);
  const existing=s.draft_content||{};
  const ordered=[...schema.map(([key,label])=>({key,label})),...Object.keys(existing).filter(key=>!schema.some(([known])=>known===key)).map(key=>({key,label:keyLabel(key)}))];
  const fields=ordered.map(({key,label})=>{
   const v=existing[key]??"";
   const isImage=/(image|photo|logo|banner)/i.test(key);
   const long=String(v).length>110||/(description|content|body|paragraph|summary)/i.test(key);
   const control=long?'<textarea data-field="'+esc(key)+'" placeholder="Enter '+esc(label.toLowerCase())+'">'+esc(v)+'</textarea>':'<input data-field="'+esc(key)+'" value="'+esc(v)+'" placeholder="Enter '+esc(label.toLowerCase())+'">';
   const upload=isImage?'<div class="image-tools"><input type="file" accept="image/jpeg,image/png,image/webp,image/gif" data-upload="'+esc(key)+'"><span class="muted">JPG, PNG, WEBP or GIF · max 8 MB</span></div>'+(v?'<img class="image-preview" src="'+esc(v)+'" alt="Content image preview">':""):"";
   return '<div class="field"><label>'+esc(label)+'</label><div>'+control+upload+'</div></div>';
  }).join("");
  return '<article class="section" data-section-id="'+esc(s.id)+'"><div class="section-top"><div><div class="section-title">'+esc(keyLabel(s.section_key))+'</div><div class="section-key">'+esc(s.section_key)+'</div></div><div class="section-tools"><button class="mini" data-add-field="'+i+'">＋ CUSTOM FIELD</button><button class="mini danger" data-delete-section="'+i+'">DELETE</button></div></div><div class="fields">'+fields+'</div></article>';
 }).join("");
 host.querySelectorAll(".section-top").forEach(top=>top.addEventListener("click",event=>{if(event.target.closest("button"))return;const card=top.closest(".section");const wasOpen=card.classList.contains("open");host.querySelectorAll(".section.open").forEach(node=>node.classList.remove("open"));if(!wasOpen)card.classList.add("open");}));
 host.querySelectorAll("[data-field]").forEach(input=>input.addEventListener("input",()=>{const card=input.closest("[data-section-id]");const s=sections.find(x=>x.id===card.dataset.sectionId);if(s){s.draft_content[input.dataset.field]=input.value;renderPreview();el("draft-status").textContent="UNSAVED CHANGES";}}));
 host.querySelectorAll("[data-upload]").forEach(input=>input.addEventListener("change",()=>uploadImage(input)));
 host.querySelectorAll("[data-add-field]").forEach(btn=>btn.addEventListener("click",()=>addField(Number(btn.dataset.addField))));
 host.querySelectorAll("[data-delete-section]").forEach(btn=>btn.addEventListener("click",()=>deleteSection(Number(btn.dataset.deleteSection))));
 renderPreview();
}
async function loadSite(){
 selectedSite=sites.find(s=>s.id===el("site-select").value)||null;
 if(!selectedSite){sections=[];renderSections();return;}
 el("sections").innerHTML='<div class="empty">Loading content…</div>';
 const {data,error}=await db.from("site_content").select("id,site_id,section_key,draft_content,published_content,updated_at").eq("site_id",selectedSite.id).order("section_key");
 if(error){notice("Could not load website content: "+error.message,"error");return;}
 sections=(data||[]).map(s=>({...s,draft_content:s.draft_content||{}}));
 renderSections();el("draft-status").textContent="DRAFT MODE";loadVisualPage();
}
async function addSection(){
 if(!selectedSite){notice("Select a website first.","error");return;}
 const raw=prompt("Section name (example: homepage, about, services):");if(!raw)return;
 let key=raw.trim().toLowerCase().replace(/[^a-z0-9_-]+/g,"-").replace(/^-|-$/g,"");
 if(key==="home")key="homepage";
 if(!key){notice("Please enter a valid section name.","error");return;}
 if(sections.some(s=>s.section_key===key)){notice("That section already exists.","error");return;}
 const pageFields={title:"",subtitle:"",description:"",heading_2:"",description_2:"",image_url:"",button_text:"",button_url:"",phone:"",email:"",address:"",footer_description:""};
 const defaults=["homepage","about","services","gallery","blog","contact","cold-storage","banana-ripening","water-cooling","humidifier","refrigeration-units","mortuary-cabinet","commercial-freezer","blog-choose-right-cold-storage","blog-climate-control-mastery","blog-efficiency-unveiled","blog-preserving-perfection","blog-refrigeration-components","blog-water-cooling-innovation"];
 const draft=defaults.includes(key)?pageFields:{title:"",description:""};
 const {data,error}=await db.from("site_content").insert({site_id:selectedSite.id,section_key:key,draft_content:draft}).select("id,site_id,section_key,draft_content,published_content,updated_at").single();
 if(error){notice("Could not add section: "+error.message,"error");return;}
 sections.push(data);renderSections();notice("Section added. Add your text and save the draft.","success");
}
function addField(index){
 const s=sections[index];if(!s)return;
 const raw=prompt("Field name (example: title, description, hero_image):");if(!raw)return;
 const key=raw.trim().toLowerCase().replace(/[^a-z0-9_-]+/g,"_");
 if(!key){notice("Enter a valid field name.","error");return;}
 if(Object.prototype.hasOwnProperty.call(s.draft_content,key)){notice("That field already exists.","error");return;}
 s.draft_content[key]="";renderSections();el("draft-status").textContent="UNSAVED CHANGES";
}
async function deleteSection(index){
 const s=sections[index];if(!s||!confirm("Delete the section “"+s.section_key+"”? This cannot be undone."))return;
 const {error}=await db.from("site_content").delete().eq("id",s.id);
 if(error){notice("Could not delete section: "+error.message,"error");return;}
 sections=sections.filter(x=>x.id!==s.id);renderSections();notice("Section deleted.","success");
}
async function uploadImage(input){
 const file=input.files?.[0];if(!file)return;
 if(file.size>8*1024*1024){notice("Image is larger than 8 MB. Please choose a smaller file.","error");input.value="";return;}
 if(!["image/jpeg","image/png","image/webp","image/gif"].includes(file.type)){notice("Choose a JPG, PNG, WEBP or GIF image.","error");input.value="";return;}
 const card=input.closest("[data-section-id]");const s=sections.find(x=>x.id===card.dataset.sectionId);if(!s)return;
 const ext=file.name.split(".").pop().toLowerCase().replace(/[^a-z0-9]/g,"")||"jpg";
 const path=currentUser.id+"/"+selectedSite.id+"/"+s.section_key+"/"+input.dataset.upload+"-"+Date.now()+"."+ext;
 input.disabled=true;notice("Uploading image…","info");
 const {data,error}=await db.storage.from("cws-site-media").upload(path,file,{upsert:true,contentType:file.type});
 input.disabled=false;
 if(error){notice("Image upload failed: "+error.message,"error");return;}
 const {data:pub}=db.storage.from("cws-site-media").getPublicUrl(data.path);
 s.draft_content[input.dataset.upload]=pub.publicUrl;renderSections();el("draft-status").textContent="UNSAVED CHANGES";notice("Image uploaded. Save Draft to keep the image in this section.","success");
}
async function saveAll(publish=false){
 if(!selectedSite){notice("Select a website first.","error");return;}
 if(!sections.length){notice("Add at least one content section before saving or publishing.","error");return;}
 const save=el("save-all"),pub=el("publish-all"),add=el("add-section");
 save.disabled=true;pub.disabled=true;add.disabled=true;
 el("sections").querySelectorAll("input,textarea,button").forEach(node=>node.disabled=true);
 const snapshots=sections.map(s=>({id:s.id,section_key:s.section_key,draft_content:JSON.parse(JSON.stringify(s.draft_content||{}))}));
 let completed=0;
 try{
  for(const snapshot of snapshots){
   const payload={draft_content:snapshot.draft_content,updated_by:currentUser.id};
   if(publish)payload.published_content=snapshot.draft_content;
   const {data,error}=await db.from("site_content").update(payload)
    .eq("id",snapshot.id).eq("site_id",selectedSite.id)
    .select("id,draft_content,published_content,updated_at").single();
   if(error)throw new Error("Section “"+snapshot.section_key+"”: "+error.message);
   const live=sections.find(s=>s.id===snapshot.id);
   if(live)Object.assign(live,data);
   completed++;
  }
  const {error:logError}=await db.from("activity_logs").insert({
   site_id:selectedSite.id,actor_id:currentUser.id,
   action:publish?"publish_content":"save_draft",
   entity_type:"website_content",
   details:{section_count:completed}
  });
  el("draft-status").textContent=publish?"PUBLISHED":"DRAFT SAVED";
  notice(publish
   ?"All "+completed+" section(s) published. The connected website will display the new content when its page loads."
   :"All "+completed+" section(s) saved as draft. Publish when you are ready."
   ,"success");
  if(logError)console.warn("CWS activity log could not be saved:",logError.message);
 }catch(error){
  const detail=completed
   ?completed+" section(s) were saved before the error. Review the sections and try again. "
   :"";
  notice(detail+"Could not "+(publish?"publish":"save")+" all content: "+(error.message||"Unknown error"),"error");
  el("draft-status").textContent=completed?"PARTIAL SAVE":"UNSAVED CHANGES";
 }
 finally{
  save.disabled=false;pub.disabled=false;add.disabled=false;
  el("sections").querySelectorAll("input,textarea,button").forEach(node=>node.disabled=false);
 }
}
async function init(){
 const {data:{session},error}=await db.auth.getSession();
 if(error||!session){window.location.replace("client-portal.html");return;}
 if(session.user.app_metadata?.role==="cws_admin"){window.location.replace("master-admin.html");return;}
 currentUser=session.user;el("user-email").textContent=currentUser.email||"";
 const {data,error:siteError}=await db.from("client_sites").select("id,site_name,domain,status").order("created_at",{ascending:false});
 if(siteError){notice("Could not load your websites: "+siteError.message,"error");return;}
 sites=(data||[]).filter(s=>s.status==="active");
 el("site-select").innerHTML=sites.length?sites.map(s=>'<option value="'+esc(s.id)+'">'+esc(s.site_name)+(s.domain?" · "+esc(s.domain):"")+'</option>').join(""):'<option value="">No active website assigned</option>';
 if(!sites.length){el("sections").innerHTML='<div class="empty"><b>No active website assigned.</b>Please contact Chauhan Web Solutions to connect a website to your account.</div>';return;}
 const requested=new URLSearchParams(location.search).get("id");
 if(requested&&sites.some(s=>s.id===requested))el("site-select").value=requested;
 await loadSite();
 window.dispatchEvent(new Event("cws-sites-ready"));
}
el("site-select").addEventListener("change",loadSite);
connectVisualFrame();
el("visual-page")?.addEventListener("change",loadVisualPage);
el("visual-refresh")?.addEventListener("click",loadVisualPage);
el("visual-open")?.addEventListener("click",()=>{const base=getVisualUrl();if(base)window.open(new URL(el("visual-page")?.value||"",base).href,"_blank","noopener");});
el("add-section").addEventListener("click",addSection);
el("save-all").addEventListener("click",()=>saveAll(false));
el("publish-all").addEventListener("click",()=>{if(confirm("Publish all saved sections for "+(selectedSite?.site_name||"this website")+"?"))saveAll(true);});
el("logout").addEventListener("click",async()=>{await db.auth.signOut();window.location.replace("client-portal.html");});
db.auth.onAuthStateChange((event,session)=>{if(event==="SIGNED_OUT"||!session)window.location.replace("client-portal.html");});
init();
