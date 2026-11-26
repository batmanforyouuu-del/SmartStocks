const initialInventory = [
 {id:1,name:"Rice",category:"Grains",qty:18,unit:"kg",reorder:15,cost:50,expiry:"18 Dec 2026"},
 {id:2,name:"Tomatoes",category:"Vegetables",qty:4,unit:"kg",reorder:8,cost:30,expiry:"24 Nov 2026"},
 {id:3,name:"Cooking oil",category:"Oils",qty:12,unit:"L",reorder:10,cost:150,expiry:"12 Jan 2027"},
 {id:4,name:"Paneer",category:"Dairy",qty:2.5,unit:"kg",reorder:5,cost:320,expiry:"23 Nov 2026"},
 {id:5,name:"Potatoes",category:"Vegetables",qty:26,unit:"kg",reorder:12,cost:28,expiry:"05 Dec 2026"},
 {id:6,name:"Wheat flour",category:"Grains",qty:22,unit:"kg",reorder:10,cost:42,expiry:"10 Jan 2027"}
];
let inventory = initialInventory.map(x=>({...x}));
let wasteTotal = 18.6;
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
function toast(message){const t=$("#toast");t.textContent=message;t.classList.add("show");clearTimeout(window.toastTimer);window.toastTimer=setTimeout(()=>t.classList.remove("show"),2600)}
function statusFor(item){return item.qty<=item.reorder?"Low stock":"Healthy"}
function renderInventory(){
 const query=($("#inventorySearch")?.value||"").toLowerCase(), category=$("#categoryFilter")?.value||"all";
 const rows=inventory.filter(x=>x.name.toLowerCase().includes(query)&&(category==="all"||x.category===category));
 $("#inventoryRows").innerHTML=rows.map(x=>`<tr><td><b>${escapeHtml(x.name)}</b></td><td>${escapeHtml(x.category)}</td><td>${x.qty} ${escapeHtml(x.unit)}</td><td>${x.reorder} ${escapeHtml(x.unit)}</td><td>₹${Number(x.cost).toLocaleString("en-IN")}</td><td>${escapeHtml(x.expiry||"—")}</td><td><span class="status ${x.qty<=x.reorder?"danger":"success"}">${statusFor(x)}</span></td><td><button class="approve-btn" data-adjust="${x.id}">＋ Stock</button></td></tr>`).join("")||'<tr><td colspan="8">No matching ingredients found.</td></tr>';
 $("#inventoryCount").textContent=inventory.filter(x=>x.qty<=x.reorder).length;
 $("#lowMetric").textContent=inventory.filter(x=>x.qty<=x.reorder).length;
 $("#ingredientMetric").textContent=inventory.length;
 renderStockOverview();
}
function renderStockOverview(){
 const items=inventory.slice(0,4);
 $("#stockOverview").innerHTML=items.map(x=>{const pct=Math.min(100,x.qty/Math.max(x.reorder*2,1)*100);return `<div><div class="stock-item-head"><b>${escapeHtml(x.name)}</b><span>${x.qty} ${escapeHtml(x.unit)} in stock</span></div><div class="progress"><i class="${x.qty<=x.reorder?"low":x.qty>=x.reorder*1.5?"good":""}" style="width:${pct}%"></i></div><div class="stock-meta"><span>Reorder level: ${x.reorder} ${escapeHtml(x.unit)}</span><span>${x.qty<=x.reorder?"Reorder needed":"On track"}</span></div></div>`}).join("");
}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function showView(name){$$(".page").forEach(p=>p.classList.toggle("active",p.id==="view-"+name));$$(".nav-link").forEach(b=>b.classList.toggle("active",b.dataset.view===name));$("#crumb").textContent=({overview:"Overview",inventory:"Inventory",forecast:"Demand forecast",orders:"Purchase orders",suppliers:"Suppliers",waste:"Waste log"})[name];$("#sidebar").classList.remove("open");window.scrollTo({top:0,behavior:"smooth"})}
$$(".nav-link").forEach(b=>b.addEventListener("click",()=>showView(b.dataset.view)));
$$("[data-go]").forEach(b=>b.addEventListener("click",()=>showView(b.dataset.go)));
$("#mobileMenu").addEventListener("click",()=>$("#sidebar").classList.toggle("open"));
$("#inventorySearch").addEventListener("input",renderInventory);
$("#categoryFilter").addEventListener("change",renderInventory);
$("#inventoryRows").addEventListener("click",e=>{const id=Number(e.target.dataset.adjust);if(!id)return;const item=inventory.find(x=>x.id===id);const amount=Number(prompt(`How much ${item.unit} should be added to ${item.name}?`,"5"));if(Number.isFinite(amount)&&amount>0){item.qty=+(item.qty+amount).toFixed(2);renderInventory();toast(`${item.name} stock updated by ${amount} ${item.unit}.`)}});
const itemDialog=$("#itemDialog");
$("#addIngredientBtn").addEventListener("click",()=>itemDialog.showModal());
$("#itemForm").addEventListener("submit",e=>{e.preventDefault();inventory.push({id:Date.now(),name:$("#itemName").value.trim(),category:$("#itemCategory").value,unit:$("#itemUnit").value.trim(),qty:Number($("#itemQty").value),reorder:Number($("#itemReorder").value),cost:Number($("#itemCost").value),expiry:"Not set"});itemDialog.close();e.target.reset();renderInventory();toast("Ingredient added to demo inventory.")});
const wasteDialog=$("#wasteDialog");
$("#logWasteBtn").addEventListener("click",()=>wasteDialog.showModal());
$("#wasteForm").addEventListener("submit",e=>{e.preventDefault();const name=$("#wasteIngredient").value.trim(),qty=Number($("#wasteQty").value),reason=$("#wasteReason").value;const tr=document.createElement("tr");tr.innerHTML=`<td>21 Nov 2026</td><td>${escapeHtml(name)}</td><td>${qty} kg</td><td>${escapeHtml(reason)}</td><td>Admin Demo</td>`;$("#wasteRows").prepend(tr);wasteTotal+=qty;$("#wasteTotal").textContent=wasteTotal.toFixed(1)+" kg";wasteDialog.close();e.target.reset();toast("Waste entry recorded in this demo.")});
$("#orderRows").addEventListener("click",e=>{if(!e.target.classList.contains("approve-btn"))return;e.target.classList.add("approved");e.target.textContent="Approved ✓";e.target.disabled=true;const n=Math.max(0,Number($("#pendingOrders").textContent)-1);$("#pendingOrders").textContent=n;toast("Purchase order approved in demo mode.")});
$("#newOrderBtn").addEventListener("click",()=>toast("New order workflow is a prototype placeholder."));
$("#addSupplierBtn").addEventListener("click",()=>toast("Supplier creation can be connected to a database in the next version."));
$$(".supplier-select").forEach(b=>b.addEventListener("click",()=>toast("Supplier profile preview — sample data only.")));
renderInventory();
