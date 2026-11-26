// ===== SUPABASE CONNECTION =====
const SUPABASE_URL = "https://gcgedwwizyhcrclwusty.supabase.co";
const SUPABASE_KEY = "sb_publishable_5u-aTW63vTipZGlXT6nIGw_9IwnaDp3";

const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// ===== SAMPLE INVENTORY =====
const initialInventory = [
 {name:"Rice",category:"Grains",qty:18,unit:"kg",reorder:15,cost:50,expiry:"2026-12-18"},
 {name:"Tomatoes",category:"Vegetables",qty:4,unit:"kg",reorder:8,cost:30,expiry:"2026-11-24"},
 {name:"Cooking oil",category:"Oils",qty:12,unit:"L",reorder:10,cost:150,expiry:"2027-01-12"},
 {name:"Paneer",category:"Dairy",qty:2.5,unit:"kg",reorder:5,cost:320,expiry:"2026-11-23"},
 {name:"Potatoes",category:"Vegetables",qty:26,unit:"kg",reorder:12,cost:28,expiry:"2026-12-05"},
 {name:"Wheat flour",category:"Grains",qty:22,unit:"kg",reorder:10,cost:42,expiry:"2027-01-10"}
];

let inventory = [];
let wasteTotal = 0;

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];

function toast(message){
 const t=$("#toast");
 t.textContent=message;
 t.classList.add("show");
 clearTimeout(window.toastTimer);
 window.toastTimer=setTimeout(()=>t.classList.remove("show"),2600);
}

function statusFor(item){
 return item.qty<=item.reorder?"Low stock":"Healthy";
}

function escapeHtml(s){
 return String(s).replace(/[&<>"']/g,c=>({
  "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
 }[c]));
}

function fromDB(row){
 return {
  id:row.id,
  name:row.item_name,
  category:row.category||"",
  qty:Number(row.quantity||0),
  unit:row.unit||"",
  reorder:Number(row.minimum_stock||0),
  cost:Number(row.unit_price||0),
  expiry:row.expiry_date||"Not set"
 };
}

function toDB(item){
 return {
  item_name:item.name,
  category:item.category,
  quantity:item.qty,
  unit:item.unit,
  minimum_stock:item.reorder,
  unit_price:item.cost,
  expiry_date:item.expiry==="Not set"||!item.expiry?null:item.expiry
 };
}

// ===== LOAD DATABASE INVENTORY =====
async function loadInventory(){
 const {data,error}=await sb
  .from("inventory")
  .select("*")
  .order("created_at",{ascending:true});

 if(error) throw error;

 if(data.length===0){
  const {data:inserted,error:insertError}=await sb
   .from("inventory")
   .insert(initialInventory.map(toDB))
   .select();

  if(insertError) throw insertError;
  inventory=(inserted||[]).map(fromDB);
 }else{
  inventory=data.map(fromDB);
 }

 renderInventory();
}

// ===== SHOW INVENTORY =====
function renderInventory(){
 const query=($("#inventorySearch")?.value||"").toLowerCase();
 const category=$("#categoryFilter")?.value||"all";

 const rows=inventory.filter(x=>
  x.name.toLowerCase().includes(query)&&
  (category==="all"||x.category===category)
 );

 $("#inventoryRows").innerHTML=rows.map(x=>`
  <tr>
   <td><b>${escapeHtml(x.name)}</b></td>
   <td>${escapeHtml(x.category)}</td>
   <td>${x.qty} ${escapeHtml(x.unit)}</td>
   <td>${x.reorder} ${escapeHtml(x.unit)}</td>
   <td>₹${Number(x.cost).toLocaleString("en-IN")}</td>
   <td>${escapeHtml(x.expiry||"—")}</td>
   <td><span class="status ${x.qty<=x.reorder?"danger":"success"}">${statusFor(x)}</span></td>
   <td><button class="approve-btn" data-adjust="${escapeHtml(String(x.id))}">＋ Stock</button></td>
  </tr>
 `).join("")||'<tr><td colspan="8">No matching ingredients found.</td></tr>';

 const low=inventory.filter(x=>x.qty<=x.reorder).length;
 $("#inventoryCount").textContent=low;
 $("#lowMetric").textContent=low;
 $("#ingredientMetric").textContent=inventory.length;
 renderStockOverview();
}

function renderStockOverview(){
 const items=inventory.slice(0,4);

 $("#stockOverview").innerHTML=items.map(x=>{
  const pct=Math.min(100,x.qty/Math.max(x.reorder*2,1)*100);
  return `<div>
   <div class="stock-item-head">
    <b>${escapeHtml(x.name)}</b>
    <span>${x.qty} ${escapeHtml(x.unit)} in stock</span>
   </div>
   <div class="progress">
    <i class="${x.qty<=x.reorder?"low":x.qty>=x.reorder*1.5?"good":""}" style="width:${pct}%"></i>
   </div>
   <div class="stock-meta">
    <span>Reorder level: ${x.reorder} ${escapeHtml(x.unit)}</span>
    <span>${x.qty<=x.reorder?"Reorder needed":"On track"}</span>
   </div>
  </div>`;
 }).join("");
}

