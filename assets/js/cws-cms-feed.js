/* Public, read-only CMS feed for websites connected to Chauhan Web Solutions.
   Include this script with data-site-id="the CWS site UUID". */
(() => {
  const script = document.currentScript;
  const siteId = script?.dataset.siteId;
  if (!siteId) return;
  const api = "https://bqyjqsweuybhktznftpi.supabase.co/rest/v1/site_items";
  const key = "sb_publishable_BJtcd_AAzLwznixndZnjnA_v3YOXvvi";
  const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const image = value => /^https?:\/\//i.test(String(value || "")) ? String(value) : "";
  const makeSection = (id, kicker, heading) => {
    const section=document.createElement("section");
    section.className="section cws-cms-section";
    section.id=id;
    section.innerHTML='<div class="wrap"><div class="section-heading"><div class="section-kicker">'+kicker+' <span></span></div><h2>'+heading+'</h2></div><div class="cws-cms-grid"></div></div>';
    return section;
  };
  const card = item => {
    const img=image(item.image_url);
    return '<article class="cws-cms-card">'+(img?'<img src="'+esc(img)+'" alt="'+esc(item.title)+'" loading="lazy">':'<div class="cws-cms-placeholder">CWS</div>')+
      '<div class="cws-cms-card-copy"><h3>'+esc(item.title)+'</h3>'+(item.price!==null&&item.price!==""?'<strong class="cws-cms-price">NPR '+Number(item.price).toLocaleString("en-IN")+'</strong>':'')+
      '<p>'+esc(item.summary||item.body||"")+'</p></div></article>';
  };
  const addStyle = () => {
    if(document.getElementById("cws-cms-feed-style"))return;
    const style=document.createElement("style");style.id="cws-cms-feed-style";
    style.textContent=".cws-cms-section{padding:65px 0;background:#f7f8fa}.cws-cms-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:22px}.cws-cms-card{background:#fff;border:1px solid #e7eaf0;overflow:hidden;box-shadow:0 8px 25px #10294a0b}.cws-cms-card>img,.cws-cms-placeholder{width:100%;height:190px;object-fit:cover;display:grid;place-items:center;background:#eaf0f7;color:#173b7a;font-weight:800}.cws-cms-card-copy{padding:18px}.cws-cms-card-copy h3{margin:0 0 8px;color:#172d4b;font-size:17px}.cws-cms-card-copy p{margin:8px 0 0;color:#69788d;font-size:13px;line-height:1.7}.cws-cms-price{color:#b34450;font-size:13px}";
    document.head.appendChild(style);
  };
  fetch(api+"?select=item_type,title,slug,summary,body,image_url,price,sort_order,created_at&site_id=eq."+encodeURIComponent(siteId)+"&status=eq.published&order=sort_order.asc,created_at.desc",{
    headers:{apikey:key,Accept:"application/json"}
  }).then(response=>{if(!response.ok)throw new Error("CMS feed unavailable ("+response.status+")");return response.json();})
  .then(items=>{
    if(!Array.isArray(items)||!items.length)return;
    addStyle();
    const page=location.pathname.toLowerCase();
    const products=items.filter(x=>x.item_type==="product");
    const blogs=items.filter(x=>x.item_type==="blog");
    const gallery=items.filter(x=>x.item_type==="gallery");
    const footer=document.querySelector("footer");
    const addSection=(id,kicker,heading,records)=>{
      if(!records.length||!footer||document.getElementById(id))return;
      const section=makeSection(id,kicker,heading);
      section.querySelector(".cws-cms-grid").innerHTML=records.map(card).join("");
      footer.before(section);
    };
    if(page.endsWith("blog.html")){
      addSection("cws-blog","LATEST UPDATES","News & Articles",blogs);
    } else if(page.endsWith("gallery.html")){
      addSection("cws-gallery","PROJECTS & MOMENTS","Photo Gallery",gallery);
    } else if(page.endsWith("services.html")){
      addSection("cws-products","OUR PRODUCTS","Products & Solutions",products);
    } else {
      if(products.length){
        let grid=document.querySelector("#products");
        if(!grid){
          const section=makeSection("cws-products","OUR PRODUCTS","Products & Solutions");
          footer?.before(section);grid=section.querySelector(".cws-cms-grid");
        }
        products.forEach(item=>grid.insertAdjacentHTML("beforeend",card(item)));
      }
      addSection("cws-blog","LATEST UPDATES","News & Articles",blogs.slice(0,3));
      addSection("cws-gallery","PROJECTS & MOMENTS","Photo Gallery",gallery.slice(0,6));
    }
    document.documentElement.dataset.cwsCmsLoaded="true";
  }).catch(error=>console.warn("CWS CMS:",error.message));
})();