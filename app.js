const PR=[["p500p","500ml Pure"],["p500m","500ml Mix"],["p15p","1.5 L Pure"],["p15m","1.5 L Mix"],["p6l","6 Ltr Bottle"],["p12l","12 Ltr Bottle"],["p19l","19 Ltr Bottle"]];
const MIN_WS=50; // min PET per product (wholesale)
const MIN_WSP={p6l:25,p12l:25,p19l:12}; // per-product wholesale minimum
const minWs=id=>MIN_WSP[id]||MIN_WS;
const tmr=()=>ymd(Date.now()+864e5); // tomorrow
let db=null,B=null,cur=null,isAdmin=false,orders=[],unsubs=[],lmsg="";
let costs={},pfMode="daily",pfDay=ymd(Date.now()),pfMonth=ymd(Date.now()).slice(0,7),busy=false,eDay=ymd(Date.now()),erMode="daily",erDay=ymd(Date.now()),erMonth=ymd(Date.now()).slice(0,7),exps=[],eDel=null,smQ="",smMonth=ymd(Date.now()).slice(0,7),dSq="",btDev=null,btChar=null,billOrder=null,ddDay=ymd(Date.now()),dCode="",dOrder=null,dMsg=null,rmode="daily",tab="retail",unlocked=true,sub="orders",day=ymd(Date.now()),month=ymd(Date.now()).slice(0,7),q="",delId=null,msg={retail:null,wholesale:null},form={retail:{},wholesale:{}},aMsg="";
let me="",regs=[];
let cus=[],cor=[],cMsg="",cSq="",rates={},rMsg=null;
let crd=[],crLoaded=false,crErr=false,crSq="",crSel="",crMsg=null,dCredit=null;
let udh=[],stin=[],stStart=null,stLoaded=false,ulLoaded=false,uSq="",uMsg=null,sMsg=null,uDel=null,sDel=null,uSel="",stMonth=ymd(Date.now()).slice(0,7);
function ymd(t){const d=new Date(t);return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")}
const fdt=t=>new Date(t).toLocaleString("en-GB",{day:"2-digit",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit",hour12:true});
const fd=d=>d?new Date(d+"T00:00").toLocaleDateString("en-GB",{day:"2-digit",month:"short",year:"numeric"}):"—";
const rs=n=>"Rs "+Math.round(n).toLocaleString();
function h(tag,a,...k){const e=document.createElement(tag);for(const x in a||{})e[x==="class"?"className":x]=a[x];k.flat().forEach(c=>e.append(c));return e}
setInterval(()=>{document.getElementById("clk").textContent=fdt(Date.now())},1000);
async function hash(s){try{const b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode("zf:"+s));return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join("")}catch(e){return"p:"+btoa(unescape(encodeURIComponent(s)))}}
function loginView(v){
 const u=h("input",{placeholder:"Your name (e.g. aqeel) or email",autocapitalize:"none",autocomplete:"username"}),p=h("input",{type:"password",placeholder:"Password",autocomplete:"current-password"}),m=h("div",{class:"m err"},lmsg);
 const go=async()=>{if(busy)return;if(!u.value.trim()||!p.value){m.textContent="Enter name and password.";return}busy=true;btn.disabled=true;m.textContent="";
  try{await B.login(u.value.trim(),p.value)}catch(e){const c=(e&&e.code)||"";m.textContent=(c==="auth/invalid-credential"||c==="auth/wrong-password"||c==="auth/user-not-found"||c==="auth/invalid-email")?"Wrong name or password.":"Login problem: "+(c||(e&&e.message)||e)}busy=false;btn.disabled=false};
 const btn=h("button",{class:"btn",style:"background:var(--ac)",onclick:go},"Login");
 p.onkeydown=e=>{if(e.key==="Enter")go()};
 v.append(h("div",{class:"card"},h("div",{class:"m"},"🔐 Login"),u,p,btn,m,h("div",{class:"mut"},"Ask the admin for your name and password.")));
}
function rr(){const a=document.activeElement;if(a&&a.tagName==="INPUT")return;render()}
function render(){
 const who=document.getElementById("who"),nav=document.getElementById("nav"),v=document.getElementById("view");who.replaceChildren();nav.replaceChildren();v.replaceChildren();
 if(!B){v.append(h("div",{class:"card mut"},"Loading..."));return}
 if(!cur){loginView(v);return}
 if(tab==="admin"&&!isAdmin)tab="retail";if(tab==="credit"&&isAdmin)tab="admin";
 who.append(h("span",{class:"mut"},"👤 "+cur.name+(isAdmin?" (Admin) ":" ")),h("button",{class:"btn s gr",onclick:()=>B.logout()},"Logout"));
 nav.replaceChildren(...[["retail","🛒 Retail",""],["wholesale","📦 Wholesale","w"],["deliver","🚚 Deliver",""]].concat(isAdmin?[["admin","🔐 Admin",""]]:[["credit","💳 Credit"+(crd.filter(c=>c.balance>0.001).length?" ("+crd.filter(c=>c.balance>0.001).length+")":""),""]]).map(([k,l,c])=>h("button",{class:c+(tab===k?" on":""),onclick:()=>{tab=k;billOrder=null;render()}},l)));
 if(tab==="admin")adminView(v);else if(tab==="deliver")deliverView(v);else if(tab==="credit")creditView(v);else orderView(v,tab);
}
function orderView(v,type){
 const f=form[type],w=type==="wholesale";
 const I=(k,ph,t)=>h("input",{placeholder:ph,type:t||"text",value:f[k]||"",oninput:e=>{f[k]=e.target.value}});
 const nm=h("input",{value:me,disabled:true});
 const dd=h("input",{type:"date",min:tmr(),value:f.dd||"",oninput:e=>{f.dd=e.target.value}});
 const tot=h("div",{class:"m"});
 const upd=()=>{let a=0,p=0;PR.forEach(([id])=>{const x=+f["q"+id]||0;p+=x;a+=x*(+f["r"+id]||0)});tot.textContent="Total: "+p+" PET — "+rs(a);return{p,a}};
 const items=PR.map(([id,l])=>h("div",{class:"p"},h("b",{},l),h("div",{class:"g"},
  h("div",{},h("label",{},"Quantity (PET)"),h("input",{type:"number",inputMode:"numeric",min:"0",placeholder:"0",value:f["q"+id]||"",oninput:e=>{f["q"+id]=e.target.value;upd()}})),
  h("div",{},h("label",{},"Rate per PET (Rs)"),h("input",{type:"number",inputMode:"decimal",min:"0",placeholder:"0",value:f["r"+id]||"",oninput:e=>{f["r"+id]=e.target.value;upd()}})))));
 const m=h("div",{class:"m "+(msg[type]&&msg[type].ok?"ok":"err")},msg[type]?msg[type].t:"");
 const set=(t,ok)=>{msg[type]={t,ok};m.className="m "+(ok?"ok":"err");m.textContent=t};
 const go=async()=>{
  const s=upd(),name=me.trim();
  if(!name)return set("Enter salesman name.");
  if(!(f.cu||"").trim())return set("Enter customer name.");
  if(!(f.ad||"").trim())return set("Enter address.");
  if(!(f.ph||"").trim())return set("Enter phone number.");
  if(!f.dd)return set("Select the delivery date.");
  if(f.dd<tmr())return set("Delivery date must be tomorrow or later (not today).");
  const its=[];for(const[id,l]of PR){const qn=f["q"+id],r=+f["r"+id]||0;if(!qn||+qn===0)continue;
   if(!Number.isInteger(+qn)||+qn<0)return set(l+": quantity must be a whole number.");
   if(w&&+qn<minWs(id))return set(l+": wholesale needs at least "+minWs(id)+" per product (you entered "+qn+").");
   if(r<=0)return set(l+": enter the rate.");its.push({id,name:l,qty:+qn,rate:r})}
  if(!its.length)return set("Enter quantity for at least one product.");
  if(!db)return set("No connection. Please log in again.");
  const now=Date.now(),od={deliveryDate:f.dd,delivered:false,type,salesman:name,uid:cur.uid,customer:f.cu.trim(),address:f.ad.trim(),phone:f.ph.trim(),items:its,pet:s.p,amount:s.a,createdAt:now};
  let c;try{c=await B.createOrder(type,od)}catch(e){return set("Submit failed: "+(e.message||e.code))}
  form[type]={};msg[type]={t:"✅ Order submitted! Code: "+c+" ("+fdt(now)+")",ok:true};render()};
 const btn=h("button",{class:"btn",style:"background:var(--"+(w?"wh":"ok")+")",onclick:async()=>{if(busy)return;busy=true;btn.disabled=true;try{await go()}finally{busy=false;btn.disabled=false}}},w?"Submit Wholesale Order":"Submit Order");
 v.append(h("div",{class:"card"},h("div",{class:"m",style:"color:var(--"+(w?"wh":"ac")+")"},w?"📦 WHOLESALE ORDER (min 50 PET; 6 Ltr 25, 12 Ltr 25, 19 Ltr 12)":"🛒 RETAIL ORDER"),nm,I("cu","Customer name"),I("ad","Address"),I("ph","Phone number","tel"),h("label",{class:"mut"},"Delivery date"),dd),
  h("div",{class:"card"},items,tot),btn,m);upd();
}
function adminView(v){
 if(!db)return v.append(h("div",{class:"card mut"},"Loading..."));
 if(!isAdmin)return v.append(h("div",{class:"card err"},"This section is for Admin only."));
 v.append(h("div",{class:"sub"},...[["orders","Orders"],["corders","📥 Customer Orders"+(cor.filter(o=>o.status==="pending").length?" ("+cor.filter(o=>o.status==="pending").length+")":"")],["cust","👥 Customers ("+cus.length+")"],["rates","💲 Rates"],["stock","📦 Stock"],["udhar","💳 Credit"],["delivery","Delivery"],["sales","Salesmen"],["report","Reports"],["exp","Expenses"],["expr","Expense Report"],["profit","💰 Profit"]].map(([k,l])=>h("button",{class:sub===k?"on":"",onclick:()=>{sub=k;render()}},l))));
 sub==="orders"?ordersList(v):sub==="corders"?custOrders(v):sub==="cust"?custList(v):sub==="rates"?ratesView(v):sub==="stock"?stockView(v):sub==="udhar"?(creditView(v),udharView(v)):sub==="delivery"?deliveryList(v):sub==="sales"?salesmenView(v):sub==="exp"?expensesView(v):sub==="expr"?expReport(v):sub==="profit"?profitView(v):reportView(v);
}
function ratesView(v){
 const inp={},mk=(t,id)=>{const i=h("input",{type:"number",inputMode:"decimal",min:"0",placeholder:"not set",value:(rates[t]||{})[id]||""});inp[t+id]=i;return i};
 const m=h("div",{class:"m"},rMsg?rMsg.t:"");if(rMsg)m.className="m "+(rMsg.ok?"ok":"err");
 const say=(t,ok)=>{rMsg={t,ok};m.className="m "+(ok?"ok":"err");m.textContent=t};
 v.append(h("div",{class:"card"},h("div",{class:"m"},"💲 Customer App Rates (per PET)"),h("div",{class:"mut"},"Customers see these rates. Leave a rate empty to hide that product in the customer app."),
  ...PR.map(([id,l])=>h("div",{class:"p"},h("b",{},l),h("div",{class:"g"},h("div",{},h("label",{},"Retail (Rs)"),mk("retail",id)),h("div",{},h("label",{},"Wholesale (Rs)"),mk("wholesale",id)))))),
  h("button",{class:"btn",style:"background:var(--ok)",onclick:async()=>{if(busy)return;const d={retail:{},wholesale:{},updatedAt:Date.now()};
   for(const t of["retail","wholesale"])for(const[id]of PR){const x=inp[t+id].value.trim();if(x==="")continue;const n=+x;if(!(n>0))return say("Enter a valid rate (more than 0).",false);d[t][id]=n}
   busy=true;try{await db.collection("rates").doc("current").set(d);say("✅ Rates saved. Customers see them now.",true)}catch(e){say("Could not save: "+(e.code||e.message),false)}busy=false}},"Save Rates"),m);
}
function custOrders(v){
 if(cMsg)v.append(h("div",{class:"card err m"},cMsg));
 const act=(o,ok)=>async()=>{if(busy)return;busy=true;cMsg="";
  try{const rf=db.collection("customerOrders").doc(o.id),cu=await rf.get();
   if(!cu.exists||cu.data().status!=="pending")cMsg="This order was already handled.";
   else if(ok){const c=await B.createOrder(o.type,{deliveryDate:o.deliveryDate,delivered:false,type:o.type,salesman:"Customer App",uid:o.uid,customer:o.name,address:o.address,phone:o.phone,items:o.items,pet:o.pet,amount:o.amount,createdAt:Date.now(),requestedAt:o.createdAt,customerOrder:o.id});
    await rf.update({status:"approved",orderCode:c,approvedAt:Date.now()})}
   else await rf.update({status:"rejected",approvedAt:Date.now()})}catch(e){cMsg="Failed: "+(e.code||e.message)}
  busy=false;render()};
 [["retail","🛒 Retail","ac"],["wholesale","📦 Wholesale","wh"]].forEach(([t,l,c])=>{
  const L=cor.filter(o=>o.type===t).sort((a,b)=>b.createdAt-a.createdAt);
  v.append(h("div",{class:"m",style:"color:var(--"+c+")"},l+" — "+L.filter(o=>o.status==="pending").length+" pending"));
  if(!L.length)v.append(h("div",{class:"card mut"},"No orders."));
  L.forEach(o=>v.append(h("div",{class:"card"},
   h("div",{class:"row"},h("span",{class:"big"},o.id),h("span",{class:"badge",style:"background:var(--"+(o.status==="pending"?"wh":o.status==="approved"?"ok":"err")+")"},o.status.toUpperCase())),
   h("div",{},"👤 "+o.name),h("div",{},"📞 "+o.phone),h("div",{},"📍 "+o.address),h("div",{},"🚚 "+fd(o.deliveryDate)+" • sent "+fdt(o.createdAt)),
   ...o.items.map(i=>h("div",{},i.name+": "+i.qty+" PET × "+rs(i.rate))),h("div",{class:"m"},o.pet+" PET — "+rs(o.amount)),
   ...((o.status==="pending"&&o.items.some(i=>((rates[o.type]||{})[i.id]||0)!==i.rate))?[h("div",{class:"m err"},"⚠️ Rate is different from your current rate list. Check before approving.")]:[]),
   ...(o.status==="approved"?[h("div",{class:"mut"},"Order code: "+o.orderCode+" (see Delivery list)")]:[]),
   ...(o.status==="pending"?[h("div",{style:"display:flex;gap:8px"},h("button",{class:"btn s",style:"background:var(--ok)",onclick:act(o,true)},"✅ Approve"),h("button",{class:"btn s red",onclick:act(o,false)},"Reject"))]:[]))))});
}
function custList(v){
 const box=h("div"),fmt=c=>/^\d{13}$/.test(c||"")?c.replace(/(\d{5})(\d{7})(\d)/,"$1-$2-$3"):(c||"");
 const draw=()=>{const s=cSq.trim().toLowerCase(),L=cus.filter(c=>!s||(c.name+" "+c.phone).toLowerCase().includes(s)).sort((a,b)=>b.createdAt-a.createdAt);
  box.replaceChildren(...(L.length?L.map(c=>h("div",{class:"card"},h("div",{class:"m"},"👤 "+c.name),h("div",{},"📞 "+c.phone),h("div",{},"🪪 "+fmt(c.cnic)),h("div",{},"✉️ "+c.email),h("div",{},"📍 "+c.address),h("div",{class:"mut"},"Registered "+fdt(c.createdAt)))):[h("div",{class:"card mut"},"No customers found.")]))};
 v.append(h("div",{class:"m"},"👥 Registered customers ("+cus.length+")"),h("input",{placeholder:"Search name or phone",value:cSq,oninput:e=>{cSq=e.target.value;draw()}}),box);draw();
}
function ordersList(v){
 let L=orders.filter(o=>ymd(o.createdAt)===day);
 if(q.trim()){const s=q.trim().toLowerCase();L=orders.filter(o=>[o.code,o.customer,o.salesman,o.phone].some(x=>(x||"").toLowerCase().includes(s)))}
 L.sort((a,b)=>b.createdAt-a.createdAt);
 const S=t=>{const a=L.filter(o=>o.type===t);return{n:a.length,p:a.reduce((x,o)=>x+o.pet,0),a:a.reduce((x,o)=>x+o.amount,0)}};
 const R=S("retail"),W=S("wholesale");
 v.append(h("div",{class:"card"},
  h("label",{class:"mut"},"Date"),h("input",{type:"date",value:day,onchange:e=>{day=e.target.value||day;q="";render()}}),
  h("input",{placeholder:"Search by code / customer / phone",value:q,onchange:e=>{q=e.target.value;render()}}),
  h("div",{},"🛒 Retail: "+R.n+" orders, "+R.p+" PET — "+rs(R.a)),
  h("div",{},"📦 Wholesale: "+W.n+" orders, "+W.p+" PET — "+rs(W.a)),
  h("div",{class:"m"},"Total: "+(R.n+W.n)+" orders, "+(R.p+W.p)+" PET — "+rs(R.a+W.a))));
 if(!L.length)v.append(h("div",{class:"card mut"},"No orders found."));
 L.forEach(o=>v.append(h("div",{class:"card"},
  h("div",{class:"row"},h("span",{class:"code"},o.code),h("span",{class:"badge",style:"background:var(--"+(o.type==="wholesale"?"wh":"ac")+")"},o.type==="wholesale"?"WHOLESALE":"RETAIL")),
  h("div",{class:"mut"},fdt(o.createdAt)),h("div",{style:"font-size:18px;font-weight:700"},"👤 "+o.customer),h("div",{},"📞 "+o.phone),h("div",{class:"mut"},"📍 "+o.address),h("div",{class:"mut"},"Salesman: "+o.salesman),
  h("div",{},"🚚 Delivery: "+fd(o.deliveryDate)+" • "+(o.delivered?"✅ Delivered "+fdt(o.deliveredAt)+" by "+(o.deliveredBy||""):"⏳ Pending")),
  ...o.items.map(i=>h("div",{},i.name+": "+i.qty+" PET × "+rs(i.rate)+" = "+rs(i.qty*i.rate))),
  h("div",{class:"row"},h("div",{class:"m"},o.pet+" PET — "+rs(o.amount)),
   delId===o.code&&o.delivered?pwBox(async()=>{await db.collection("orders").doc(o.code).delete()},()=>{delId=null;render()}):o.delivered?h("button",{class:"btn s red",onclick:()=>{delId=o.code;render()}},"Delete 🔒"):delId===o.code?h("span",{},"Sure? ",h("button",{class:"btn s red",onclick:async()=>{try{const rf=db.collection("orders").doc(o.code),cu=await rf.get();if(!(cu.exists&&cu.data().delivered))await rf.delete()}catch(e){}delId=null;render()}},"Yes"),h("button",{class:"btn s gr",onclick:()=>{delId=null;render()}},"No")):h("button",{class:"btn s red",onclick:()=>{delId=o.code;render()}},"Delete")))))
}
function agg(list){const A={p:{},pet:0,a:0};list.forEach(o=>{o.items.forEach(i=>{A.p[i.id]=(A.p[i.id]||0)+i.qty});A.pet+=o.pet;A.a+=o.amount});return A}
function dailyTable(title,color,list){
 const A=agg(list);
 return h("div",{class:"card sc"},h("div",{class:"m",style:"color:var(--"+color+")"},title),
  h("table",{},h("thead",{},h("tr",{},h("th",{},"Product"),h("th",{},"PET"),h("th",{},"Amount"))),
   h("tbody",{},...PR.map(([id,l])=>{const am=list.reduce((x,o)=>x+o.items.filter(i=>i.id===id).reduce((y,i)=>y+i.qty*i.rate,0),0);return h("tr",{},h("td",{},l),h("td",{},String(A.p[id]||0)),h("td",{},rs(am)))}),
    h("tr",{class:"t"},h("td",{},"TOTAL ("+list.length+" orders)"),h("td",{},String(A.pet)),h("td",{},rs(A.a))))))}
function monthTable(title,color,list){
 const days={};list.forEach(o=>{(days[ymd(o.createdAt)]||(days[ymd(o.createdAt)]=[])).push(o)});
 const row=(l,A,c)=>h("tr",{class:c||""},h("td",{},l),...PR.map(([id])=>h("td",{},String(A.p[id]||0))),h("td",{},String(A.pet)),h("td",{},rs(A.a)));
 return h("div",{class:"card sc"},h("div",{class:"m",style:"color:var(--"+color+")"},title),
  h("table",{},h("thead",{},h("tr",{},h("th",{},"Date"),...PR.map(([,l])=>h("th",{},l)),h("th",{},"Total PET"),h("th",{},"Amount"))),
   h("tbody",{},...Object.keys(days).sort().map(d=>row(d.slice(8)+"/"+d.slice(5,7),agg(days[d]))),row("MONTH TOTAL",agg(list),"t"))))}
function reportView(v){
 const daily=rmode==="daily";
 const L=orders.filter(o=>daily?ymd(o.createdAt)===day:ymd(o.createdAt).slice(0,7)===month);
 const R=L.filter(o=>o.type==="retail"),W=L.filter(o=>o.type==="wholesale"),G=agg(L);
 const T=daily?dailyTable:monthTable;
 v.append(h("div",{class:"sub"},h("button",{class:daily?"on":"",onclick:()=>{rmode="daily";render()}},"Daily Report"),h("button",{class:daily?"":"on",onclick:()=>{rmode="monthly";render()}},"Monthly Report")),
  h("div",{class:"card"},daily?h("input",{type:"date",value:day,onchange:e=>{day=e.target.value||day;render()}}):h("input",{type:"month",value:month,onchange:e=>{month=e.target.value||month;render()}}),
   h("div",{class:"m"},"Grand total: "+G.pet+" PET — "+rs(G.a))),
  T("🛒 RETAIL","ac",R),T("📦 WHOLESALE","wh",W))}

function ln(a,b){return a+" ".repeat(Math.max(1,32-a.length-b.length))+b}
function ct(t){return " ".repeat(Math.max(0,Math.floor((32-t.length)/2)))+t}
function billText(o,x){const D="-".repeat(32),L=[ct("ZEN FLO MINERAL WATER"),ct("For any queries 0322-8533214"),D,"Bill: "+o.code,"Type: "+(o.type==="wholesale"?"WHOLESALE":"RETAIL"),"Date: "+fdt(o.createdAt),"Delivery: "+fd(o.deliveryDate),D,"Customer: "+o.customer,"Phone: "+o.phone,"Address: "+o.address,D];
 o.items.forEach(i=>{L.push(i.name);L.push(ln("  "+i.qty+" PET x "+i.rate,String(i.qty*i.rate)))});
 L.push(D,ln("Total PET",String(o.pet)),ln("TOTAL Rs",String(Math.round(o.amount))),...(x?[ln("Received",String(Math.round(x.r))),ln("Balance (Credit)",String(Math.round(x.b)))]:[]),D,"Salesman: "+o.salesman,ct("Thank you!"),"","");return L.join("\n")}
const BTS=["000018f0-0000-1000-8000-00805f9b34fb","0000ff00-0000-1000-8000-00805f9b34fb","e7810a71-73ae-499d-8c15-faa9aef0c3f2","49535343-fe7d-4ae5-8fa9-9fafd205e455","0000ffe0-0000-1000-8000-00805f9b34fb","0000fee7-0000-1000-8000-00805f9b34fb","0000ae30-0000-1000-8000-00805f9b34fb"];
async function btConnect(){
 if(btChar&&btDev&&btDev.gatt.connected)return btChar;
 if(!navigator.bluetooth)throw new Error("nobt");
 if(!btDev)btDev=await navigator.bluetooth.requestDevice({acceptAllDevices:true,optionalServices:BTS});
 const srv=await btDev.gatt.connect();
 for(const sv of await srv.getPrimaryServices())for(const c of await sv.getCharacteristics())if(c.properties.write||c.properties.writeWithoutResponse){btChar=c;return c}
 throw new Error("Printer write channel not found")}
async function btPrint(text){
 const c=await btConnect(),enc=new TextEncoder(),data=new Uint8Array([0x1b,0x40,...enc.encode(text.replace(/[^\x20-\x7E\n]/g,"?")),10,10,10,10]);
 for(let i=0;i<data.length;i+=100){const ch=data.slice(i,i+100);if(c.properties.writeWithoutResponse)await c.writeValueWithoutResponse(ch);else await c.writeValue(ch);await new Promise(x=>setTimeout(x,30))}}
async function printText(text,m){
 try{await btPrint(text);m.textContent="✅ Sent to printer.";return true}
 catch(e){btDev=null;btChar=null;if(e&&e.name==="NotFoundError"){m.textContent="No printer selected.";return false}
  try{if(navigator.share){await navigator.share({text});m.textContent="Choose your printer app to print.";return true}}catch(x){if(x&&x.name==="AbortError")return false}
  m.textContent="Direct printing is not supported in this app. Open this link in Chrome on Android with the printer paired in Bluetooth settings.";return false}}
function wrapT(ctx,t,mw){const out=[];String(t).split("\n").forEach(par=>{let cur="";par.split(" ").forEach(w=>{const x=cur?cur+" "+w:w;if(ctx.measureText(x).width>mw&&cur){out.push(cur);cur=w}else cur=x});out.push(cur)});return out}
function drawDoc(build){
 const W=560,P=24,S=2,IW=W-2*P;
 const pass=(ctx,dry)=>{let y=P;const f=(sz,b)=>{ctx.font=(b?"bold ":"")+sz+"px Arial,sans-serif"};
  const d={
   text(t,o){o=o||{};const sz=o.size||16,lh=Math.round(sz*1.4);f(sz,o.bold);wrapT(ctx,t,IW).forEach(l=>{if(!dry){ctx.fillStyle="#000";ctx.textAlign=o.align||"left";ctx.fillText(l,o.align==="center"?W/2:P,y+sz)}y+=lh})},
   row(a,b,o){o=o||{};const sz=o.size||16,lh=Math.round(sz*1.4);f(sz,o.bold);if(!dry){ctx.fillStyle="#000";ctx.textAlign="left";ctx.fillText(a,P,y+sz);ctx.textAlign="right";ctx.fillText(b,W-P,y+sz)}y+=lh},
   hr(){y+=6;if(!dry){ctx.strokeStyle="#000";ctx.lineWidth=2;ctx.setLineDash([6,4]);ctx.beginPath();ctx.moveTo(P,y);ctx.lineTo(W-P,y);ctx.stroke();ctx.setLineDash([])}y+=10},
   gap(n){y+=n},
   box(t){const sz=28,hh=sz+20;f(sz,true);if(!dry){ctx.lineWidth=3;ctx.strokeStyle="#000";ctx.strokeRect(P,y,IW,hh);ctx.fillStyle="#000";ctx.textAlign="center";ctx.fillText(t,W/2,y+sz+3)}y+=hh+8},
   table(head,rows){const rh=30;[head].concat(rows).forEach((r,i)=>{if(!dry){ctx.lineWidth=1;ctx.strokeStyle="#000";ctx.strokeRect(P,y,IW,rh);ctx.beginPath();ctx.moveTo(W-P-90,y);ctx.lineTo(W-P-90,y+rh);ctx.stroke();f(16,i===0);ctx.fillStyle="#000";ctx.textAlign="left";ctx.fillText(r[0],P+8,y+21);ctx.textAlign="right";ctx.fillText(r[1],W-P-8,y+21)}y+=rh});y+=4}
  };build(d);return y+P};
 const H=pass(document.createElement("canvas").getContext("2d"),true),c=document.createElement("canvas");c.width=W*S;c.height=H*S;
 const x=c.getContext("2d");x.scale(S,S);x.fillStyle="#fff";x.fillRect(0,0,W,H);pass(x,false);return c}
async function shareImg(c,name){
 const blob=await new Promise(r=>c.toBlob(r,"image/png")),file=new File([blob],name+".png",{type:"image/png"});
 try{if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file]});return""}}catch(e){if(e&&e.name==="AbortError")return""}
 const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=name+".png";document.body.append(a);a.click();a.remove();
 return"Picture saved in your phone (Downloads/Gallery). Open WhatsApp and send it from there."}
