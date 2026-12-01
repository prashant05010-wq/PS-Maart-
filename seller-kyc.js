/* PS Maart - Seller KYC (PAN / GST / bank) aur tax summary. Sab check server RPC me hota hai (seller_kyc_submit). */
(function(){
  function esc(v){return String(v==null?"":v).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#039;");}
  function inr(n){return "₹"+Number(n||0).toLocaleString("en-IN",{maximumFractionDigits:2});}
  var root=document.getElementById("kcRoot"),D=null;
  var STATES=["Andhra Pradesh","Arunachal Pradesh","Assam","Bihar","Chhattisgarh","Goa","Gujarat","Haryana","Himachal Pradesh","Jharkhand","Karnataka","Kerala","Madhya Pradesh","Maharashtra","Manipur","Meghalaya","Mizoram","Nagaland","Odisha","Punjab","Rajasthan","Sikkim","Tamil Nadu","Telangana","Tripura","Uttar Pradesh","Uttarakhand","West Bengal","Delhi","Jammu and Kashmir","Ladakh","Chandigarh","Puducherry"];
  var ENT={individual:"Individual",proprietorship:"Proprietorship (apne naam par dukaan)",huf:"HUF",partnership:"Partnership firm",llp:"LLP",company:"Private/Public Limited Company"};
  var GST={registered:"GST registered hoon (GSTIN hai)",exempt_small:"GST nahi hai (chhota seller, sirf apne state me saman bechta hoon)",none:"GST nahi hai"};

  function banner(d){
    var m={verified:['ok','✓ Aapki KYC verify ho gayi hai.'],pending:['wait','KYC admin ki jaanch me hai.'],rejected:['bad','KYC reject hui: '+esc(d.admin_note||'')+' Kripya sahi karke dobara bhejein.'],not_submitted:['wait','Abhi KYC nahi bhari. Payout se pehle bharna zaroori ho sakta hai.']}[d.status]||['wait',esc(d.status)];
    return '<div class="sr-card"><span class="sr-pill '+(m[0]==="ok"?"ok":m[0]==="bad"?"bad":"wait")+'">'+m[1]+'</span></div>';
  }
  function sel(id,obj,cur){return '<select id="'+id+'">'+Object.keys(obj).map(function(k){return '<option value="'+k+'"'+(k===cur?' selected':'')+'>'+esc(obj[k])+'</option>';}).join("")+'</select>';}

  function draw(d,t){
    var h=banner(d);
    if(t&&!t.error){
      h+='<div class="sr-card"><h3>Is saal ka tax hisaab (anumaan)</h3><div class="sr-grid">'
        +'<div class="sr-stat"><small>Bikri (shuru: '+esc(t.from)+')</small><b>'+inr(t.gross)+'</b></div>'
        +'<div class="sr-stat"><small>GST TCS (aapke GST account me credit)</small><b>'+inr(t.tcs)+'</b></div>'
        +'<div class="sr-stat"><small>Income-tax TDS (aapke PAN me credit)</small><b>'+inr(t.tds)+'</b></div></div>'
        +'<div class="sr-note">Ye PS Maart ke hisaab se anumaan hai. TCS GST portal par aur TDS 26AS/AIS me dikhta hai. Final hisaab apne CA se milayein.</div></div>';
    }
    h+='<div class="sr-card"><h3>KYC aur bank jaankari</h3><small>Jaankari sahi rakhein. Galat jaankari par payout ruk sakta hai. Aadhaar number hum nahi maangte.</small>'
      +'<label>Kanooni naam (jaise PAN par hai)</label><input id="kLegal" value="'+esc(d.legal_name||"")+'" maxlength="100">'
      +'<label>Aap kaun hain?</label>'+sel("kEnt",ENT,d.entity_type||"proprietorship")
      +'<div class="row"><div><label>PAN</label><input id="kPan" value="'+esc(d.pan||"")+'" maxlength="10" style="text-transform:uppercase"></div>'
      +'<div><label>GST ki sthiti</label>'+sel("kGstType",GST,d.gst_type||"none")+'</div></div>'
      +'<label>GSTIN (agar hai)</label><input id="kGstin" value="'+esc(d.gstin||"")+'" maxlength="15" style="text-transform:uppercase">'
      +'<label>Pata</label><textarea id="kAddr" rows="2" maxlength="300">'+esc(d.address||"")+'</textarea>'
      +'<div class="row"><div><label>Shehar</label><input id="kCity" value="'+esc(d.city||"")+'" maxlength="60"></div>'
      +'<div><label>Pincode</label><input id="kPin" value="'+esc(d.pincode||"")+'" maxlength="6" inputmode="numeric"></div></div>'
      +'<label>State</label><select id="kState"><option value="">State chuniye</option>'+STATES.map(function(s){return '<option'+(s===d.state?' selected':'')+'>'+esc(s)+'</option>';}).join("")+'</select>'
      +'<label>Bank account holder ka naam</label><input id="kHolder" value="'+esc(d.bank_holder||"")+'" maxlength="100">'
      +'<div class="row"><div><label>Bank account number</label><input id="kAcc" inputmode="numeric" maxlength="18" placeholder="'+esc(d.bank_account_masked||"")+'" autocomplete="off"></div>'
      +'<div><label>IFSC</label><input id="kIfsc" value="'+esc(d.ifsc||"")+'" maxlength="11" style="text-transform:uppercase"></div></div>'
      +(d.bank_account_masked?'<small>Surakshit rakhne ke liye purana account number chhupa hai ('+esc(d.bank_account_masked)+'). Badalna ho to naya poora number likhein.</small>':'')
      +'<button class="sr-btn gold" id="kSave" style="width:100%">'+(d.exists?"Dobara jaanch ke liye bhejein":"KYC bhejein")+'</button><div id="kMsg"></div></div>';
    root.innerHTML=h;
    document.getElementById("kSave").onclick=save;
  }

  async function save(){
    var m=document.getElementById("kMsg"),b=document.getElementById("kSave");
    function say(t,ok){m.className="kc-msg "+(ok?"ok":"bad");m.textContent=t;}
    var acc=document.getElementById("kAcc").value.replace(/\s/g,"");
    if(!acc){say("Bank account number likhein (poora).",false);return;}
    b.disabled=true;
    try{
      var r=await supabaseClient.rpc("seller_kyc_submit",{
        p_legal_name:document.getElementById("kLegal").value,p_entity_type:document.getElementById("kEnt").value,
        p_pan:document.getElementById("kPan").value,p_gstin:document.getElementById("kGstin").value||null,p_gst_type:document.getElementById("kGstType").value,
        p_address:document.getElementById("kAddr").value,p_city:document.getElementById("kCity").value,p_state:document.getElementById("kState").value,p_pincode:document.getElementById("kPin").value,
        p_bank_holder:document.getElementById("kHolder").value,p_bank_account:acc,p_ifsc:document.getElementById("kIfsc").value});
      if(r.error)throw new Error(r.error.message);
      await load();
      var mm=document.getElementById("kMsg");if(mm){mm.className="kc-msg ok";mm.textContent="KYC bhej di gayi. Admin jaanch karega.";}
    }catch(e){say(e.message,false);b.disabled=false;}
  }

  async function load(){
    try{
      var au=await supabaseClient.auth.getUser();
      if(!au.data||!au.data.user){location.replace("login.html");return;}
      var a=await supabaseClient.rpc("seller_kyc_get");if(a.error)throw new Error(a.error.message);
      if(a.data&&a.data.error)throw new Error(a.data.error);
      var t=null;try{var tr=await supabaseClient.rpc("seller_tax_summary");t=tr.data;}catch(_){}
      D=a.data;draw(D,t);
    }catch(e){root.innerHTML='<div class="sr-card">Load nahi ho paya ('+esc(e.message)+'). Thodi der baad try karein.</div>';}
  }
  load();
})();