// ===== NAVIGATION =====
function showView(name){
 $$(".page").forEach(p=>p.classList.toggle("active",p.id==="view-"+name));
 $$(".nav-link").forEach(b=>b.classList.toggle("active",b.dataset.view===name));
 $("#crumb").textContent=({
  overview:"Overview",inventory:"Inventory",forecast:"Demand forecast",
  orders:"Purchase orders",suppliers:"Suppliers",waste:"Waste log"
 })[name];
 $("#sidebar").classList.remove("open");
 window.scrollTo({top:0,behavior:"smooth"});
}

$$(".nav-link").forEach(b=>b.addEventListener("click",()=>showView(b.dataset.view)));
$$("[data-go]").forEach(b=>b.addEventListener("click",()=>showView(b.dataset.go)));
$("#mobileMenu").addEventListener("click",()=>$("#sidebar").classList.toggle("open"));
$("#inventorySearch").addEventListener("input",renderInventory);
$("#categoryFilter").addEventListener("change",renderInventory);

// ===== ADD STOCK AND SAVE =====
$("#inventoryRows").addEventListener("click",async e=>{
 const id=e.target.dataset.adjust;
 if(!id)return;

 const item=inventory.find(x=>String(x.id)===String(id));
 if(!item)return;

 const amount=Number(prompt(`How much ${item.unit} should be added to ${item.name}?`,"5"));
 if(!Number.isFinite(amount)||amount<=0)return;

 const newQty=+(item.qty+amount).toFixed(2);

 const {error}=await sb
  .from("inventory")
  .update({quantity:newQty})
  .eq("id",item.id);

 if(error){
  toast("Update failed: "+error.message);
  return;
 }

 item.qty=newQty;
 renderInventory();
 toast(`${item.name} stock updated and saved!`);
});

// ===== ADD INGREDIENT AND SAVE =====
const itemDialog=$("#itemDialog");
$("#addIngredientBtn").addEventListener("click",()=>itemDialog.showModal());

$("#itemForm").addEventListener("submit",async e=>{
 e.preventDefault();

 const newItem={
  name:$("#itemName").value.trim(),
  category:$("#itemCategory").value,
  unit:$("#itemUnit").value.trim(),
  qty:Number($("#itemQty").value),
  reorder:Number($("#itemReorder").value),
  cost:Number($("#itemCost").value),
  expiry:"Not set"
 };

 const {data,error}=await sb
  .from("inventory")
  .insert(toDB(newItem))
  .select()
  .single();

 if(error){
  toast("Save failed: "+error.message);
  return;
 }

 inventory.push(fromDB(data));
 itemDialog.close();
 e.target.reset();
 renderInventory();
 toast("Ingredient saved to database!");
});

// ===== WASTE LOG =====
const wasteDialog=$("#wasteDialog");
$("#logWasteBtn").addEventListener("click",()=>wasteDialog.showModal());

$("#wasteForm").addEventListener("submit",async e=>{
 e.preventDefault();

 const name=$("#wasteIngredient").value.trim();
 const qty=Number($("#wasteQty").value);
 const reason=$("#wasteReason").value;

 const {error}=await sb
  .from("waste_logs")
  .insert({item_name:name,quantity:qty,reason});

 if(error){
  toast("Waste save failed: "+error.message);
  return;
 }

 const tr=document.createElement("tr");
 tr.innerHTML=`<td>${new Date().toLocaleDateString("en-IN")}</td>
 <td>${escapeHtml(name)}</td>
 <td>${qty} kg</td>
 <td>${escapeHtml(reason)}</td>
 <td>Admin Demo</td>`;

 $("#wasteRows").prepend(tr);
 wasteTotal+=qty;
 $("#wasteTotal").textContent=wasteTotal.toFixed(1)+" kg";
 wasteDialog.close();
 e.target.reset();
 toast("Waste entry saved!");
});

// ===== DEMO PURCHASE ORDERS =====
$("#orderRows").addEventListener("click",e=>{
 if(!e.target.classList.contains("approve-btn"))return;
 e.target.classList.add("approved");
 e.target.textContent="Approved ✓";
 e.target.disabled=true;
 const n=Math.max(0,Number($("#pendingOrders").textContent)-1);
 $("#pendingOrders").textContent=n;
 toast("Purchase order approved in demo mode.");
});

$("#newOrderBtn").addEventListener("click",()=>{
 toast("New order workflow is a prototype placeholder.");
});

$$(".supplier-select").forEach(b=>
 b.addEventListener("click",()=>toast("Supplier profile preview — sample data only."))
);

// ===== START WEBSITE =====
(async()=>{
 try{
  await loadInventory();
  toast("SmartStock database connected!");
 }catch(error){
  console.error(error);
  toast("Database connection failed. Check settings.");
 }
})();