function deliveryImg(G,P,A,single,name){return drawDoc(d=>{
 d.text("ZEN FLO MINERAL WATER",{size:24,bold:true,align:"center"});d.text("DELIVERY LIST — "+fd(ddDay),{align:"center"});
 if(single){d.gap(8);d.box(name)}else d.text("All salesmen",{align:"center"});d.hr();
 d.row("Pending: "+P.length+" orders • "+A.pet+" PET","Collect "+rs(A.a),{bold:true});
 d.table(["Load","PET"],PR.map(([id,l])=>[l,String(A.p[id]||0)]));d.hr();
 if(!G.some(g=>g.list.length))d.text("No orders for this date.");
 G.forEach(g=>{if(!single)d.text(g.name.toUpperCase(),{size:20,bold:true});
  g.list.forEach(o=>{d.row(o.code,o.delivered?"DELIVERED":"PENDING",{size:18,bold:true});d.text(o.customer,{size:18,bold:true});d.text("Phone: "+o.phone);d.text("Address: "+o.address);
   o.items.forEach(i=>d.text(i.name+" x "+i.qty));d.text("Collect "+rs(o.amount),{size:18,bold:true});d.hr()})})})}
function billImg(o){return drawDoc(d=>{
 d.text("ZEN FLO MINERAL WATER",{size:24,bold:true,align:"center"});d.text("For any queries 0322-8533214",{align:"center"});d.hr();
 d.row("Bill: "+o.code,o.type==="wholesale"?"WHOLESALE":"RETAIL",{bold:true,size:18});d.text("Date: "+fdt(o.createdAt));d.text("Delivery: "+fd(o.deliveryDate));d.hr();
 d.text("Customer: "+o.customer,{bold:true});d.text("Phone: "+o.phone);d.text("Address: "+o.address);d.hr();
 o.items.forEach(i=>{d.text(i.name,{bold:true});d.row("   "+i.qty+" PET x "+i.rate,String(i.qty*i.rate))});d.hr();
 d.row("Total PET",String(o.pet),{bold:true});d.row("TOTAL Rs",String(Math.round(o.amount)),{bold:true,size:20});d.hr();
 d.text("Salesman: "+o.salesman);d.gap(6);d.text("Thank you!",{align:"center",bold:true,size:18})})}
