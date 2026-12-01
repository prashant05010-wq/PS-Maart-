/* PS Maart - Gift Card banner offer (gift-cards.html). Banner se aane par (#claim) popup khulta hai.
   Gift card server function claim_promo_gift_card se banta hai: ek customer ek baar, amount admin tay karta hai. */
(function(){
  function esc(v){return String(v==null?"":v).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#039;");}
  function inr(n){return "₹"+Number(n||0).toLocaleString("en-IN",{maximumFractionDigits:2});}
  function dt(v){return v?new Date(v).toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"}):"—";}
  var css=document.createElement("style");
  css.textContent=".gp-hero{background:linear-gradient(135deg,#3B2416,#5a3520);color:#F7F1E8;border:2px dashed #C9922E;border-radius:18px;padding:18px;margin:0 0 20px;display:flex;gap:14px;align-items:center;justify-content:space-between;flex-wrap:wrap;box-shadow:0 10px 26px rgba(59,36,22,.25)}"
   +".gp-hero .amt{font:800 38px Georgia,serif;color:#f0bd50;line-height:1}.gp-hero small{color:#eadfcb;display:block;margin-top:4px}"
   +".gp-btn{padding:13px 18px;border:0;border-radius:10px;background:#C9922E;color:#3B2416;font-weight:800;font-size:16px;cursor:pointer;text-decoration:none;display:inline-block}"
   +".gp-ov{position:fixed;inset:0;background:rgba(30,18,10,.65);z-index:9999;display:none;align-items:center;justify-content:center;padding:16px}.gp-ov.on{display:flex}"
   +".gp-modal{background:#F7F1E8;border-radius:20px;max-width:380px;width:100%;overflow:hidden;box-shadow:0 20px 50px rgba(0,0,0,.4);text-align:center}"
   +".gp-modal .top{background:linear-gradient(135deg,#3B2416,#5a3520);color:#f0bd50;padding:22px 16px}.gp-modal .top b{font:800 46px Georgia,serif;display:block;line-height:1}"
   +".gp-modal .body{padding:18px;color:#3B2416}.gp-modal .body p{margin:6px 0;font-size:14px}"
   +".gp-code{display:inline-block;padding:8px 14px;border:1px dashed #C9922E;border-radius:8px;font-weight:800;letter-spacing:1.5px;background:#fff;margin:6px 0}"
   +".gp-x{background:none;border:0;color:#7c6a58;margin-top:8px;font-size:14px;cursor:pointer}";
  document.head.appendChild(css);

  var P=null, ov=null, host=null;

  async function user(){try{var r=await supabaseClient.auth.getUser();return r.data&&r.data.user;}catch(_){return null;}}

  function renderHero(){
    if(!host)return;
    if(!P||!P.enabled){host.innerHTML="";return;}
    host.innerHTML='<div class="gp-hero"><div><div class="amt">'+inr(P.amount)+' Gift Card</div><small>'+esc(P.title||"PS Maart Gift Card")+' · har customer ke liye, ek baar</small></div>'
      +(P.claimed?'<span class="gp-btn" style="background:#e3f4e7;color:#188038">✓ Aap le chuke hain</span>':'<button class="gp-btn" id="gpOpen">Claim karein</button>')+'</div>';
    var b=document.getElementById("gpOpen");if(b)b.onclick=open;
  }

  function modal(html){ov.querySelector(".gp-modal").innerHTML=html;}
  async function open(){
    ov.classList.add("on");
    var u=await user();
    if(!P||!P.enabled){modal('<div class="top"><small>PS Maart</small><b>Offer band hai</b></div><div class="body"><p>Ye gift card offer abhi chalu nahi hai.</p><button class="gp-x" id="gpClose">Theek hai</button></div>');bind();return;}
    var top='<div class="top"><small>'+esc(P.title||"PS Maart Gift Card")+'</small><b>'+inr(P.amount)+'</b></div>';
    if(!u){modal(top+'<div class="body"><p>Gift card paane ke liye pehle login karein.</p><a class="gp-btn" href="login.html" style="width:100%;box-sizing:border-box;margin-top:8px">Login karein</a><br><button class="gp-x" id="gpClose">Baad me</button></div>');bind();return;}
    if(P.claimed){modal(top+'<div class="body"><p>Aap ye gift card pehle hi le chuke hain.</p><p style="font-size:13px;color:#7c6a58">Neeche "My Gift Cards" me dekhein.</p><button class="gp-x" id="gpClose">Theek hai</button></div>');bind();return;}
    modal(top+'<div class="body"><p><b>Aapke liye '+inr(P.amount)+' ka gift card</b></p><p style="font-size:13px;color:#7c6a58">Checkout par is balance se paise kat jayenge. Ek customer ek baar. '+esc(P.valid_days)+' din tak valid.</p><button class="gp-btn" id="gpGo" style="width:100%;margin-top:10px">Gift card paayein</button><br><button class="gp-x" id="gpClose">Baad me</button></div>');
    bind();
    document.getElementById("gpGo").onclick=claim;
  }
  function bind(){var c=document.getElementById("gpClose");if(c)c.onclick=function(){ov.classList.remove("on");};}

  async function claim(){
    var b=document.getElementById("gpGo");if(b){b.disabled=true;b.textContent="Ho raha hai...";}
    var r=await supabaseClient.rpc("claim_promo_gift_card");
    if(r.error||!r.data||r.data.success!==true){
      var m=(r.error&&r.error.message)||"Gift card nahi mil paya.";
      modal('<div class="top"><small>PS Maart</small><b>Maaf kijiye</b></div><div class="body"><p>'+esc(m)+'</p><button class="gp-x" id="gpClose">Theek hai</button></div>');bind();return;
    }
    var d=r.data;
    modal('<div class="top"><small>Badhai ho! 🎉</small><b>'+inr(d.amount)+'</b></div><div class="body"><p><b>Aapka gift card taiyar hai</b></p><div class="gp-code">'+esc(d.code)+'</div><p style="font-size:13px;color:#7c6a58">Valid: '+esc(dt(d.expires_at))+'. Checkout par use karein.</p><a class="gp-btn" href="products.html" style="width:100%;box-sizing:border-box;margin-top:8px">Shopping shuru karein</a><br><button class="gp-x" id="gpClose">Band karein</button></div>');
    bind();
    P.claimed=true;renderHero();
    if(typeof loadGiftCards==="function"){try{loadGiftCards();}catch(_){}}
  }

  async function run(){
    if(typeof supabaseClient==="undefined")return;
    var anchor=document.querySelector(".redeem-box");if(!anchor)return;
    host=document.createElement("div");anchor.parentNode.insertBefore(host,anchor);
    ov=document.createElement("div");ov.className="gp-ov";ov.innerHTML='<div class="gp-modal" role="dialog" aria-label="Gift card"></div>';document.body.appendChild(ov);
    ov.addEventListener("click",function(e){if(e.target===ov)ov.classList.remove("on");});
    try{var r=await supabaseClient.rpc("public_gift_promo");P=r.data||null;}catch(_){P=null;}
    renderHero();
    if(location.hash==="#claim")open();   /* banner se aaye: popup turant */
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",run);else run();
})();
