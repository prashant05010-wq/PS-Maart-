/* PS Maart - Admin: Seller KYC verify + TCS/TDS report. Har kaam server RPC (admin_kyc_*, admin_tax_*) se. dp-common.js zaruri. */
(function(){
  var ROOT, FILTER="pending", SEARCH="";
  function e(v){return dpEsc(v);}
  function msg(t,ok){var m=document.getElementById("kyMsg");if(m)dpMsg(m,t,ok?"ok":"bad");}
  function pad(n){return String(n).padStart(2,"0");}
  function today(){var d=new Date();return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());}
  function monthStart(){var d=new Date();return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-01";}
  var ST={pending:"Jaanch baaki",verified:"Verified",rejected:"Reject"};

  window.adminKycInit=function(){ROOT=document.getElementById("kyRoot");if(!ROOT)return;load();};

  async function load(){
    try{
      var s=await dpRpc("admin_tax_settings");
      var k=await dpRpc("admin_kyc_list",{p_status:FILTER||null,p_search:SEARCH||null,p_limit:150});
      draw(s,k);
    }catch(x){ROOT.innerHTML='<div class="dp-msg bad">'+e(x.message)+' (10-seller-kyc-tax.sql chala hai?)</div>';}
  }
  function inp(id,l,v,step){return '<label class="dp-l">'+l+'</label><input class="dp-in" id="'+id+'" type="number" step="'+(step||"0.001")+'" value="'+e(v)+'">';}

  function draw(s,k){
    var h='<div id="kyMsg"></div>';
    h+='<div class="dp-card"><h3>Tax ki dar (CA se confirm karke badlein)</h3>'
      +inp("tsTcs","GST TCS % (e-commerce operator, abhi 0.5)",s.tcs_rate)+inp("tsTds","Income-tax TDS % (e-commerce, abhi 0.1)",s.tds_rate)
      +inp("tsNo","TDS % agar seller ka PAN na ho",s.tds_no_pan_rate)+inp("tsTh","Individual/HUF ke liye saal ki bikri ki seema ₹ (isse kam par TDS nahi)",s.tds_threshold,"1")
      +inp("tsGst","Keemat me GST kitna % maanein (0 = alag nahi karna)",s.gst_assumed_rate,"0.01")
      +'<div class="dp-hint">Ye dar sirf report ke hisaab ke liye hain. Seller ke wallet ya payout ki rakam in se apne aap kam nahi hoti.</div>'
      +'<button class="dp-btn" onclick="adminTaxSave()">Save karein</button></div>';

    h+='<div class="dp-card"><h3>TCS / TDS report</h3><div class="dp-hint">Bikri tab ginti hoti hai jab order deliver ho, cancel na ho aur return pending na ho. GSTR-8 aur 26Q ke liye CA ko ye CSV dein.</div>'
      +'<label class="dp-l">Se</label><input class="dp-in" id="txFrom" type="date" value="'+monthStart()+'">'
      +'<label class="dp-l">Tak</label><input class="dp-in" id="txTo" type="date" value="'+today()+'">'
      +'<button class="dp-btn" onclick="adminTaxRun()">Report dikhayein</button><div id="txOut"></div></div>';

    h+='<div class="dp-card"><h3>Seller KYC ('+k.length+')</h3>'
      +'<select class="dp-in" id="kyFilter" onchange="adminKycFilter()"><option value="">Sabhi</option>'+Object.keys(ST).map(function(x){return '<option value="'+x+'"'+(x===FILTER?" selected":"")+'>'+ST[x]+'</option>';}).join("")+'</select>'
      +'<input class="dp-in" id="kySearch" placeholder="Shop / naam / PAN" value="'+e(SEARCH)+'" onkeydown="if(event.key===\'Enter\')adminKycSearch()"><button class="dp-btn" onclick="adminKycSearch()">Search</button>'
      +(k.length?k.map(function(x){
        return '<div style="border:1px solid #e6dac3;border-radius:12px;padding:12px;margin-top:10px;background:#fff">'
          +'<b>'+e(x.shop_name||"—")+'</b> · <span class="status">'+e(ST[x.status]||x.status)+'</span>'
          +(Number(x.same_pan_other_sellers)>0?' <span style="color:#c62828;font-weight:700">⚠ Ye PAN '+x.same_pan_other_sellers+' aur seller par bhi hai</span>':"")
          +'<div style="font-size:13px;margin-top:6px;line-height:1.6">'
          +'<b>Naam:</b> '+e(x.legal_name)+' ('+e(x.entity_type)+')<br><b>PAN:</b> '+e(x.pan)+' &nbsp; <b>GST:</b> '+e(x.gst_type)+(x.gstin?' '+e(x.gstin):"")+'<br>'
          +'<b>Pata:</b> '+e(x.address)+', '+e(x.city)+', '+e(x.state)+' '+e(x.pincode)+'<br>'
          +'<b>Bank:</b> '+e(x.bank_holder)+' · A/c '+e(x.bank_account)+' · '+e(x.ifsc)
          +(x.admin_note?'<br><b>Note:</b> '+e(x.admin_note):"")+'</div>'
          +(x.status!=="verified"?'<button onclick="adminKycDecide(\''+e(x.seller_id)+'\',\'verify\')">✓ Verify</button> ':"")
          +'<button style="color:#c62828" onclick="adminKycDecide(\''+e(x.seller_id)+'\',\'reject\')">Reject</button></div>';}).join(""):'<div class="dp-hint" style="margin-top:10px">Koi record nahi</div>')
      +'<div class="dp-hint">Bank/PAN ki jaankari sirf admin dekh sakta hai. Verify se pehle PAN aur naam ko sarkari record se mila lein.</div></div>';
    ROOT.innerHTML=h;
  }

  window.adminTaxSave=async function(){
    try{await dpRpc("admin_tax_settings_save",{p_tcs:Number(document.getElementById("tsTcs").value),p_tds:Number(document.getElementById("tsTds").value),p_tds_no_pan:Number(document.getElementById("tsNo").value),p_threshold:Number(document.getElementById("tsTh").value),p_gst_assumed:Number(document.getElementById("tsGst").value)});msg("Tax ki dar save ho gayi",true);}
    catch(x){msg(x.message,false);}
  };
  var LAST=null;
  window.adminTaxRun=async function(){
    var out=document.getElementById("txOut");out.innerHTML="Loading...";
    try{
      var r=await dpRpc("admin_tax_report",{p_from:document.getElementById("txFrom").value,p_to:document.getElementById("txTo").value});LAST=r;
      var t=r.totals;
      out.innerHTML='<div class="dp-hint" style="margin-top:8px"><b>Kul:</b> Bikri '+dpInr(t.gross)+' · Taxable '+dpInr(t.taxable)+' · TCS '+dpInr(t.tcs)+' · TDS '+dpInr(t.tds)+'</div>'
        +'<button class="dp-btn" onclick="adminTaxCsv()">CSV export</button><div style="overflow-x:auto"><table class="dp-table" style="width:100%;font-size:12.5px"><tr><th>Shop</th><th>PAN</th><th>KYC</th><th>Bikri</th><th>TCS</th><th>TDS %</th><th>TDS</th><th>Saal ki bikri</th></tr>'
        +(r.rows.length?r.rows.map(function(x){return '<tr><td>'+e(x.shop_name)+'</td><td>'+e(x.pan||"—")+'</td><td>'+e(x.kyc_status)+'</td><td>'+dpInr(x.gross)+'</td><td>'+dpInr(x.tcs)+'</td><td>'+e(x.tds_rate)+(x.tds_exempt?' (chhoot)':'')+'</td><td>'+dpInr(x.tds)+'</td><td>'+dpInr(x.fy_gross)+'</td></tr>';}).join(""):'<tr><td colspan="8">Is samay me koi bikri nahi</td></tr>')+'</table></div>';
    }catch(x){out.innerHTML='<div class="dp-msg bad">'+e(x.message)+'</div>';}
  };
  window.adminTaxCsv=function(){
    if(!LAST)return;
    var cols=["seller_id","shop_name","pan","entity_type","kyc_status","gross","taxable","tcs","tds_rate","tds","fy_gross","tds_exempt"];
    function cell(v){v=v==null?"":String(v);if(/^[=+\-@\t\r]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"';}
    var csv=[cols.join(",")].concat(LAST.rows.map(function(r){return cols.map(function(c){return cell(r[c]);}).join(",");})).join("\r\n");
    var a=document.createElement("a");a.href=URL.createObjectURL(new Blob(["\ufeff"+csv],{type:"text/csv"}));a.download="tcs-tds-"+document.getElementById("txFrom").value+"_"+document.getElementById("txTo").value+".csv";document.body.appendChild(a);a.click();a.remove();
  };
  window.adminKycFilter=function(){FILTER=document.getElementById("kyFilter").value;load();};
  window.adminKycSearch=function(){SEARCH=document.getElementById("kySearch").value.trim();load();};
  window.adminKycDecide=async function(id,d){
    var note=null;
    if(d==="reject"){note=prompt("Reject ki wajah likhein (5+ akshar):");if(note===null)return;}
    else if(!confirm("PAN aur naam mila liya? Verify karein?"))return;
    try{await dpRpc("admin_kyc_decide",{p_seller:id,p_decision:d,p_note:note});await load();msg(d==="verify"?"Verify ho gaya":"Reject ho gaya",true);}catch(x){msg(x.message,false);}
  };
})();