function sysPrint(text){
 if(!document.getElementById("pst")){const st=h("style",{id:"pst"});st.textContent="#pbox{display:none}@media print{body>*:not(#pbox){display:none!important}body{background:#fff!important;padding:0!important}#pbox{display:block!important;font:12px/1.35 monospace;white-space:pre;margin:0;color:#000}@page{size:58mm auto;margin:2mm}}";document.head.append(st)}
 let b=document.getElementById("pbox");if(!b){b=h("pre",{id:"pbox"});document.body.append(b)}
 b.textContent=text;window.print()}
function billCard(o){const t=billText(o),m=h("div",{class:"mut"});
 return h("div",{class:"card"},h("div",{class:"m"},"🧾 Bill — "+o.code),h("pre",{class:"bill"},t),
  h("button",{class:"btn",style:"background:var(--ac)",onclick:()=>sysPrint(t)},"🖨 Print Bill"),h("button",{class:"btn",style:"background:#25D366;margin-top:8px",onclick:async()=>{m.textContent="Making picture...";try{m.textContent=await shareImg(billImg(o),"bill-"+o.code)}catch(e){m.textContent="Could not share: "+(e.message||e)}}},"📤 Share Bill (picture)"),h("button",{class:"btn s gr",style:"margin-top:8px",onclick:()=>printText(t,m)},"🔵 Bluetooth print"),m)}
