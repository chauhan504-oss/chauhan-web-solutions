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
 homepage:[["hero_title","Hero Title"],["hero_subtitle","Hero Subtitle"],["hero_description","Hero Description"],["hero_image","Hero Background Image"],["header_phone","Header Phone"],["header_email","Header Email"],["cta_button_text","Main Button Text"],["cta_button_url","Main Button URL"],["intro_heading","Introduction Heading"],["intro_description","Introduction Description"],["about_heading","Home About Heading"],["about_description","Home About Description"],["about_description_2","Home About Second Paragraph"],["banana_heading","Banana Ripening Heading"],["banana_description","Banana Ripening Description"],["banana_image","Banana Ripening Image URL"],["water_heading","Water Cooling Heading"],["water_description","Water Cooling Description"],["water_image","Water Cooling Image URL"],["products_heading","Products Section Heading"],["products_description","Products Section Description"],["featured_services","Featured Services (one per line)"],["why_choose_us","Why Choose Pinnacle"],["footer_description","Footer Description"],["cold_storage_heading","Cold Storage Section Heading"],["cold_storage_description","Cold Storage Section Description"],["cold_storage_image","Cold Storage Section Image URL"]],
 about:[["title","About Page Title"],["subtitle","About Page Subtitle"],["heading_2","Our Story Heading"],["description","Company Introduction"],["description_2","Company Background"],["image_url","About Image"],["mission","Our Mission"],["vision","Our Vision"],["values","Our Values (one per line)"],["button_text","Button Text"],["button_url","Button URL"]],
 contact:[["title","Contact Page Title"],["subtitle","Contact Subtitle"],["description","Contact Introduction"],["email","Email Address"],["phone","Phone Number"],["address","Office Address"],["whatsapp","WhatsApp Number"],["map_url","Google Maps URL"],["business_hours","Business Hours"],["button_text","Button Text"],["button_url","Button URL"]],
 services:[["title","Services Page Title"],["subtitle","Services Subtitle"],["description","Services Introduction"],["heading_2","Solutions Section Heading"],["description_2","Additional Details"],["image_url","Services Image"],["service_list","Services List (one per line)"],["button_text","Button Text"],["button_url","Button URL"]],
 gallery:[["title","Gallery Page Title"],["subtitle","Gallery Subtitle"],["description","Gallery Introduction"],["image_url","Gallery Cover Image"],["gallery_note","Gallery Note"]],
 blog:[["title","Blog Page Title"],["subtitle","Blog Subtitle"],["description","Blog Introduction"],["heading_2","Featured Articles Heading"],["image_url","Blog Cover Image"]],
 product:[["title","Product Title"],["subtitle","Product Subtitle"],["description","Product Overview"],["description_2","Detailed Description"],["image_url","Main Product Image"],["features","Key Features (one per line)"],["applications","Applications (one per line)"],["specifications","Specifications (one per line)"],["brand","Brand"],["capacity","Capacity / Model Options"],["temperature_range","Temperature Range"],["voltage","Voltage"],["frequency","Frequency"],["material","Material / Construction"],["button_text","Enquiry Button Text"],["button_url","Enquiry Button URL"]],
 article:[["title","Article Title"],["subtitle","Article Subtitle"],["description","Short Summary"],["description_2","Full Article Content"],["image_url","Featured Image"],["category","Article Category"],["author","Author"],["published_date","Display Date"],["tags","Tags (comma separated)"]]
};
const PRODUCT_SECTIONS=new Set(["banana-ripening","cold-storage","commercial-freezer","humidifier","mortuary-cabinet","refrigeration-units","water-cooling"]);
const BLOG_SECTIONS=new Set(["blog-choose-right-cold-storage","blog-climate-control-mastery","blog-efficiency-unveiled","blog-preserving-perfection","blog-refrigeration-components","blog-water-cooling-innovation"]);
const SECTION_DEFAULTS={
 homepage:{hero_title:"Professional Cooling & Refrigeration Solutions",hero_subtitle:"Pinnacle and Company Pvt. Ltd.",hero_description:"Reliable refrigeration and cold chain solutions designed to preserve quality, protect your products and support your business.",header_phone:"9705055555",header_email:"pinnacle.company977@gmail.com",cta_button_text:"Explore Our Solutions",cta_button_url:"services.html",intro_heading:"Reliable Cooling. Lasting Confidence.",intro_description:"We provide cold rooms, cold storage and commercial refrigeration solutions for businesses across Nepal. From consultation and equipment supply to installation and technical support, our focus is on dependable solutions for your requirements.",featured_services:"Cold Storage Systems\nBanana Ripening Chambers\nWater Cooling Systems\nHumidifier Systems\nRefrigeration Units\nMortuary Cabinets\nCommercial Freezers",why_choose_us:"Practical solutions tailored to your site\nProduct selection based on your requirements\nProfessional installation and support",footer_description:"Pinnacle and Company Pvt. Ltd. provides cold-chain, cold storage and commercial refrigeration solutions across Nepal.",cold_storage_heading:"COLD ROOM AND\\nCOLD STORAGES",cold_storage_description:"Cold storage facilities maintain low temperatures to preserve perishable items like fruits, vegetables, meat, dairy and ice cream products. The controlled environment helps prolong shelf life and maintain product quality.",cold_storage_image:"assets/images/e623c98e85853b9c.jpg",about_heading:"Reliable Cooling. Lasting Confidence.",about_description:"Pinnacle and Company Pvt. Ltd. is a supplier of cold rooms, cold storage and commercial refrigeration systems in Nepal. Associated with Climatrol Corporation, India, we serve diverse industries requiring specialized cooling and storage facilities.",about_description_2:"Our expertise includes designing, installing and maintaining commercial refrigeration units and cold room facilities tailored to business requirements. We are committed to dependable products, professional service and customer satisfaction.",banana_heading:"BANANA RIPENING CHAMBER",banana_description:"Banana ripening chambers are engineered to support a controlled and uniform ripening process through temperature management, ethylene exposure and ventilation. Designed to help deliver consistent quality.",banana_image:"assets/images/6967aea91ff2539a.png",water_heading:"WATER COOLING SYSTEM",water_description:"We provide water cooling solutions for workplaces and public spaces. Explore hot, cold and normal water dispensers and cooling systems built for everyday use.",water_image:"assets/images/8b8a250958a4de7d.jpg",products_heading:"Solutions for Every Cooling Need",products_description:"Explore our range of commercial refrigeration and cooling systems."},
 about:{title:"About Pinnacle",subtitle:"Engineering dependable cold-chain and refrigeration solutions for businesses across Nepal.",heading_2:"Reliable Cooling. Lasting Confidence.",description:"Pinnacle and Company Pvt. Ltd. is a Nepal-based supplier of cold rooms, cold storage and commercial refrigeration systems.",description_2:"Established with a commitment to delivering dependable refrigeration services, the company serves businesses across Nepal that require specialized cooling and storage facilities. Pinnacle is associated with Climatrol Corporation, India, and focuses on solutions tailored to the needs of each customer. Our work includes the design, supply, installation and maintenance of commercial refrigeration units and cold room facilities.",mission:"To deliver practical, dependable refrigeration and cold-chain solutions that help customers protect products and operate with confidence.",vision:"To be a trusted provider of cooling and refrigeration solutions for businesses and institutions across Nepal.",values:"Customer-focused solutions\nDependable equipment and service\nProfessional support\nQuality and long-term reliability",button_text:"Explore Our Services",button_url:"services.html"},
 services:{title:"Our Products & Services",subtitle:"Explore refrigeration, cold-chain and cooling solutions for your business.",description:"Pinnacle offers a range of commercial cooling and refrigeration solutions. Product selection and system design are discussed according to your application, site conditions and capacity requirements.",heading_2:"Solutions for Every Cooling Need",description_2:"Our team can help you explore suitable equipment, installation options and technical requirements for your project.",service_list:"Cold Storage System\nBanana Ripening Chamber\nWater Cooling System\nHumidifier System\nRefrigeration Units\nMortuary Cabinet\nCommercial Freezer",button_text:"Contact Our Team",button_url:"contact.html"},
 gallery:{title:"Project Gallery",subtitle:"A look at our refrigeration equipment, installations and solutions.",description:"Explore photos of Pinnacle products, cooling systems and project work. Contact our team if you would like information about a similar solution.",gallery_note:"Project photos and product images are updated as new work is added."},
 blog:{title:"Insights & Updates",subtitle:"Helpful information about refrigeration, cold storage and cooling technology.",description:"Read practical guides and updates to help understand cold-chain systems, refrigeration equipment and product preservation.",heading_2:"Explore Our Articles"},
 contact:{title:"Contact Pinnacle",subtitle:"Talk to our team about your cooling and refrigeration requirements.",description:"Contact Pinnacle and Company Pvt. Ltd. for product information, project discussions and quotations.",email:"pinnacle.company977@gmail.com",phone:"9705055555",address:"Butwal-10, Kalikanagar, Rupandehi, Nepal",whatsapp:"+9779705055555",business_hours:"Please contact our team to arrange a consultation.",button_text:"Send an Enquiry",button_url:"mailto:pinnacle.company977@gmail.com"},
 "cold-storage":{title:"Cold Storage System",subtitle:"Temperature-controlled storage solutions for temperature-sensitive products.",description:"Temperature-controlled storage for fruits, vegetables, dairy, meat, seafood and other temperature-sensitive goods.",description_2:"A cold storage facility is planned around the products being stored, required temperature range, room dimensions, insulation and expected operating conditions. Pinnacle can discuss a suitable configuration for your project.",features:"Temperature-controlled storage environment\nSuitable for fruits and vegetables\nOptions for dairy, meat and seafood storage\nSystem selection based on room size and product requirements",applications:"Agriculture and produce storage\nFood processing and distribution\nDairy and beverage businesses\nCommercial cold-chain facilities",specifications:"Room size and capacity: project-specific\nOperating temperature: based on stored products\nInsulation and refrigeration: selected to suit the project",button_text:"Enquire About Cold Storage",button_url:"mailto:pinnacle.company977@gmail.com?subject=Cold%20Storage%20Enquiry"},
 "banana-ripening":{title:"Banana Ripening Chamber",subtitle:"Controlled ripening for uniform colour and consistent fruit quality.",description:"A controlled ripening environment designed for uniform banana ripening and consistent product quality.",description_2:"A banana ripening chamber helps manage the environment in which bananas ripen. Chamber configuration and operating settings should be selected according to batch size, room dimensions and the ripening process required.",features:"Controlled ripening environment\nDesigned to support uniform ripening\nChamber configuration based on batch size\nOptions discussed according to operating needs",applications:"Fruit wholesalers and distributors\nRipening and packing centres\nFruit markets and retailers",specifications:"Chamber capacity: project-specific\nControls and configuration: based on requirements",button_text:"Enquire About Banana Ripening",button_url:"mailto:pinnacle.company977@gmail.com?subject=Banana%20Ripening%20Enquiry"},
 "water-cooling":{title:"Water Cooling System",subtitle:"Convenient cooled-water solutions for commercial and institutional spaces.",description:"Pinnacle offers water cooling solutions for locations that need convenient access to cooled drinking water. Options can be discussed according to installation location, expected use and required capacity.",features:"Cold water cooling options\nSuitable for offices and public places\nCommercial-use solutions\nProduct selection based on site requirements",applications:"Offices and institutions\nCommercial spaces\nPublic places and shared facilities",specifications:"Capacity and configuration: confirm according to site and usage requirements",button_text:"Enquire About Water Cooling",button_url:"mailto:pinnacle.company977@gmail.com?subject=Water%20Cooling%20Enquiry"},
 humidifier:{title:"Humidifier System",subtitle:"Humidity management with ultrasonic cool-mist technology.",description:"Ultrasonic humidifiers use high-frequency vibrations to create a fine cool mist. An internal fan distributes moisture to help maintain humidity levels without adding significant heat to the room.",features:"Ultrasonic cold-mist humidification\nFine mist distribution with internal fan\nHumidity sensor and control panel options\nAutomatic water refill and flushing options\nLow-water and high-temperature protection options",applications:"Commercial and industrial environments\nSpaces requiring managed humidity\nStorage and process environments where humidity matters",specifications:"Configuration and specifications vary by model and project. Contact our team for a tailored quotation.",button_text:"Enquire About Humidifier System",button_url:"mailto:pinnacle.company977@gmail.com?subject=Humidifier%20Enquiry"},
 "refrigeration-units":{title:"Refrigeration Units",subtitle:"Commercial refrigeration equipment for cold rooms and cooling applications.",description:"Pinnacle supplies refrigeration units for light commercial and cold-room applications. Equipment selection is based on required temperature range, cooling load, room size and project specifications.",features:"Condensing units for commercial applications\nEvaporator and cooling units\nLow- and medium-temperature options\nSelection based on project requirements",applications:"Cold rooms and storage facilities\nLight commercial refrigeration\nFood storage and processing",specifications:"Equipment capacity and model: selected after reviewing cooling load, room size and required temperature range.",button_text:"Enquire About Refrigeration Units",button_url:"mailto:pinnacle.company977@gmail.com?subject=Refrigeration%20Units%20Enquiry"},
 "mortuary-cabinet":{title:"Mortuary Cabinet",subtitle:"Refrigerated storage systems designed for hygienic body preservation.",description:"Climatrol Mortuary Cooling Storage Systems are designed for hygienic refrigerated body storage. Individual temperature control is provided for each chamber, helping maintain suitable storage conditions.",features:"Designed for hospitals and mortuary facilities\nIndividual temperature control for each chamber\nStainless steel cabinet construction\nAvailable in 2, 4, 6 and 8-body configurations",applications:"Hospitals\nMortuary facilities\nHealthcare institutions",specifications:"Brand: Climatrol\nMaterial: Stainless steel\nListed temperature range: 2–8°C (confirm model)\nAvailable sizes: 2, 4, 6 and 8 bodies\nElectrical supply: confirm model and site requirements",brand:"Climatrol",capacity:"2, 4, 6 and 8 bodies",temperature_range:"2–8°C (listed; confirm model)",voltage:"220–240V AC (confirm model)",frequency:"50–60 Hz",material:"Stainless steel",button_text:"Enquire About Mortuary Cabinet",button_url:"mailto:pinnacle.company977@gmail.com?subject=Mortuary%20Cabinet%20Enquiry"},
 "commercial-freezer":{title:"Commercial Freezer",subtitle:"Commercial freezing and storage for temperature-sensitive products.",description:"Commercial freezer solutions for businesses that need reliable frozen storage. The suitable configuration depends on storage volume, product type, access frequency and required operating temperature.",features:"Commercial frozen-storage applications\nConfiguration based on storage requirements\nEquipment selection according to product and operating needs",applications:"Restaurants and food businesses\nRetail and commercial storage\nFood processing and distribution",specifications:"Capacity, temperature range and dimensions: confirm according to selected model and project requirements.",button_text:"Enquire About Commercial Freezer",button_url:"mailto:pinnacle.company977@gmail.com?subject=Commercial%20Freezer%20Enquiry"},
 "blog-choose-right-cold-storage":{title:"How to Choose the Right Cold Storage System",subtitle:"Key considerations before planning a cold storage facility.",description:"Choosing a cold storage system starts with understanding the products, storage volume and temperature requirements.",description_2:"Before selecting a cold storage system, identify the products you plan to store and the temperature conditions they require. Estimate daily incoming volume, storage duration and peak stock levels. Room dimensions, insulation, door usage, ambient conditions and available electrical supply also affect system design. A properly planned facility brings these factors together so that the refrigeration equipment is suited to the actual application. Discuss your product and site requirements with a refrigeration professional before finalising a design.",category:"Cold Storage",author:"Pinnacle and Company"},
 "blog-climate-control-mastery":{title:"Climate Control: The Key to Better Product Preservation",subtitle:"Why stable temperature and humidity matter.",description:"Effective climate control helps maintain product quality throughout storage and handling.",description_2:"Temperature and humidity influence the quality, shelf life and condition of many stored products. The right environment depends on the product: fresh produce, dairy, meat and other goods can have different storage needs. Good planning considers insulation, air circulation, refrigeration capacity, monitoring and door-opening patterns. Regular checks and appropriate operating practices help maintain stable conditions. Always set operating parameters based on product requirements and professional guidance.",category:"Climate Control",author:"Pinnacle and Company"},
 "blog-efficiency-unveiled":{title:"Improving Efficiency in Commercial Refrigeration",subtitle:"Practical ways to support reliable refrigeration operation.",description:"System planning and routine care can help commercial refrigeration operate more consistently.",description_2:"Efficient refrigeration begins with selecting equipment that matches the cooling load and operating conditions. Correct insulation, suitable door seals, unobstructed airflow and sensible loading practices all contribute to performance. Keep condenser and evaporator surfaces clean according to manufacturer guidance, check door seals and arrange periodic maintenance. If a system struggles to maintain its required temperature, have it assessed by a qualified technician rather than changing settings without diagnosis.",category:"Energy & Efficiency",author:"Pinnacle and Company"},
 "blog-preserving-perfection":{title:"Preserving Product Quality Through the Cold Chain",subtitle:"A consistent approach from storage to distribution.",description:"Cold-chain planning helps protect temperature-sensitive goods during storage and movement.",description_2:"A cold chain is more than a refrigeration room. It includes receiving, storage, handling, packing and transportation. Temperature-sensitive goods should be moved efficiently between controlled environments, with suitable monitoring and clear handling procedures. Minimise unnecessary exposure to ambient conditions and use storage practices appropriate to each product. A well-planned cold chain supports product quality and helps reduce avoidable losses.",category:"Cold Chain",author:"Pinnacle and Company"},
 "blog-refrigeration-components":{title:"Understanding the Main Components of a Refrigeration System",subtitle:"A simple guide to the equipment that moves heat.",description:"Knowing the main refrigeration components makes it easier to understand system operation and maintenance.",description_2:"A typical vapour-compression refrigeration system includes a compressor, condenser, expansion device and evaporator. The compressor circulates refrigerant and raises its pressure. The condenser rejects heat, the expansion device reduces refrigerant pressure, and the evaporator absorbs heat from the cooled space. Controls, fans, piping and insulation also contribute to safe and effective operation. Component selection must match the refrigerant, cooling load and application, and servicing should be performed by qualified technicians.",category:"Refrigeration Basics",author:"Pinnacle and Company"},
 "blog-water-cooling-innovation":{title:"Water Cooling Solutions for Modern Workplaces",subtitle:"Planning convenient cooled-water access for shared spaces.",description:"Water cooling systems can support convenient access to cooled drinking water in workplaces and institutions.",description_2:"When planning a water cooling solution, consider the number of users, expected peak demand, installation location, water supply and maintenance access. The right system depends on usage patterns and site conditions. Regular cleaning and maintenance should follow the equipment manufacturer's instructions. Discuss capacity and installation requirements before choosing a model for your workplace or facility.",category:"Water Cooling",author:"Pinnacle and Company"}
};
function schemaFor(key){
 if(FIELD_SCHEMAS[key])return FIELD_SCHEMAS[key];
 if(BLOG_SECTIONS.has(key))return FIELD_SCHEMAS.article;
 if(PRODUCT_SECTIONS.has(key))return FIELD_SCHEMAS.product;
 return [["title","Page Title"],["subtitle","Subtitle"],["heading_2","Section Heading"],["description","Page Description"],["description_2","Additional Details"],["image_url","Page Image"],["button_text","Button Text"],["button_url","Button URL"]];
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
   const long=String(v).length>110||/(description|content|body|paragraph|summary|features|applications|specifications|mission|vision|values|list|hours|why_choose)/i.test(key);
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
 sections=(data||[]).map(s=>{const defaults=SECTION_DEFAULTS[s.section_key]||{};const draft={...defaults,...(s.draft_content||{})};for(const [key,value] of Object.entries(defaults)){if(typeof draft[key]!=="string"||!draft[key].trim())draft[key]=value;}return {...s,draft_content:draft};});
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
