/* CWS Blog, Products & Gallery manager */
(() => {
  const db = window.CWS_DB;
  if (!db) return;
  const $ = (id) => document.getElementById(id);
  const host = $("cms-items");
  if (!host) return;
  let user = null, activeType = "blog", items = [], editingId = null, uploadedImage = "";
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const slugify = (v) => String(v || "").toLowerCase().trim().normalize("NFKD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,90);
  const selectedSite = () => $("site-select").value;
  const setNotice = (message, type="info") => {
    const node=$("cms-notice"); node.textContent=message; node.className="notice "+type;
  };
  const typeLabel = t => t==="blog"?"Blog posts":t==="product"?"Products":"Gallery photos";
  function setType(type) {
    activeType=type; editingId=null; uploadedImage=""; $("cms-slug").dataset.touched="";
    document.querySelectorAll("[data-cms-tab]").forEach(b=>b.classList.toggle("active",b.dataset.cmsTab===type));
    $("cms-type-label").textContent=typeLabel(type);
    $("cms-price-row").hidden=type!=="product";
    $("cms-body-row").hidden=type==="gallery";
    $("cms-form-title").textContent="Add "+(type==="blog"?"blog post":type==="product"?"product":"gallery photo");
    $("cms-save").textContent="SAVE ITEM";
    $("cms-form").reset(); $("cms-image-preview").hidden=true;
    loadItems();
  }
  function renderItems() {
    if(!items.length){host.innerHTML='<div class="empty"><b>No '+esc(typeLabel(activeType).toLowerCase())+' yet.</b>Add your first item using the form.</div>';return;}
    host.innerHTML=items.map(item=>'<article class="cms-item"><div class="cms-thumb">'+(item.image_url?'<img src="'+esc(item.image_url)+'" alt="">':'<span>IMAGE</span>')+'</div><div class="cms-item-main"><div class="cms-item-meta"><span class="cms-status '+esc(item.status)+'">'+esc(item.status.toUpperCase())+'</span>'+(item.price!==null&&item.price!==""?'<span class="cms-price">NPR '+Number(item.price).toLocaleString("en-IN")+'</span>':"")+'</div><h4>'+esc(item.title)+'</h4><p>'+esc(item.summary||"No summary added.")+'</p><small>'+esc(item.slug)+'</small></div><div class="cms-item-actions"><button type="button" class="mini" data-edit="'+esc(item.id)+'">EDIT</button><button type="button" class="mini danger" data-delete="'+esc(item.id)+'">DELETE</button></div></article>').join("");
    host.querySelectorAll("[data-edit]").forEach(b=>b.addEventListener("click",()=>editItem(b.dataset.edit)));
    host.querySelectorAll("[data-delete]").forEach(b=>b.addEventListener("click",()=>deleteItem(b.dataset.delete)));
  }
  async function loadItems() {
    if(!selectedSite()){items=[];renderItems();return;}
    host.innerHTML='<div class="empty">Loading '+esc(typeLabel(activeType).toLowerCase())+'…</div>';
    const {data,error}=await db.from("site_items").select("*").eq("site_id",selectedSite()).eq("item_type",activeType).order("sort_order").order("created_at",{ascending:false});
    if(error){setNotice("Could not load "+typeLabel(activeType).toLowerCase()+": "+error.message,"error");items=[];}
    else items=data||[];
    renderItems();
  }
  function editItem(id) {
    const item=items.find(x=>x.id===id);if(!item)return;
    editingId=id;uploadedImage=item.image_url||"";
    $("cms-title").value=item.title||"";$("cms-slug").value=item.slug||"";
    $("cms-summary").value=item.summary||"";$("cms-body").value=item.body||"";
    $("cms-price").value=item.price??"";$("cms-status-alt").value=item.status||"draft";
    $("cms-image-preview").src=uploadedImage;$("cms-image-preview").hidden=!uploadedImage;
    $("cms-form-title").textContent="Edit "+activeType;$("cms-save").textContent="UPDATE ITEM";
    $("cms-form").scrollIntoView({behavior:"smooth",block:"center"});
  }
  async function uploadImage(file) {
    if(!file)return;
    if(file.size>8*1024*1024){setNotice("Image must be 8 MB or smaller.","error");return;}
    if(!["image/jpeg","image/png","image/webp","image/gif"].includes(file.type)){setNotice("Use JPG, PNG, WEBP or GIF.","error");return;}
    const ext=(file.name.split(".").pop()||"jpg").toLowerCase().replace(/[^a-z0-9]/g,"")||"jpg";
    const path=user.id+"/"+selectedSite()+"/"+activeType+"/cms-"+crypto.randomUUID()+"."+ext;
    $("cms-upload").disabled=true;setNotice("Uploading image…","info");
    const {data,error}=await db.storage.from("cws-site-media").upload(path,file,{contentType:file.type,upsert:false});
    $("cms-upload").disabled=false;
    if(error){setNotice("Image upload failed: "+error.message,"error");return;}
    uploadedImage=db.storage.from("cws-site-media").getPublicUrl(data.path).data.publicUrl;
    $("cms-image-preview").src=uploadedImage;$("cms-image-preview").hidden=false;
    setNotice("Image uploaded. Save the item to attach it.","success");
  }
  async function saveItem(event) {
    event.preventDefault();
    const title=$("cms-title").value.trim();
    const slug=slugify($("cms-slug").value||title);
    if(!title||!slug){setNotice("Enter a title. A valid URL slug is required.","error");return;}
    const price=activeType==="product"&&$("cms-price").value!==""?Number($("cms-price").value):null;
    if(price!==null&&(!Number.isFinite(price)||price<0)){setNotice("Enter a valid product price.","error");return;}
    const payload={site_id:selectedSite(),item_type:activeType,title,slug,summary:$("cms-summary").value.trim(),body:activeType==="gallery"?"":$("cms-body").value.trim(),image_url:uploadedImage,price,status:$("cms-status-alt").value,created_by:user.id};
    const button=$("cms-save");button.disabled=true;
    let result;
    if(editingId) result=await db.from("site_items").update(payload).eq("id",editingId).eq("site_id",selectedSite()).select().single();
    else result=await db.from("site_items").insert(payload).select().single();
    button.disabled=false;
    if(result.error){setNotice("Could not save item: "+result.error.message,"error");return;}
    setNotice((editingId?"Item updated.":"Item added.")+(payload.status==="published"?" It is published to the connected website.":" Saved as draft."),"success");
    editingId=null;uploadedImage="";$("cms-form").reset();$("cms-slug").dataset.touched="";$("cms-image-preview").hidden=true;
    $("cms-form-title").textContent="Add "+(activeType==="blog"?"blog post":activeType==="product"?"product":"gallery photo");$("cms-save").textContent="SAVE ITEM";
    await loadItems();
  }
  async function deleteItem(id) {
    const item=items.find(x=>x.id===id);if(!item||!confirm("Delete “" + item.title + "”? This cannot be undone."))return;
    const {error}=await db.from("site_items").delete().eq("id",id).eq("site_id",selectedSite());
    if(error){setNotice("Could not delete item: "+error.message,"error");return;}
    setNotice("Item deleted.","success");await loadItems();
  }
  $("cms-form").addEventListener("submit",saveItem);
  $("cms-upload").addEventListener("change",e=>uploadImage(e.target.files?.[0]));
  $("cms-title").addEventListener("input",()=>{if(!$("cms-slug").dataset.touched)$("cms-slug").value=slugify($("cms-title").value);});
  $("cms-slug").addEventListener("input",()=>{$("cms-slug").dataset.touched="1";});
  $("cms-cancel").addEventListener("click",()=>{editingId=null;uploadedImage="";$("cms-form").reset();$("cms-slug").dataset.touched="";$("cms-image-preview").hidden=true;$("cms-form-title").textContent="Add "+(activeType==="blog"?"blog post":activeType==="product"?"product":"gallery photo");$("cms-save").textContent="SAVE ITEM";});
  document.querySelectorAll("[data-cms-tab]").forEach(b=>b.addEventListener("click",()=>setType(b.dataset.cmsTab)));
  $("site-select").addEventListener("change",()=>loadItems());
  window.addEventListener("cws-sites-ready",()=>loadItems());
  (async()=>{const {data:{session},error}=await db.auth.getSession();if(error||!session)return;user=session.user;setType("blog");})();
})();