function pwBox(act,cancel){const pw=h("input",{type:"password",placeholder:"Admin password to delete"}),m=h("div",{class:"m err"});
 return h("div",{style:"flex:1"},pw,m,h("button",{class:"btn s red",onclick:async()=>{if(!(await B.reauth(pw.value))){m.textContent="Wrong password.";return}try{await act()}catch(e){m.textContent="Could not delete.";return}cancel()}},"Confirm Delete")," ",h("button",{class:"btn s gr",onclick:cancel},"Cancel"))}
function grp(L){const g={};L.forEach(o=>{const k=(o.salesman||"").trim().toLowerCase();(g[k]||(g[k]={name:(o.salesman||"").trim(),list:[]})).list.push(o)});return Object.values(g).sort((a,b)=>a.name.localeCompare(b.name))}
function deliveryList(v){
 const all=orders.filter(o=>o.deliveryDate===ddDay).sort((a,b)=>a.createdAt-b.createdAt),sq=dSq.trim().toLowerCase();
 const L=sq?all.filter(o=>(o.salesman||"").toLowerCase().includes(sq)):all,P=L.filter(o=>!o.delivered),A=agg(P),G=grp(L),m=h("div",{class:"mut"});
 const txt=()=>{const D="-".repeat(32),T=[ct("DELIVERY LIST"),ct(fd(ddDay)),sq?"Salesman: "+dSq:"All salesmen","Pending "+P.length+" | "+A.pet+" PET | "+rs(A.a),D];
  G.forEach(g=>{T.push("# "+g.name.toUpperCase(),D);g.list.forEach(o=>{T.push(o.code+(o.delivered?" [DELIVERED]":""),o.customer,o.phone,o.address);o.items.forEach(i=>T.push(" "+i.name+" x"+i.qty));T.push(ln("Collect",rs(o.amount)),D)})});T.push("","");return T.join("\n")};
 const cm={};regs.concat(all.map(o=>(o.salesman||"").trim())).forEach(n=>{n=(n||"").trim();if(n&&!cm[n.toLowerCase()])cm[n.toLowerCase()]=n});const chips=Object.values(cm).sort((a,b)=>a.localeCompare(b));
 if(sq)chips.forEach(n=>{if(n.toLowerCase().includes(sq)&&!G.some(g=>g.name.toLowerCase()===n.toLowerCase()))G.push({name:n,list:[]})});
 v.append(h("div",{class:"card noprint"},h("label",{class:"mut"},"Delivery date"),h("input",{type:"date",value:ddDay,onchange:e=>{ddDay=e.target.value||ddDay;render()}}),
  h("input",{placeholder:"Search salesman name",value:dSq,onchange:e=>{dSq=e.target.value;render()}}),
  h("div",{class:"sub"},h("button",{class:dSq?"":"on",onclick:()=>{dSq="";render()}},"All"),...chips.map(n=>h("button",{class:sq&&n.toLowerCase()===sq?"on":"",onclick:()=>{dSq=n;render()}},n)))),
  h("div",{class:"card sc"},h("div",{class:"row"},h("div",{class:"m"},"🚚 Delivery List — "+fd(ddDay)),h("div",{class:"noprint",style:"display:flex;gap:6px"},h("button",{class:"btn s",style:"background:var(--ac)",onclick:()=>sysPrint(txt())},"🖨 Print"),h("button",{class:"btn s",style:"background:#25D366",onclick:async()=>{m.textContent="Making picture...";try{m.textContent=await shareImg(deliveryImg(G,P,A,!!sq&&G.length===1,G.length?G[0].name:dSq),"delivery-"+(sq?dSq:"all")+"-"+ddDay)}catch(e){m.textContent="Could not share: "+(e.message||e)}}},"📤 Share")),h("button",{class:"btn s gr noprint",onclick:()=>printText(txt(),m)},"🔵")),m,
   h("div",{},(sq?"Salesman: "+dSq+" • ":"")+"Pending: "+P.length+" orders • "+A.pet+" PET • Collect "+rs(A.a)),
   h("table",{},h("thead",{},h("tr",{},h("th",{},"Load"),h("th",{},"PET"))),h("tbody",{},...PR.map(([id,l])=>h("tr",{},h("td",{},l),h("td",{},String(A.p[id]||0))))))));
 if(!L.length)v.append(h("div",{class:"card mut"},"No orders for this delivery date."));
 G.forEach(g=>{const a=agg(g.list.filter(o=>!o.delivered));
  v.append(h("div",{class:"card",style:"border:2px solid var(--ac)"},h("div",{class:"big"},"👤 "+g.name),h("div",{class:"mut"},g.list.length+" orders • pending "+a.pet+" PET • collect "+rs(a.a))));
  g.list.forEach(o=>v.append(h("div",{class:"card"},
   h("div",{class:"row"},h("span",{class:"big"},o.code),h("span",{class:"badge",style:"background:var(--"+(o.delivered?"ok":"err")+")"},o.delivered?"DELIVERED":"PENDING")),
   h("div",{style:"font-size:18px;font-weight:700"},"🏪 "+o.customer),h("div",{},"📞 "+o.phone),h("div",{},"📍 "+o.address),
   ...o.items.map(i=>h("div",{},i.name+": "+i.qty+" PET × "+rs(i.rate))),
   h("div",{class:"m"},o.pet+" PET — Collect "+rs(o.amount)),h("div",{class:"mut"},"Type: "+o.type)))) })}
function salesmenView(v){
 const ni=h("input",{placeholder:"Salesman name (same as login name, e.g. Aqeel)"}),nm=h("div",{class:"m"});
 const saveRegs=async n=>{try{await db.collection("settings").doc("salesmen").set({names:n});nm.className="m ok";nm.textContent="Saved."}catch(e){nm.className="m err";nm.textContent="Could not save."}};
 v.append(h("div",{class:"card"},h("div",{class:"m"},"➕ Add salesman"),ni,
  h("button",{class:"btn",style:"background:var(--ok)",onclick:()=>{const n=ni.value.trim();if(!n){nm.className="m err";nm.textContent="Enter a name.";return}
   if(regs.some(x=>x.toLowerCase()===n.toLowerCase())){nm.className="m err";nm.textContent="Already added.";return}saveRegs(regs.concat(n))}},"Add"),nm,
  ...regs.slice().sort((a,b)=>a.localeCompare(b)).map(n=>h("div",{class:"row"},h("span",{},"👤 "+n),h("button",{class:"btn s gr",onclick:()=>{if(confirm("Remove "+n+"?"))saveRegs(regs.filter(x=>x!==n))}},"Remove")))));
 const L=orders.filter(o=>ymd(o.createdAt).slice(0,7)===smMonth),q=smQ.trim().toLowerCase();
 let G=grp(L);if(q)G=G.filter(g=>g.name.toLowerCase().includes(q));
 const tot=agg(G.flatMap(g=>g.list));
 v.append(h("div",{class:"card"},h("input",{type:"month",value:smMonth,onchange:e=>{smMonth=e.target.value||smMonth;render()}}),
  h("input",{placeholder:"Search salesman name",value:smQ,onchange:e=>{smQ=e.target.value;render()}}),
  h("div",{class:"m"},(q?"Shown":"All salesmen")+": "+tot.pet+" PET — "+rs(tot.a))));
 if(!G.length)v.append(h("div",{class:"card mut"},"No sales found."));
 G.forEach(g=>{const R=g.list.filter(o=>o.type==="retail"),W=g.list.filter(o=>o.type==="wholesale"),a=agg(g.list);
  v.append(h("div",{class:"card",style:"border:2px solid var(--ac)"},h("div",{class:"big"},"👤 "+g.name),h("div",{class:"m"},"Total sale: "+rs(a.a)+" • "+a.pet+" PET"),h("div",{class:"mut"},"Retail "+rs(agg(R).a)+" • Wholesale "+rs(agg(W).a))),
   dailyTable("🛒 RETAIL","ac",R),dailyTable("📦 WHOLESALE","wh",W))})}
