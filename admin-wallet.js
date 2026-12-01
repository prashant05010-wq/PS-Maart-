/* PS Maart Admin - Customer Wallet. Har kaam server RPC se; har RPC server par is_admin() check karta hai. */
(function(){
  var E=dpEsc,T="ov",SEARCH="",USER=null,FILTER="all",ADJ_KEY=null,CATS=null,EDIT=null;
  var TABS=[["ov","📊 Overview"],["wl","👛 Wallets"],["tx","🧾 Transactions"],["cb","💰 Cashback"]];
  var TYPES={order_reward:"Order reward",referral_reward:"Referral reward",cashback:"Cashback",order_refund:"Order refund",wallet_debit:"Wallet debit",wallet_credit:"Wallet credit",promo_bonus:"Promo bonus",admin_adjustment:"Admin adjustment",reward_reversal:"Reward reversal"};
  function J(a){return E(JSON.stringify(a));}
  function btn(t,fn,args,cls){return '<button class="dp-btn sm '+(cls||"")+'" onclick="'+fn+'('+(args||[]).map(J).join(",")+')">'+E(t)+'</button>';}
  function tbl(h,rows){return '<div class="dp-scroll"><table class="dp-table"><thead><tr>'+h.map(function(x){return '<th>'+E(x)+'</th>';}).join("")+'</tr></thead><tbody>'+(rows.length?rows.join(""):'<tr><td colspan="'+h.length+'">Kuch nahi mila</td></tr>')+'</tbody></table></div>';}
  function stat(l,v,g){return '<div class="dp-stat '+(g||"")+'"><small>'+E(l)+'</small><b>'+E(v)+'</b></div>';}
  function friendly(m){m=String(m||"");
    if(/could not find the function|does not exist|schema cache/i.test(m))return "Wallet ka SQL abhi run nahi hua. 01_wallet_migration.sql chalayein. ("+m+")";
    if(/Sirf admin/i.test(m))return "Server aapko admin nahi maan raha (is_admin() false).";return m;}
  function err(e){alert(friendly(e.message||e));}
  function dl(name,rows){
    var cell=function(v){v=String(v==null?"":v);if(/^[=+\-@\t\r]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"';};
    var csv="\ufeff"+rows.map(function(r){return r.map(cell).join(",");}).join("\r\n");
    var a=document.createElement("a");a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));a.download=name;document.body.appendChild(a);a.click();a.remove();
  }

  window.adminWlInit=function(){if(document.getElementById("wlRoot"))adminWlTab(T);};
  window.adminWlTab=function(t){T=t;draw();};
  async function draw(){
    var root=document.getElementById("wlRoot");if(!root)return;
    root.innerHTML='<div class="dp-pills" style="flex-wrap:wrap;gap:6px">'+TABS.map(function(t){return '<button style="flex:0 0 auto;padding:8px 12px" class="'+(t[0]===T?"on":"")+'" onclick="adminWlTab(\''+t[0]+'\')">'+t[1]+'</button>';}).join("")+'</div><div id="wlBody" style="margin-top:12px">Loading...</div>';
    var b=document.getElementById("wlBody");
    try{b.innerHTML=await ({ov:vOv,wl:vWl,tx:vTx,cb:vCb}[T])();}catch(e){b.innerHTML='<div class="dp-msg bad">'+E(friendly(e.message))+'</div>';}
  }

  /* ---------- Overview ---------- */
  async function vOv(){
    var o=await dpRpc("admin_wallet_overview"),s=o.suspicious||{},by=o.credited_by_type||{};
    var h='<div class="dp-grid">'+stat("Wallets",o.wallets)+stat("Cash balance",dpInr(o.cash_total))+stat("Reward balance",dpInr(o.reward_total))+stat("Order holds",dpInr(o.held_total),"gold")
      +stat("Cashback issued",dpInr(o.cashback_issued))+stat("Refunds to wallet",dpInr(o.refunds_issued))+stat("Pending pay-holds",o.pending_pay_holds)+stat("System errors (7d)",s.system_errors_7d||0)+'</div>';
    h+='<h3>Credits by type</h3>'+tbl(["Type","Amount"],Object.keys(by).map(function(k){return '<tr><td>'+E(TYPES[k]||k)+'</td><td>'+dpInr(by[k])+'</td></tr>';}));
    h+='<h3>🚩 Suspicious activity</h3>';
    h+='<h4>Flagged referrals (review ke liye)</h4>'+tbl(["Referral #","Referrer","Referred","Wajah"],(s.flagged_referrals||[]).map(function(x){return '<tr><td>'+E(x.id)+'</td><td>'+E(x.referrer_id)+'</td><td>'+E(x.referred_id)+'</td><td>'+E(x.reason||"")+'</td></tr>';}));
    h+='<h4>24 ghante me 5+ reward credits</h4>'+tbl(["Customer ID","Credits"],(s.many_credits_24h||[]).map(function(x){return '<tr><td>'+E(x.user_id)+'</td><td>'+E(x.credits)+'</td></tr>';}));
    h+='<h4>Badi admin adjustments (₹1000+, 30 din)</h4>'+tbl(["Txn","Customer","Type","Amount","Admin","Date"],(s.large_adjustments_30d||[]).map(function(x){return '<tr><td>'+E(x.txn)+'</td><td>'+E(x.user_id)+'</td><td>'+E(x.direction)+'</td><td>'+dpInr(x.amount)+'</td><td>'+E(x.by)+'</td><td>'+dpDate(x.at)+'</td></tr>';}));
    h+='<div class="dp-card" style="margin-top:14px"><h4>Unpaid wallet-hold orders saaf karein</h4><div class="dp-hint">Jo ONLINE orders itne ghante se unpaid hain aur jin par wallet hold hai, unhe cancel karke hold wapas free kar deta hai (stock bhi wapas).</div>'
      +'<div class="dp-row"><input class="dp-in" id="wlHrs" type="number" min="1" value="48" style="max-width:110px"><button class="dp-btn gold" onclick="adminWlExpire()">Cancel stale orders</button></div></div>';
    return h;
  }
  window.adminWlExpire=async function(){
    var hrs=Number(document.getElementById("wlHrs").value);
    if(!confirm(hrs+" ghante se purane unpaid wallet-hold orders cancel honge. Pakka?"))return;
    try{var r=await dpRpc("admin_wallet_expire_stale",{p_hours:hrs});alert(r.cancelled+" order cancel hue, hold free ho gaya.");}catch(e){err(e);}draw();
  };

  /* ---------- Wallets ---------- */
  async function vWl(){
    var h='<div class="dp-row"><input class="dp-in" id="wlQ" placeholder="Naam, email ya customer ID" value="'+E(SEARCH)+'" onkeydown="if(event.key===\'Enter\')adminWlSearch()"><button class="dp-btn gold" onclick="adminWlSearch()">Search</button></div>';
    if(USER){h+=await vUser();return h;}
    var r=await dpRpc("admin_wallet_list",{p_search:SEARCH||null,p_limit:100});
    h+=tbl(["Customer","Email","Cash","Reward","Hold","Txns",""],r.map(function(x){return '<tr><td>'+E(x.full_name||"-")+'<br><small>'+E(x.user_id)+'</small></td><td>'+E(x.email||"")+'</td><td>'+dpInr(x.cash_balance)+'</td><td>'+dpInr(x.reward_balance)+'</td><td>'+dpInr(x.held)+'</td><td>'+E(x.txns)+'</td><td>'+btn("Kholein","adminWlOpen",[x.user_id,x.full_name||x.email||""])+'</td></tr>';}));
    return h;
  }
  window.adminWlSearch=function(){SEARCH=document.getElementById("wlQ").value.trim();USER=null;draw();};
  window.adminWlOpen=function(id,name){USER={id:id,name:name};ADJ_KEY=(crypto.randomUUID?crypto.randomUUID():String(Date.now())+Math.random().toString(16).slice(2));draw();};
  window.adminWlBack=function(){USER=null;draw();};
  async function vUser(){
    var l=await dpRpc("admin_wallet_list",{p_search:USER.id,p_limit:1}),w=l[0]||{};
    var tx=await dpRpc("admin_wallet_txns",{p_user:USER.id,p_filter:"all",p_limit:200});
    var h='<div style="margin:10px 0">'+btn("← Wapas","adminWlBack",[],"line")+'</div><h3>'+E(USER.name)+'</h3><div class="dp-hint">'+E(USER.id)+'</div>'
      +'<div class="dp-grid">'+stat("Cash",dpInr(w.cash_balance))+stat("Reward",dpInr(w.reward_balance))+stat("Hold",dpInr(w.held),"gold")+'</div>'
      +'<div class="dp-card"><h4>Manual credit / debit</h4><div class="dp-hint">Server admin check, wajah, transaction record aur audit log ke saath. Ek baar me max ₹5000.</div>'
      +'<div class="dp-row"><select class="dp-in" id="adD"><option value="credit">Credit (jodna)</option><option value="debit">Debit (kaatna)</option></select><select class="dp-in" id="adB"><option value="cash">Cash balance</option><option value="reward">Reward balance</option></select></div>'
      +'<label class="dp-l" for="adA">Amount (₹)</label><input class="dp-in" id="adA" type="number" min="1" max="5000" step="0.01">'
      +'<label class="dp-l" for="adR">Wajah (zaroori)</label><input class="dp-in" id="adR" maxlength="200" placeholder="Jaise: delivery me deri ka compensation, ticket #123">'
      +'<button class="dp-btn gold" id="adGo" onclick="adminWlAdjust()">Confirm</button></div>'
      +'<div style="margin:10px 0">'+btn("⬇️ Is customer ka PDF","adminWlUserPdf",[],"line")+'</div><h4>Transactions</h4>'+txTable(tx);
    return h;
  }
  window.adminWlAdjust=async function(){
    var d=document.getElementById("adD").value,b=document.getElementById("adB").value,a=Number(document.getElementById("adA").value),r=document.getElementById("adR").value.trim();
    if(!(a>=1&&a<=5000))return alert("Amount 1 se 5000 ke beech ho.");
    if(r.length<5)return alert("Wajah likhein.");
    if(!confirm((d==="credit"?"Credit":"Debit")+" ₹"+a+" ("+b+") — "+USER.name+"?"))return;
    var go=document.getElementById("adGo");go.disabled=true;
    try{
      var res=await dpRpc("admin_wallet_adjust",{p_user:USER.id,p_direction:d,p_amount:a,p_reason:r,p_key:ADJ_KEY,p_bucket:b});
      alert(res.duplicate?"Ye request pehle ho chuki thi (dobara nahi lagi).":"Ho gaya ✓");
      ADJ_KEY=(crypto.randomUUID?crypto.randomUUID():String(Date.now())+Math.random().toString(16).slice(2));
    }catch(e){err(e);}
    draw();
  };

  /* ---------- Transactions ---------- */
  function txTable(r){return tbl(["Txn ID","Customer","Type","±","Amount","Status","Order","Description","Date"],r.map(function(x){
    return '<tr><td>'+E(x.txn_code)+'</td><td>'+E(x.full_name||x.email||x.user_id)+'</td><td>'+E(TYPES[x.txn_type]||x.txn_type)+'<br><small>'+E(x.bucket)+'</small></td><td>'+(x.direction==="credit"?"➕":"➖")+'</td><td>'+dpInr(x.amount)+'</td><td>'+E(x.status)+'</td><td>'+E(x.order_id||"")+'</td><td>'+E(x.description||"")+'</td><td>'+dpDate(x.created_at)+'</td></tr>';}));}
  async function vTx(){
    var F=[["all","All"],["credits","Credits"],["debits","Debits"],["cashback","Cashback"],["rewards","Rewards"],["referrals","Referrals"],["refunds","Refunds"],["admin","Admin adj."]];
    var r=await dpRpc("admin_wallet_txns",{p_user:null,p_filter:FILTER,p_limit:300});
    return '<div class="dp-pills" style="flex-wrap:wrap;gap:6px">'+F.map(function(f){return '<button style="flex:0 0 auto;padding:6px 10px" class="'+(f[0]===FILTER?"on":"")+'" onclick="adminWlFilter(\''+f[0]+'\')">'+f[1]+'</button>';}).join("")+'</div>'
      +'<div style="margin:10px 0">'+btn("⬇️ PDF export (latest 2000)","adminWlExport",[],"gold")+'</div>'+txTable(r);
  }
  window.adminWlFilter=function(f){FILTER=f;draw();};
  function loadScript(src){return new Promise(function(res,rej){var x=document.createElement("script");x.src=src;x.onload=res;x.onerror=function(){rej(new Error("PDF tool load nahi hua. Internet check karein."));};document.head.appendChild(x);});}
  async function pdf(fileName,title,sub,r){
    if(!(window.jspdf&&window.jspdf.jsPDF)){
      await loadScript("https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js");
      await loadScript("https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.8.2/jspdf.plugin.autotable.min.js");
    }
    var doc=new window.jspdf.jsPDF({orientation:"landscape",unit:"pt",format:"a4"}),W=doc.internal.pageSize.getWidth(),H=doc.internal.pageSize.getHeight();
    var lat=function(v){return String(v==null?"":v).replace(/[^\x20-\x7E]/g,"?");};
    var rs=function(n){return "Rs. "+Number(n||0).toLocaleString("en-IN",{minimumFractionDigits:2,maximumFractionDigits:2});};
    doc.setFillColor(59,36,22);doc.rect(0,0,W,60,"F");
    doc.setTextColor(240,189,80);doc.setFont("helvetica","bold");doc.setFontSize(18);doc.text("PS Maart - "+lat(title),36,28);
    doc.setFontSize(10);doc.setTextColor(255,243,207);doc.setFont("helvetica","normal");doc.text(lat(sub),36,46);
    doc.text("Generated: "+new Date().toLocaleString("en-IN")+"  |  Rows: "+r.length,W-36,46,{align:"right"});
    var cr=0,db=0;r.forEach(function(x){if(x.status==="completed"||x.status==="reversed"){if(x.direction==="credit")cr+=Number(x.amount);else db+=Number(x.amount);}});
    doc.setTextColor(59,36,22);doc.setFontSize(10);doc.text("Total credits: "+rs(cr)+"     Total debits: "+rs(db),36,80);
    doc.autoTable({startY:90,head:[["Date","Txn ID","Customer","Type","Credit","Debit","Status","Order","Description"]],
      body:r.map(function(x){var c=x.direction==="credit";return [new Date(x.created_at).toLocaleString("en-IN",{day:"2-digit",month:"short",year:"2-digit",hour:"2-digit",minute:"2-digit"}),lat(x.txn_code),lat(x.full_name||x.email||x.user_id),
        lat(TYPES[x.txn_type]||x.txn_type)+" ("+lat(x.bucket)+")",c?rs(x.amount):"",c?"":rs(x.amount),lat(x.status),x.order_id||"",lat(x.description||"")];}),
      styles:{fontSize:7,cellPadding:3,textColor:[59,36,22],overflow:"linebreak"},headStyles:{fillColor:[59,36,22],textColor:[240,189,80]},alternateRowStyles:{fillColor:[247,241,232]},
      columnStyles:{0:{cellWidth:68},1:{cellWidth:72},4:{halign:"right",cellWidth:58,textColor:[27,122,47]},5:{halign:"right",cellWidth:58,textColor:[179,38,30]},7:{cellWidth:36}},margin:{left:36,right:36,bottom:34}});
    var n=doc.internal.getNumberOfPages();
    for(var p=1;p<=n;p++){doc.setPage(p);doc.setFontSize(8);doc.setTextColor(124,106,88);doc.text("Confidential - PS Maart admin report",36,H-14);doc.text("Page "+p+" of "+n,W-36,H-14,{align:"right"});}
    doc.save(fileName);
  }
  window.adminWlExport=async function(){
    try{
      var r=await dpRpc("admin_wallet_txns",{p_user:null,p_filter:FILTER,p_limit:2000});
      if(!r.length)return alert("Export ke liye koi transaction nahi hai.");
      await pdf("ps-mart-wallet-transactions-"+FILTER+".pdf","Wallet Transactions Report","Filter: "+FILTER+" (latest 2000 tak)",r);
    }catch(e){err(e);}
  };
  window.adminWlUserPdf=async function(){
    try{
      var r=await dpRpc("admin_wallet_txns",{p_user:USER.id,p_filter:"all",p_limit:2000});
      if(!r.length)return alert("Is customer ka koi transaction nahi hai.");
      await pdf("wallet-statement-"+USER.id.slice(0,8)+".pdf","Customer Wallet Statement","Customer: "+USER.name+" ("+USER.id+")",r);
    }catch(e){err(e);}
  };

  /* ---------- Cashback campaigns ---------- */
  function lt(v){if(!v)return "";var d=new Date(v);if(isNaN(d))return "";d.setMinutes(d.getMinutes()-d.getTimezoneOffset());return d.toISOString().slice(0,16);}
  async function vCb(){
    if(!CATS){var c=await supabaseClient.from("categories").select("id,name").order("name");CATS=c.data||[];}
    var r=await dpRpc("admin_wallet_campaigns"),c=EDIT||{kind:"percent",scope:"all",category_ids:[],product_ids:[],active:false};
    var h='<div class="dp-card"><h4>'+(EDIT&&EDIT.id?"Campaign badlein":"Naya cashback campaign")+'</h4>'
     +'<label class="dp-l">Naam</label><input class="dp-in" id="cbN" maxlength="80" value="'+E(c.name||"")+'">'
     +'<div class="dp-row"><div style="flex:1"><label class="dp-l">Type</label><select class="dp-in" id="cbK"><option value="percent"'+(c.kind==="percent"?" selected":"")+'>Percentage (%)</option><option value="flat"'+(c.kind==="flat"?" selected":"")+'>Flat amount (₹)</option></select></div>'
     +'<div style="flex:1"><label class="dp-l">Value</label><input class="dp-in" id="cbV" type="number" min="0" step="0.01" value="'+E(c.value||"")+'"></div></div>'
     +'<div class="dp-row"><div style="flex:1"><label class="dp-l">Minimum order (₹)</label><input class="dp-in" id="cbM" type="number" min="0" value="'+E(c.min_order||0)+'"></div>'
     +'<div style="flex:1"><label class="dp-l">Max cashback (₹, khali = no limit)</label><input class="dp-in" id="cbX" type="number" min="0" value="'+E(c.max_cashback||"")+'"></div></div>'
     +'<label class="dp-l">Kin products par</label><select class="dp-in" id="cbS" onchange="adminWlScope()"><option value="all"'+(c.scope==="all"?" selected":"")+'>Saare products</option><option value="category"'+(c.scope==="category"?" selected":"")+'>Chuni hui categories</option><option value="product"'+(c.scope==="product"?" selected":"")+'>Chuni hui product IDs</option></select>'
     +'<div id="cbCatBox" style="display:none"><label class="dp-l">Categories (ek se zyada chun sakte hain)</label><select class="dp-in" id="cbC" multiple size="5">'+CATS.map(function(x){return '<option value="'+E(x.id)+'"'+((c.category_ids||[]).map(String).indexOf(String(x.id))>-1?" selected":"")+'>'+E(x.name)+'</option>';}).join("")+'</select></div>'
     +'<div id="cbPrdBox" style="display:none"><label class="dp-l">Product IDs (comma se alag)</label><input class="dp-in" id="cbP" value="'+E((c.product_ids||[]).join(","))+'"></div>'
     +'<div class="dp-row"><div style="flex:1"><label class="dp-l">Start</label><input class="dp-in" id="cbFrom" type="datetime-local" value="'+lt(c.starts_at)+'"></div><div style="flex:1"><label class="dp-l">End</label><input class="dp-in" id="cbTo" type="datetime-local" value="'+lt(c.ends_at)+'"></div></div>'
     +'<label style="display:block;margin:10px 0"><input type="checkbox" id="cbA"'+(c.active?" checked":"")+'> Campaign chalu (enable)</label>'
     +'<div class="dp-hint">Cashback tab milta hai jab order deliver ho jaye, hold period nikal jaye aur return na ho. Ek order par sirf ek (sabse zyada) campaign lagta hai.</div>'
     +'<button class="dp-btn gold" onclick="adminWlSaveCb()">Save</button>'+(EDIT?' <button class="dp-btn line" onclick="adminWlEditCb(null)">Cancel</button>':'')+'</div>';
    h+='<h3>Campaigns</h3>'+tbl(["#","Naam","Cashback","Min / Max","Scope","Dates","Status","Issued",""],r.map(function(x){
      return '<tr><td>'+E(x.id)+'</td><td>'+E(x.name)+'</td><td>'+(x.kind==="percent"?E(x.value)+"%":dpInr(x.value))+'</td><td>'+dpInr(x.min_order)+' / '+(x.max_cashback?dpInr(x.max_cashback):"—")+'</td><td>'+E(x.scope)+'</td><td>'+dpDay(x.starts_at)+' → '+dpDay(x.ends_at)+'</td><td>'+(x.active?"✅ ON":"⏸️ OFF")+'</td><td>'+dpInr(x.issued_amount)+' ('+E(x.issued_count)+')</td><td>'+btn("Edit","adminWlEditCb",[x])+' '+btn(x.active?"Band":"Chalu","adminWlToggleCb",[x.id,!x.active],"line")+'</td></tr>';}));
    setTimeout(function(){adminWlScope();},0);
    return h;
  }
  window.adminWlScope=function(){var s=document.getElementById("cbS");if(!s)return;document.getElementById("cbCatBox").style.display=s.value==="category"?"block":"none";document.getElementById("cbPrdBox").style.display=s.value==="product"?"block":"none";};
  window.adminWlEditCb=function(x){EDIT=x;draw();};
  window.adminWlToggleCb=async function(id,on){try{await dpRpc("admin_wallet_toggle_campaign",{p_id:id,p_active:on});}catch(e){err(e);}draw();};
  window.adminWlSaveCb=async function(){
    var v=function(i){return document.getElementById(i).value;};
    var cats=Array.prototype.slice.call(document.getElementById("cbC").selectedOptions).map(function(o){return Number(o.value);});
    var prods=v("cbP").split(",").map(function(s){return s.trim();}).filter(Boolean).map(Number);
    if(prods.some(function(n){return !Number.isInteger(n)||n<1;}))return alert("Product IDs sirf number hon, comma se alag.");
    try{
      await dpRpc("admin_wallet_save_campaign",{p_id:EDIT&&EDIT.id?EDIT.id:null,p_name:v("cbN"),p_kind:v("cbK"),p_value:Number(v("cbV")),p_min_order:Number(v("cbM")||0),
        p_max_cashback:v("cbX")?Number(v("cbX")):null,p_scope:v("cbS"),p_category_ids:cats,p_product_ids:prods,
        p_starts:v("cbFrom")?new Date(v("cbFrom")).toISOString():null,p_ends:v("cbTo")?new Date(v("cbTo")).toISOString():null,p_active:document.getElementById("cbA").checked});
      EDIT=null;alert("Save ho gaya ✓");
    }catch(e){err(e);}
    draw();
  };
})();
