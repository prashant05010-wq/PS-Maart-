/* PS Maart - Admin: Gift Cards ka EDIT / DELETE (sabhi purane aur naye) + banner offer ki settings.
   Har kaam server RPC se (admin_gift_*), jo admin check karta hai. dp-common.js zaruri. */
(function(){
  var PROMO_BOX=null;
  function e(v){return dpEsc(v);}
  function note(t,ok){var m=document.getElementById("gpAdMsg");if(m)dpMsg(m,t,ok?"ok":"bad");}
  function refreshSendList(){if(typeof loadSendGiftCardOptions==="function"){try{loadSendGiftCardOptions();}catch(_){}}}

  /* ---- gift cards ki list: ab Edit aur Delete ke saath ---- */
  window.loadGiftCards=async function(){
    var box=document.getElementById("giftCardsList");if(!box)return;
    box.innerHTML="Loading gift cards...";
    try{
      var list=await dpRpc("admin_gift_cards");
      if(!list.length){box.innerHTML="<div class='empty'>No gift cards found.</div>";return;}
      box.innerHTML='<div id="gpAdMsg"></div>'+list.map(function(c){
        var used=Number(c.balance)<Number(c.initial_balance);
        return '<div class="card"><h3>🎟️ '+e(c.code)+'</h3>'
          +'<p><b>Initial:</b> '+dpInr(c.initial_balance)+' &nbsp; <b>Balance:</b> '+dpInr(c.balance)+(used?' <small>(use ho chuka)</small>':'')+'</p>'
          +'<p><b>Status:</b> <span class="status">'+e(c.status)+'</span> &nbsp; <b>Expiry:</b> '+(c.expires_at?dpDate(c.expires_at):"No expiry")+'</p>'
          +'<p><b>Customer:</b> '+e(c.user_email||c.user_name||(c.user_id?String(c.user_id).slice(0,8)+"…":"Abhi kisi ko nahi mila"))+'</p>'
          +'<button onclick="adminGiftEdit(\''+e(c.id)+'\','+Number(c.balance)+',\''+(c.expires_at?new Date(c.expires_at).toISOString().slice(0,10):"")+'\')">✏️ Edit</button> '
          +'<button style="color:#c62828" onclick="adminGiftDelete(\''+e(c.id)+'\',\''+e(c.code)+'\','+(used?1:0)+')">🗑️ Delete</button></div>';}).join("");
    }catch(x){box.innerHTML="❌ "+e(x.message)+" (08-gift-card-promo.sql chala hai?)";}
  };
  window.adminGiftEdit=async function(id,bal,exp){
    var b=prompt("Naya balance (₹):",bal);if(b===null)return;
    var d=prompt("Expiry date (YYYY-MM-DD), khali = kabhi nahi:",exp||"");if(d===null)return;
    try{await dpRpc("admin_gift_card_update",{p_id:String(id),p_balance:Number(b),p_expires:d.trim()?new Date(d.trim()+"T23:59:59").toISOString():null});await window.loadGiftCards();refreshSendList();note("Gift card badal gaya",true);}
    catch(x){alert("❌ "+x.message);}
  };
  window.adminGiftDelete=async function(id,code,used){
    if(!confirm("Gift card "+code+" hamesha ke liye delete karna hai?"))return;
    var force=false;
    if(used){if(!confirm("Ye card use ho chuka hai. Phir bhi delete karna hai?"))return;force=true;}
    try{await dpRpc("admin_gift_card_delete",{p_id:String(id),p_force:force});await window.loadGiftCards();refreshSendList();note("Gift card delete ho gaya",true);}
    catch(x){alert("❌ "+x.message.replace(/^USED:\s*/,""));}
  };

  /* ---- banner offer ki settings (amount aap badal sakte hain) ---- */
  window.adminGiftPromoInit=async function(){
    var sec=document.getElementById("giftCardsSection");if(!sec)return;
    if(!PROMO_BOX){PROMO_BOX=document.createElement("div");PROMO_BOX.id="gpPromoBox";var h=sec.querySelector("h2");(h&&h.nextSibling)?sec.insertBefore(PROMO_BOX,h.nextSibling):sec.appendChild(PROMO_BOX);}
    try{
      var d=await dpRpc("admin_gift_promo"),s=d.settings;
      PROMO_BOX.innerHTML='<div class="dp-card" style="background:#fff;border:1px solid #e6dac3;border-radius:14px;padding:16px;margin:0 0 16px"><h3>🎁 Banner Gift Card Offer</h3>'
        +'<div class="dp-hint">Jab customer home page ke Gift Card banner par click karke claim karta hai, usse itne ka gift card milta hai. Ek customer ek round me ek baar.</div>'
        +'<div id="gpPromoMsg"></div>'
        +'<label class="dp-l" style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="gpEn"'+(s.enabled?" checked":"")+'> Offer chalu</label>'
        +'<label class="dp-l">Title</label><input class="dp-in" id="gpTitle" value="'+e(s.title)+'">'
        +'<label class="dp-l">Har customer ko kitne ka gift card (₹)</label><input class="dp-in" id="gpAmt" type="number" min="1" value="'+e(s.amount)+'">'
        +'<label class="dp-l">Gift card kitne din valid</label><input class="dp-in" id="gpDays" type="number" min="1" max="365" value="'+e(s.valid_days)+'">'
        +'<label class="dp-l">Kitne customers ko mil sakta hai (kharcha limit)</label><input class="dp-in" id="gpMax" type="number" min="1" value="'+e(s.max_claims)+'">'
        +'<div class="dp-hint">Is round me abhi tak: '+d.claims+' customers ne liye (kul '+dpInr(d.claimed_amount)+'). Zyada se zyada kharcha: '+dpInr(Number(s.amount)*Number(s.max_claims))+'.</div>'
        +'<button class="dp-btn" onclick="adminGiftPromoSave()">Save karein</button> '
        +'<button class="dp-btn" style="background:#C9922E;color:#3B2416" onclick="adminGiftPromoNewRound()">Naya round (sab customers dobara le sakein)</button></div>';
    }catch(x){PROMO_BOX.innerHTML='<div class="dp-msg bad">'+e(x.message)+' (08-gift-card-promo.sql chala hai?)</div>';}
  };
  function pnote(t,ok){var m=document.getElementById("gpPromoMsg");if(m)dpMsg(m,t,ok?"ok":"bad");}
  window.adminGiftPromoSave=async function(){
    try{await dpRpc("admin_gift_promo_save",{p_enabled:document.getElementById("gpEn").checked,p_amount:Number(document.getElementById("gpAmt").value),p_valid_days:Number(document.getElementById("gpDays").value),p_max_claims:Number(document.getElementById("gpMax").value),p_title:document.getElementById("gpTitle").value});
      await window.adminGiftPromoInit();pnote("Save ho gaya",true);}catch(x){pnote(x.message,false);}
  };
  window.adminGiftPromoNewRound=async function(){
    if(!confirm("Naya round shuru karne par jinhone pehle gift card liya tha wo bhi dobara le sakenge. Pakka?"))return;
    try{await dpRpc("admin_gift_promo_new_round");await window.adminGiftPromoInit();pnote("Naya round shuru ho gaya",true);}catch(x){pnote(x.message,false);}
  };
})();