function expensesView(v){
 const mo=eDay.slice(0,7),D=exps.filter(e=>e.date===eDay).sort((a,b)=>b.createdAt-a.createdAt),M=exps.filter(e=>e.date.slice(0,7)===mo);
 const sum=l=>l.reduce((x,e)=>x+e.amount,0),sales=l=>orders.filter(o=>l(ymd(o.createdAt))).reduce((x,o)=>x+o.amount,0);
 const it=h("input",{placeholder:"Write anything: e.g. Food, Ahmed salesman petrol"}),am=h("input",{type:"number",inputMode:"decimal",placeholder:"Amount (Rs)"}),dt=h("input",{type:"date",value:eDay}),m=h("div",{class:"m err"});
 v.append(h("div",{class:"card"},h("div",{class:"m"},"➕ Add Expense"),it,am,dt,
  h("button",{class:"btn",onclick:async()=>{if(busy)return;const n=it.value.trim(),a=+am.value;if(!n)return m.textContent="Enter the expense name.";if(!(a>0))return m.textContent="Enter a valid amount.";if(!dt.value)return m.textContent="Select a date.";
   busy=true;const now=Date.now(),did="e"+now+Math.random().toString(36).slice(2,5);try{await db.collection("expenses").doc(did).set({id:did,item:n,amount:a,date:dt.value,createdAt:now});eDay=dt.value;busy=false;render()}catch(e){busy=false;m.textContent="Could not save."}}},"Add Expense"),m));
 v.append(h("div",{class:"card"},h("label",{class:"mut"},"Day"),h("input",{type:"date",value:eDay,onchange:e=>{eDay=e.target.value||eDay;render()}}),
  h("div",{class:"m"},"Expenses on "+fd(eDay)+": "+rs(sum(D))),h("div",{},"Sales that day: "+rs(sales(d=>d===eDay))),h("div",{class:"m",style:"color:var(--"+(sales(d=>d===eDay)-sum(D)>=0?"ok":"err")+")"},"Sales − Expenses: "+rs(sales(d=>d===eDay)-sum(D)))));
 if(!D.length)v.append(h("div",{class:"card mut"},"No expenses on this day."));
 D.forEach(e=>v.append(h("div",{class:"card"},h("div",{class:"row"},h("div",{},h("b",{},e.item),h("div",{class:"mut"},new Date(e.createdAt).toLocaleTimeString("en-GB",{hour:"2-digit",minute:"2-digit",hour12:true}))),h("div",{class:"m"},rs(e.amount))),
  eDel===e.id?pwBox(async()=>{await db.collection("expenses").doc(e.id).delete()},()=>{eDel=null;render()}):h("button",{class:"btn s red",onclick:()=>{eDel=e.id;render()}},"Delete"))));
}
function expReport(v){
 const daily=erMode==="daily",sel=daily?erDay:erMonth;
 const L=exps.filter(e=>daily?e.date===sel:e.date.slice(0,7)===sel).sort((a,b)=>a.date.localeCompare(b.date)||a.createdAt-b.createdAt),T=L.reduce((x,e)=>x+e.amount,0);
 const sales=orders.filter(o=>daily?ymd(o.createdAt)===sel:ymd(o.createdAt).slice(0,7)===sel).reduce((x,o)=>x+o.amount,0);
 v.append(h("div",{class:"sub"},h("button",{class:daily?"on":"",onclick:()=>{erMode="daily";render()}},"Daily Expenses"),h("button",{class:daily?"":"on",onclick:()=>{erMode="monthly";render()}},"Monthly Expenses")),
  h("div",{class:"card"},daily?h("input",{type:"date",value:erDay,onchange:e=>{erDay=e.target.value||erDay;render()}}):h("input",{type:"month",value:erMonth,onchange:e=>{erMonth=e.target.value||erMonth;render()}}),
   h("div",{class:"m"},"Total expenses: "+rs(T)+" ("+L.length+" entries)"),h("div",{},"Total sales: "+rs(sales)),h("div",{class:"m",style:"color:var(--"+(sales-T>=0?"ok":"err")+")"},"Sales − Expenses: "+rs(sales-T))));
 if(!L.length)return v.append(h("div",{class:"card mut"},"No expenses found."));
 v.append(h("div",{class:"card sc"},h("div",{class:"m"},"Every expense"),h("table",{},h("thead",{},h("tr",{},...(daily?[]:[h("th",{},"Date")]),h("th",{},"Expense"),h("th",{},"Amount"))),
  h("tbody",{},...L.map(e=>h("tr",{},...(daily?[]:[h("td",{},e.date.slice(8)+"/"+e.date.slice(5,7))]),h("td",{style:"text-align:left;white-space:normal"},e.item),h("td",{},rs(e.amount)))),h("tr",{class:"t"},...(daily?[]:[h("td",{},"")]),h("td",{},"TOTAL"),h("td",{},rs(T)))))));
 if(!daily){const by={},dy={};L.forEach(e=>{const k=e.item.trim().toLowerCase();(by[k]||(by[k]={n:e.item.trim(),a:0,c:0})).a+=e.amount;by[k].c++;dy[e.date]=(dy[e.date]||0)+e.amount});
  v.append(h("div",{class:"card sc"},h("div",{class:"m"},"Day by day"),h("table",{},h("thead",{},h("tr",{},h("th",{},"Date"),h("th",{},"Amount"))),h("tbody",{},...Object.keys(dy).sort().map(d=>h("tr",{},h("td",{},d.slice(8)+"/"+d.slice(5,7)),h("td",{},rs(dy[d])))),h("tr",{class:"t"},h("td",{},"MONTH TOTAL"),h("td",{},rs(T)))))),
   h("div",{class:"card sc"},h("div",{class:"m"},"Item by item (month)"),h("table",{},h("thead",{},h("tr",{},h("th",{},"Item"),h("th",{},"Times"),h("th",{},"Amount"))),h("tbody",{},...Object.values(by).sort((x,y)=>y.a-x.a).map(x=>h("tr",{},h("td",{style:"text-align:left;white-space:normal"},x.n),h("td",{},String(x.c)),h("td",{},rs(x.a))))))))}}
function deliverView(v){
 if(!db)return v.append(h("div",{class:"card mut"},"Loading... Please log in."));
 const inp=h("input",{placeholder:"Order number (e.g. R-12 or W-5)",value:dCode,oninput:e=>{dCode=e.target.value}});
 const find=async()=>{const c=dCode.trim().toUpperCase();dOrder=null;dCredit=null;dMsg=null;if(!c)dMsg={t:"Enter the order number."};
  else try{const sn=await db.collection("orders").doc(c).get();if(sn.exists){dOrder=sn.data();dCredit=null;try{const cs=await db.collection("credits").doc(c).get();if(cs.exists)dCredit=cs.data()}catch(e){}}else dMsg={t:"Order "+c+" not found."}}catch(e){dMsg={t:"Could not load the order."}}render()};
 v.append(h("div",{class:"card"},h("div",{class:"m"},"🚚 Confirm Delivery"),inp,h("button",{class:"btn",style:"background:var(--ac)",onclick:find},"Find Order")),
  h("div",{class:"m "+(dMsg&&dMsg.ok?"ok":"err")},dMsg?dMsg.t:""));
 if(!dOrder)return;const o=dOrder;
 v.append(h("div",{class:"card"},h("div",{class:"row"},h("span",{class:"big"},o.code),h("span",{class:"badge",style:"background:var(--"+(o.type==="wholesale"?"wh":"ac")+")"},o.type.toUpperCase())),
  h("div",{style:"font-size:18px;font-weight:700"},"👤 "+o.customer),h("div",{},"📞 "+o.phone),h("div",{},"📍 "+o.address),h("div",{},"🚚 Delivery date: "+fd(o.deliveryDate)),
  ...o.items.map(i=>h("div",{},i.name+": "+i.qty+" PET × "+rs(i.rate))),h("div",{class:"m"},o.pet+" PET — "+rs(o.amount))),...(o.delivered?[billCard(o)]:[]));
 if(o.delivered){v.append(h("div",{class:"card ok m"},"✅ Delivered on "+fdt(o.deliveredAt)+" by "+(o.deliveredBy||"")));if(dCredit&&dCredit.balance>0.001)v.append(creditCard(dCredit,nd=>{dCredit=nd;dMsg={t:nd.balance>0.001?"✅ Payment received. Remaining: "+rs(nd.balance):"✅ Credit cleared for "+nd.code,ok:true};render()}));else if(dCredit)v.append(h("div",{class:"card mut"},"💳 Credit fully paid ✔"));return}
 const nm=h("input",{value:me,disabled:true}),pay=h("input",{type:"number",inputMode:"decimal",placeholder:"Payment received now (Rs) — empty = full "+rs(o.amount)}),pbal=h("div",{class:"m"});
 pay.oninput=()=>{const r=pay.value===""?o.amount:+pay.value,b=o.amount-r;pbal.className="m "+(b>0.001?"err":"ok");pbal.textContent=r<0||r>o.amount?"Invalid amount":(b>0.001?"💳 Credit (balance): "+rs(b):"Full payment")};
 v.append(h("div",{class:"card"},h("div",{class:"m"},"💰 Payment — Total "+rs(o.amount)),pay,pbal,nm,h("button",{class:"btn",onclick:async()=>{
  if(busy)return;if(!me.trim()){dMsg={t:"Enter your name."};return render()}
  const rcv=pay.value===""?o.amount:+pay.value;if(!(rcv>=0)||rcv>o.amount+0.001){dMsg={t:"Payment received must be between 0 and "+rs(o.amount)+"."};return render()}
  const cbal=Math.round((o.amount-rcv)*100)/100;
  busy=true;
  let pr=true;try{await btConnect()}catch(e){pr=false}
  try{const rf=db.collection("orders").doc(o.code),cu=await rf.get();
   if(cu.exists&&cu.data().delivered){dMsg={t:"This order was already confirmed."}}
   else{const dt=Date.now();await rf.update({delivered:true,deliveredAt:dt,deliveredBy:me.trim()});dMsg={t:"✅ Delivery confirmed for "+o.code,ok:true};
    if(cbal>0.001){const cd={code:o.code,type:o.type,customer:o.customer,phone:o.phone,address:o.address,salesman:o.salesman,uid:o.uid,items:o.items,pet:o.pet,amount:o.amount,paid:rcv,balance:cbal,cleared:false,createdAt:dt,deliveredAt:dt,history:rcv>0?[{type:"pay",amount:rcv,at:dt,by:me.trim(),note:"At delivery"}]:[]};
     try{await db.collection("credits").doc(o.code).set(cd);dCredit=cd;dMsg.t+=" — 💳 Credit "+rs(cbal)+" saved."}catch(e){dMsg.t+=" — ⚠️ Could not save credit ("+(e.code||e.message)+"). Note it manually!"}}
    const nd=(await rf.get()).data();let done=false;
    if(pr){try{await btPrint(billText(nd,{r:rcv,b:cbal}));done=true}catch(e){}}
    dMsg.t+=done?" — bill printed.":" — tap Print Bill below to print."}
   dOrder=(await rf.get()).data()}catch(e){dMsg={t:"Could not confirm: "+(e.message||e.code)}}
  busy=false;render()}},"✅ Confirm Delivered")))}
function profitView(v){
 const inp={},m=h("div",{class:"m"});
 v.append(h("div",{class:"card"},h("div",{class:"m"},"Cost per PET (Rs)"),
  ...PR.map(([id,l])=>h("div",{class:"row"},l,(inp[id]=h("input",{type:"number",inputMode:"decimal",value:costs[id]||"",placeholder:"0",style:"width:110px"})))),
  h("button",{class:"btn",onclick:async()=>{if(busy)return;busy=true;const c={};PR.forEach(([id])=>c[id]=+inp[id].value||0);
   try{await db.collection("settings").doc("costs").set(c);m.className="m ok";m.textContent="Cost saved."}catch(e){m.className="m err";m.textContent="Could not save."}busy=false}},"Save Cost"),m));
 const daily=pfMode==="daily",sel=daily?pfDay:pfMonth;
 const L=orders.filter(o=>daily?ymd(o.createdAt)===sel:ymd(o.createdAt).slice(0,7)===sel);
 const E=exps.filter(e=>daily?e.date===sel:e.date.slice(0,7)===sel).reduce((x,e)=>x+e.amount,0);
 const sale=agg(L).a,cost=L.reduce((x,o)=>x+o.items.reduce((y,i)=>y+i.qty*(+costs[i.id]||0),0),0),P=sale-cost-E;
 const R=agg(L.filter(o=>o.type==="retail")).a,W=agg(L.filter(o=>o.type==="wholesale")).a;
 const missing=L.some(o=>o.items.some(i=>!costs[i.id]));
 const line=(l,val,c)=>h("div",{class:"row",style:"padding:6px 0;border-top:1px dashed var(--bd)"},h("span",{},l),h("b",{style:"font-size:19px;"+(c?"color:var(--"+c+")":"")},rs(val)));
 v.append(h("div",{class:"sub"},h("button",{class:daily?"on":"",onclick:()=>{pfMode="daily";render()}},"Daily Profit"),h("button",{class:daily?"":"on",onclick:()=>{pfMode="monthly";render()}},"Monthly Profit")),
  h("div",{class:"card"},daily?h("input",{type:"date",value:pfDay,onchange:e=>{pfDay=e.target.value||pfDay;render()}}):h("input",{type:"month",value:pfMonth,onchange:e=>{pfMonth=e.target.value||pfMonth;render()}}),
   line("Total Sale",sale),h("div",{class:"mut"},"Retail "+rs(R)+" • Wholesale "+rs(W)),line("Cost",cost),line("Expense",E),line("PROFIT",P,P>=0?"ok":"err"),
   missing?h("div",{class:"m err"},"Some products have no cost set, so profit is too high. Set the cost above."):""),
  h("div",{class:"card sc"},h("div",{class:"m"},"Product wise"),h("table",{},h("thead",{},h("tr",{},h("th",{},"Product"),h("th",{},"PET"),h("th",{},"Cost/PET"),h("th",{},"Sale"),h("th",{},"Cost"))),
   h("tbody",{},...PR.map(([id,l])=>{let q=0,a=0;L.forEach(o=>o.items.forEach(i=>{if(i.id===id){q+=i.qty;a+=i.qty*i.rate}}));return h("tr",{},h("td",{},l),h("td",{},String(q)),h("td",{},rs(+costs[id]||0)),h("td",{},rs(a)),h("td",{},rs(q*(+costs[id]||0))))}),
    h("tr",{class:"t"},h("td",{},"TOTAL"),h("td",{},String(agg(L).pet)),h("td",{},""),h("td",{},rs(sale)),h("td",{},rs(cost)))))))}
const LOW_STOCK=50;
function stockOf(){const s={};PR.forEach(([id])=>s[id]=0);stin.forEach(e=>{if(e.pid in s)s[e.pid]+=e.qty});orders.forEach(o=>{if(o.createdAt>=stStart)o.items.forEach(i=>{if(i.id in s)s[i.id]-=i.qty})});return s}
function stMonthData(mo){const r={};PR.forEach(([id])=>r[id]={op:0,inn:0,out:0,cl:0});const M=t=>ymd(t).slice(0,7);
 stin.forEach(e=>{if(!(e.pid in r))return;const m=M(e.createdAt);if(m<mo)r[e.pid].op+=e.qty;else if(m===mo)r[e.pid].inn+=e.qty});
 orders.forEach(o=>{if(o.createdAt<stStart)return;const m=M(o.createdAt);o.items.forEach(i=>{if(!(i.id in r))return;if(m<mo)r[i.id].op-=i.qty;else if(m===mo)r[i.id].out+=i.qty})});
 PR.forEach(([id])=>r[id].cl=r[id].op+r[id].inn-r[id].out);return r}
const mlab=m=>new Date(m+"-01T00:00").toLocaleDateString("en-GB",{month:"short",year:"numeric"});
function stockView(v){
 if(!stLoaded)return v.append(h("div",{class:"card mut"},"Loading..."));
 if(stStart===null){
  const I={},m=h("div",{class:"m err"});
  v.append(h("div",{class:"card"},h("div",{class:"m"},"📦 Start stock tracking"),h("div",{class:"mut"},"Enter the stock you have right now. From now on every new order reduces it automatically."),
   ...PR.map(([id,l])=>h("div",{class:"row"},l,(I[id]=h("input",{type:"number",inputMode:"numeric",min:"0",placeholder:"0",style:"width:110px"})))),
   h("button",{class:"btn",onclick:async()=>{if(busy)return;const now=Date.now(),list=[];
    for(const[id,l]of PR){const q=I[id].value===""?0:+I[id].value;if(!Number.isInteger(q)||q<0){m.textContent=l+": enter a whole number.";return}if(q>0)list.push({eid:"s"+now+id,pid:id,qty:q,note:"Opening stock",createdAt:now})}
    busy=true;try{await db.collection("settings").doc("stockin").set({start:now,list});stStart=now;stin=list;busy=false;render()}catch(e){busy=false;m.textContent="Could not save."}}},"Start tracking"),m));
  return}
 const S=stockOf(),sel=h("select",{},...PR.map(([id,l])=>h("option",{value:id},l))),qi=h("input",{type:"number",inputMode:"numeric",min:"1",placeholder:"Quantity (PET)"}),ni=h("input",{placeholder:"Note (optional)"}),m=h("div",{class:"m "+(sMsg&&sMsg.ok?"ok":"err")},sMsg?sMsg.t:"");
 const say=(t,ok)=>{m.className="m "+(ok?"ok":"err");m.textContent=t};
 v.append(h("div",{class:"card"},h("div",{class:"m"},"📦 Current stock"),
  ...PR.map(([id,l])=>{const s=S[id];return h("div",{class:"row p"},h("span",{},l),h("span",{},h("b",{style:"font-size:19px"},s+" PET "),h("span",{class:"badge",style:"background:"+(s<0?"var(--err)":s<LOW_STOCK?"#d98c00":"var(--ok)")},s<0?"SHORT":s<LOW_STOCK?"LOW":"OK")))}),
  PR.some(([id])=>S[id]<0)?h("div",{class:"mut"},"Minus means orders were taken before the stock arrived. It is cut automatically when you add stock."):""),
  h("div",{class:"card"},h("div",{class:"m"},"➕ Add stock"),sel,qi,ni,
   h("button",{class:"btn",onclick:async()=>{if(busy)return;const q=+qi.value;if(!(q>0)||!Number.isInteger(q))return say("Enter a whole quantity.");
    busy=true;const now=Date.now(),nl=stin.concat({eid:"s"+now+Math.random().toString(36).slice(2,5),pid:sel.value,qty:q,note:ni.value.trim(),createdAt:now});
    try{await db.collection("settings").doc("stockin").set({start:stStart,list:nl});stin=nl;sMsg={t:"✅ Added "+q+" PET.",ok:true};busy=false;render()}catch(e){busy=false;say("Could not save.")}}},"Add stock"),m));
 const D=stMonthData(stMonth),tt={op:0,inn:0,out:0,cl:0};PR.forEach(([id])=>{for(const k in tt)tt[k]+=D[id][k]});
 v.append(h("div",{class:"card sc"},h("div",{class:"m"},"📊 Monthly stock history"),h("input",{type:"month",value:stMonth,onchange:e=>{stMonth=e.target.value||stMonth;render()}}),
  h("table",{},h("thead",{},h("tr",{},h("th",{},"Product"),h("th",{},"Opening"),h("th",{},"Came in"),h("th",{},"Went out"),h("th",{},"Closing"))),
   h("tbody",{},...PR.map(([id,l])=>{const x=D[id];return h("tr",{},h("td",{},l),h("td",{},String(x.op)),h("td",{style:"color:var(--ok)"},"+"+x.inn),h("td",{style:"color:var(--err)"},"−"+x.out),h("td",{},String(x.cl)))}),
    h("tr",{class:"t"},h("td",{},"TOTAL"),h("td",{},String(tt.op)),h("td",{},"+"+tt.inn),h("td",{},"−"+tt.out),h("td",{},String(tt.cl)))))));
 const MS={};stin.forEach(e=>{const m=ymd(e.createdAt).slice(0,7);(MS[m]=MS[m]||{i:0,o:0}).i+=e.qty});orders.forEach(o=>{if(o.createdAt<stStart)return;const m=ymd(o.createdAt).slice(0,7);(MS[m]=MS[m]||{i:0,o:0}).o+=o.pet});
 v.append(h("div",{class:"card sc"},h("div",{class:"m"},"All months (tap a month)"),h("table",{},h("thead",{},h("tr",{},h("th",{},"Month"),h("th",{},"Came in"),h("th",{},"Went out"))),
  h("tbody",{},...Object.keys(MS).sort().reverse().map(m=>h("tr",{style:"cursor:pointer",onclick:()=>{stMonth=m;render()}},h("td",{},mlab(m)),h("td",{style:"color:var(--ok)"},"+"+MS[m].i),h("td",{style:"color:var(--err)"},"−"+MS[m].o)))))));
 const H=stin.slice().sort((a,b)=>b.createdAt-a.createdAt).slice(0,15);
 v.append(h("div",{class:"card"},h("div",{class:"m"},"Stock added (last 15)"),!H.length?h("div",{class:"mut"},"Nothing yet."):"",
  ...H.map(e=>h("div",{class:"p"},h("div",{class:"row"},h("span",{},fdt(e.createdAt)),h("b",{},"+"+e.qty+" PET")),h("div",{class:"mut"},(PR.find(p=>p[0]===e.pid)||["",e.pid])[1]+(e.note?" • "+e.note:"")),
   sDel===e.eid?pwBox(async()=>{const nl=stin.filter(x=>x.eid!==e.eid);await db.collection("settings").doc("stockin").set({start:stStart,list:nl});stin=nl},()=>{sDel=null;render()}):h("button",{class:"btn s red",onclick:()=>{sDel=e.eid;render()}},"Delete")))));
}

async function receiveCredit(code,x){
 const rf=db.collection("credits").doc(code),sn=await rf.get();if(!sn.exists)throw new Error("Credit not found");const d=sn.data();
 if(x>d.balance+0.001)throw new Error("More than the credit ("+rs(d.balance)+")");
 const nb=Math.max(0,Math.round((d.balance-x)*100)/100),u={balance:nb,paid:(d.paid||0)+x,cleared:nb<=0.001,history:(d.history||[]).concat({type:"pay",amount:x,at:Date.now(),by:me})};
 await rf.update(u);return Object.assign({},d,u)}
function creditCard(c,done){
 const pi=h("input",{type:"number",inputMode:"decimal",placeholder:"Amount received (Rs)"}),pm=h("div",{class:"m err"});
 return h("div",{class:"card",style:"border:2px solid var(--err)"},
  h("div",{class:"row"},h("span",{class:"big"},c.code),h("b",{style:"color:var(--err);font-size:19px"},rs(c.balance))),
  h("div",{style:"font-size:17px;font-weight:700"},"👤 "+c.customer),c.phone?h("div",{},"📞 "+c.phone):"",c.address?h("div",{},"📍 "+c.address):"",
  h("div",{class:"mut"},"Salesman: "+(c.salesman||"")+" • Delivered: "+fdt(c.deliveredAt||c.createdAt)),
  ...(c.items||[]).map(i=>h("div",{class:"mut"},i.name+": "+i.qty+" PET × "+rs(i.rate))),
  h("div",{class:"row"},h("span",{},"Total "+rs(c.amount)),h("span",{style:"color:var(--ok)"},"Received "+rs(c.paid||0))),pi,
  h("button",{class:"btn",style:"background:var(--ok)",onclick:async()=>{if(busy)return;const x=+pi.value;if(!(x>0)){pm.textContent="Enter the amount.";return}if(x>c.balance+0.001){pm.textContent="More than the credit ("+rs(c.balance)+").";return}
   busy=true;try{const nd=await receiveCredit(c.code,x);busy=false;done(nd)}catch(e){busy=false;pm.textContent=e.message||"Could not save."}}},"Receive payment"),pm,
  h("button",{class:"btn s gr",style:"margin-top:6px",onclick:()=>{crSel=crSel===c.code?"":c.code;render()}},crSel===c.code?"Hide history":"History"),
  ...(crSel===c.code?(c.history||[]).slice().reverse().map(e=>h("div",{class:"p"},h("div",{class:"row"},h("span",{},fdt(e.at)),h("b",{style:"color:var(--ok)"},"Received −"+rs(e.amount))),h("div",{class:"mut"},(e.by||"")+(e.note?" • "+e.note:"")))):[]))}
function creditView(v){
 if(!crLoaded)return v.append(h("div",{class:"card mut"},"Loading credit..."));
 if(crErr)v.append(h("div",{class:"card err"},"Could not load credit list (permission). Check Firestore rules."));
 const due=crd.filter(c=>c.balance>0.001).sort((a,b)=>a.createdAt-b.createdAt),sq=crSq.trim().toLowerCase();
 const L=sq?due.filter(c=>(c.salesman||"").toLowerCase().includes(sq)||(c.customer||"").toLowerCase().includes(sq)||(c.phone||"").includes(sq)||c.code.toLowerCase().includes(sq)):due;
 const T=L.reduce((x,c)=>x+c.balance,0);
 v.append(h("div",{class:"card"},h("div",{class:"m"},"💳 Credit"+(isAdmin?" — all salesmen":" — my customers")),
  h("input",{placeholder:isAdmin?"Search salesman / customer / phone / order":"Search customer / phone / order",value:crSq,onchange:e=>{crSq=e.target.value;render()}}),
  h("div",{class:"m"},(sq?"Shown: ":"Total credit: ")+rs(T)+" ("+L.length+" orders)"),crMsg?h("div",{class:"m ok"},crMsg):""));
 if(!L.length)v.append(h("div",{class:"card mut"},"No pending credit."));
 const done=nd=>{crd=crd.map(x=>x.code===nd.code?nd:x);crMsg=nd.balance>0.001?"✅ Received. Remaining "+rs(nd.balance)+" for "+nd.code:"✅ Credit cleared for "+nd.code+" ("+nd.customer+")";render()};
 if(isAdmin){const g={};L.forEach(c=>{const k=c.salesman||"—";(g[k]||(g[k]=[])).push(c)});
  Object.keys(g).sort((a,b)=>a.localeCompare(b)).forEach(k=>{v.append(h("div",{class:"card"},h("div",{class:"row"},h("div",{class:"big"},"🧑‍💼 "+k),h("b",{style:"color:var(--err)"},rs(g[k].reduce((x,c)=>x+c.balance,0)))),h("div",{class:"mut"},g[k].length+" orders pending")));g[k].forEach(c=>v.append(creditCard(c,done)))})}
 else L.forEach(c=>v.append(creditCard(c,done)))}
function ledger(){const m={};udh.slice().sort((a,b)=>a.createdAt-b.createdAt).forEach(e=>{const k=e.key||(e.name||"").trim().toLowerCase(),c=m[k]||(m[k]={key:k,name:e.name,phone:"",bal:0,list:[]});c.list.push(e);if(e.phone)c.phone=e.phone;c.bal+=e.type==="pay"?-e.amount:e.amount});return Object.values(m)}
const saveU=list=>db.collection("settings").doc("udhar").set({list});
function udharView(v){
 if(!ulLoaded)return v.append(h("div",{class:"card mut"},"Loading..."));
 const all=ledger(),due=all.filter(c=>c.bal>0).sort((a,b)=>b.bal-a.bal),sq=uSq.trim().toLowerCase(),L=sq?due.filter(c=>c.name.toLowerCase().includes(sq)||(c.phone||"").includes(sq)):due,T=due.reduce((x,c)=>x+c.bal,0);
 const nm=h("input",{placeholder:"Customer name"}),ph=h("input",{type:"tel",placeholder:"Phone (optional)"}),am=h("input",{type:"number",inputMode:"decimal",placeholder:"Credit amount (Rs)"}),nt=h("input",{placeholder:"Note (optional)"}),m=h("div",{class:"m "+(uMsg&&uMsg.ok?"ok":"err")},uMsg?uMsg.t:"");
 nm.setAttribute("list","ucl");
 const say=(t,ok)=>{m.className="m "+(ok?"ok":"err");m.textContent=t};
 v.append(h("div",{class:"card"},h("div",{class:"m"},"➕ Add credit (manual)"),nm,h("datalist",{id:"ucl"},...all.map(c=>h("option",{value:c.name}))),ph,am,nt,
  h("button",{class:"btn",onclick:async()=>{if(busy)return;const n=nm.value.trim(),a=+am.value;if(!n)return say("Enter customer name.");if(!(a>0))return say("Enter a valid amount.");
   busy=true;const now=Date.now(),ex=all.find(c=>c.key===n.toLowerCase()),nl=udh.concat({id:"u"+now+Math.random().toString(36).slice(2,5),name:ex?ex.name:n,key:n.toLowerCase(),phone:ph.value.trim(),type:"udhar",amount:a,note:nt.value.trim(),date:ymd(now),createdAt:now});
   try{await saveU(nl);udh=nl;uMsg={t:"✅ Credit added for "+n+".",ok:true};busy=false;render()}catch(e){busy=false;say("Could not save.")}}},"Add credit"),m));
 v.append(h("div",{class:"card"},h("input",{placeholder:"Search name / phone",value:uSq,onchange:e=>{uSq=e.target.value;render()}}),
  h("div",{class:"m"},(sq?"Shown: ":"Total credit: ")+rs(L.reduce((x,c)=>x+c.bal,0))+" ("+L.length+" customers)")));
 if(!L.length)v.append(h("div",{class:"card mut"},"No manual credit entries."));
 L.forEach(c=>{const pi=h("input",{type:"number",inputMode:"decimal",placeholder:"Amount received (Rs)"}),pm=h("div",{class:"m err"}),last=c.list[c.list.length-1];
  v.append(h("div",{class:"card",style:"border:2px solid var(--err)"},
   h("div",{class:"row"},h("div",{class:"big"},"👤 "+c.name),h("b",{style:"color:var(--err);font-size:19px"},rs(c.bal))),
   c.phone?h("div",{class:"mut"},"📞 "+c.phone):"",h("div",{class:"mut"},"Last entry: "+fd(last.date)),pi,
   h("button",{class:"btn",style:"background:var(--ok)",onclick:async()=>{if(busy)return;const x=+pi.value;if(!(x>0)){pm.textContent="Enter the amount.";return}if(x>c.bal+0.001){pm.textContent="More than the credit ("+rs(c.bal)+").";return}
    busy=true;const now=Date.now(),nl=udh.concat({id:"u"+now+Math.random().toString(36).slice(2,5),name:c.name,key:c.key,phone:"",type:"pay",amount:x,note:"",date:ymd(now),createdAt:now});
    try{await saveU(nl);udh=nl;uMsg={t:"✅ "+rs(x)+" received from "+c.name+".",ok:true};busy=false;render()}catch(e){busy=false;pm.textContent="Could not save."}}},"Receive payment"),pm,
   h("button",{class:"btn s gr",style:"margin-top:6px",onclick:()=>{uSel=uSel===c.key?"":c.key;render()}},uSel===c.key?"Hide history":"History"),
   ...(uSel===c.key?c.list.slice().reverse().map(e=>h("div",{class:"p"},h("div",{class:"row"},h("span",{},fdt(e.createdAt)),h("b",{style:"color:var(--"+(e.type==="pay"?"ok":"err")+")"},(e.type==="pay"?"Received −":"Credit +")+rs(e.amount))),e.note?h("div",{class:"mut"},e.note):"",
    uDel===e.id?pwBox(async()=>{const nl=udh.filter(x=>x.id!==e.id);await saveU(nl);udh=nl},()=>{uDel=null;render()}):h("button",{class:"btn s red",onclick:()=>{uDel=e.id;render()}},"Delete"))):[])))});
}
const ADMIN_EMAIL="adminzenflo@49gmail.com";
async function loadBackend(){
 const base="https://www.gstatic.com/firebasejs/10.14.1/";
 const [A,Au,F]=await Promise.all([import(base+"firebase-app.js"),import(base+"firebase-auth.js"),import(base+"firebase-firestore.js")]);
 const app=A.initializeApp({apiKey:"AIzaSyDDhJZAD8O9JQqrM8_TfPkl2M39X66zVwI",authDomain:"zen-flo.firebaseapp.com",projectId:"zen-flo",storageBucket:"zen-flo.firebasestorage.app",messagingSenderId:"299132845605",appId:"1:299132845605:web:b29d287fe5fa71a15049cc"}),auth=Au.getAuth(app),fs=F.getFirestore(app);
 const sn=x=>({id:x.id,exists:x.exists(),data:()=>x.data()});
 const nameOf=u=>{const n=u.displayName||(u.email||"").split("@")[0];return n.charAt(0).toUpperCase()+n.slice(1)};
 return{
  onAuth:cb=>Au.onAuthStateChanged(auth,u=>cb(u&&(u.email||"").endsWith("@c.zenflo.com")?(Au.signOut(auth),null):u?{uid:u.uid,email:u.email,name:nameOf(u),isAdmin:(u.email||"").toLowerCase()===ADMIN_EMAIL}:null)),
  login:(id,pw)=>Au.signInWithEmailAndPassword(auth,id.includes("@")?id:id.toLowerCase()+"@zenflo.com",pw),
  logout:()=>Au.signOut(auth),
  reauth:async pw=>{try{await Au.reauthenticateWithCredential(auth.currentUser,Au.EmailAuthProvider.credential(auth.currentUser.email,pw));return true}catch(e){return false}},
  createOrder:(type,d)=>F.runTransaction(fs,async tx=>{const cr=F.doc(fs,"counters",type),c=await tx.get(cr),n=(c.exists()?c.data().n:0)+1,code=(type==="wholesale"?"W-":"R-")+n;
   tx.set(cr,{n});tx.set(F.doc(fs,"orders",code),Object.assign({code},d));return code}),
  db:{collection:c=>({doc:id=>{const r=F.doc(fs,c,id);return{id,get:async()=>sn(await F.getDoc(r)),set:d=>F.setDoc(r,d),update:d=>F.updateDoc(r,d),delete:()=>F.deleteDoc(r),onSnapshot:(n,e)=>F.onSnapshot(r,x=>n(sn(x)),e)}},
   onSnapshot:(n,e)=>F.onSnapshot(F.collection(fs,c),x=>n({docs:x.docs.map(sn)}),e),
   whereUid:uid=>({onSnapshot:(n,e)=>F.onSnapshot(F.query(F.collection(fs,c),F.where("uid","==",uid)),x=>n({docs:x.docs.map(sn)}),e)})})}};
}
(async()=>{render();
 try{B=window.__MOCK_BACKEND||await loadBackend()}catch(e){document.getElementById("view").textContent="Could not load: "+(e&&e.message?e.message:e);return}
 B.onAuth(u=>{unsubs.forEach(f=>{try{f()}catch(e){}});unsubs=[];orders=[];exps=[];costs={};regs=[];cus=[];cor=[];rates={};udh=[];crd=[];crLoaded=false;crErr=false;crMsg=null;dCredit=null;stin=[];stStart=null;stLoaded=false;ulLoaded=false;
  cur=u;isAdmin=!!(u&&u.isAdmin);db=u?B.db:null;me=u?u.name:"";
  if(u&&!isAdmin){const ce=()=>{crErr=true;crLoaded=true;if(tab==="credit")rr()};try{unsubs.push(db.collection("credits").whereUid(u.uid).onSnapshot(x=>{crd=x.docs.map(d=>d.data());crLoaded=true;crErr=false;render()},ce))}catch(e){ce()}}
  if(isAdmin){const er=()=>{};
   unsubs.push(db.collection("credits").onSnapshot(x=>{crd=x.docs.map(d=>d.data());crLoaded=true;crErr=false;if(tab==="admin"&&sub==="udhar")rr()},()=>{crErr=true;crLoaded=true;if(tab==="admin"&&sub==="udhar")rr()}));
   unsubs.push(db.collection("orders").onSnapshot(x=>{orders=x.docs.map(d=>d.data());if(tab==="admin")rr()},er));
   unsubs.push(db.collection("rates").doc("current").onSnapshot(x=>{rates=x.exists?x.data():{};if(tab==="admin"&&sub==="rates")rr()},er));
   unsubs.push(db.collection("customers").onSnapshot(x=>{cus=x.docs.map(d=>d.data());if(tab==="admin")rr()},er));
   unsubs.push(db.collection("customerOrders").onSnapshot(x=>{cor=x.docs.map(d=>d.data());if(tab==="admin")rr()},er));
   unsubs.push(db.collection("expenses").onSnapshot(x=>{exps=x.docs.map(d=>d.data());if(tab==="admin")rr()},er));
   unsubs.push(db.collection("settings").doc("salesmen").onSnapshot(x=>{regs=x.exists&&Array.isArray(x.data().names)?x.data().names:[];if(tab==="admin"&&(sub==="delivery"||sub==="sales"))rr()},er));
   unsubs.push(db.collection("settings").doc("udhar").onSnapshot(x=>{udh=x.exists&&Array.isArray(x.data().list)?x.data().list:[];ulLoaded=true;if(tab==="admin"&&sub==="udhar")rr()},er));
   unsubs.push(db.collection("settings").doc("stockin").onSnapshot(x=>{if(x.exists){stStart=x.data().start||0;stin=Array.isArray(x.data().list)?x.data().list:[]}else{stStart=null;stin=[]}stLoaded=true;if(tab==="admin"&&sub==="stock")rr()},er));
   unsubs.push(db.collection("settings").doc("costs").onSnapshot(x=>{costs=x.exists?x.data():{};if(tab==="admin"&&sub==="profit")rr()},er))}
  render()});
})();
if("serviceWorker" in navigator)navigator.serviceWorker.register("sw.js").catch(()=>{});
