/* PS Maart - Seller Rewards: do alag options ke cards (Refer & Earn / Growth Levels). Sirf dikhane ke liye; hisaab server karta hai. */
(function(){
  var IC={
    users:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    box:'<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="m3 8 9 5 9-5"/><path d="M12 13v8"/>',
    bag:'<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>',
    wallet:'<path d="M20 12V8a2 2 0 0 0-2-2H5a2 2 0 0 1 0-4h12"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/><path d="M18 12a2 2 0 0 0 0 4h4v-4z"/>',
    trophy:'<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0z"/>',
    share:'<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4"/><path d="m15.4 6.5-6.8 4"/>',
    check:'<path d="M20 6 9 17l-5-5"/>'
  };
  window.psIcon=function(n,size,color){return '<svg width="'+(size||22)+'" height="'+(size||22)+'" viewBox="0 0 24 24" fill="none" stroke="'+(color||"currentColor")+'" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(IC[n]||"")+'</svg>';};

  function esc(v){return String(v==null?"":v).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");}
  function draw(active,needed,reward){
    var box=document.getElementById("rewardOptions");if(!box)return;
    box.innerHTML='<div class="ro-grid">'
      +'<a class="ro-card'+(active==="refer"?" on":"")+'" href="seller-refer.html"'+(active==="refer"?' aria-current="page"':'')+'>'
        +'<div class="ro-top"><span class="ro-ic">'+psIcon("users",24)+'</span><span class="ro-tag">Option 1</span></div>'
        +'<h3>Seller Refer &amp; Earn</h3><div class="ro-amt">₹'+esc(reward)+'<small> reward</small></div>'
        +'<ul><li>Dusre seller ko refer karein <em>(Refer another seller)</em></li>'
        +'<li>Wo '+esc(needed)+' products live karke har ek ek baar becha, to...</li>'
        +'<li>Aapke wallet me <b>₹'+esc(reward)+'</b> <em>(Earn in your wallet)</em></li></ul>'
        +'<span class="ro-cta">'+(active==="refer"?"Aap yahan hain":"Refer &amp; Earn kholein →")+'</span></a>'
      +'<a class="ro-card'+(active==="levels"?" on":"")+'" href="seller-rewards.html"'+(active==="levels"?' aria-current="page"':'')+'>'
        +'<div class="ro-top"><span class="ro-ic">'+psIcon("trophy",24)+'</span><span class="ro-tag">Option 2</span></div>'
        +'<h3>Seller Growth Levels</h3><div class="ro-amt">Level<small> based rewards</small></div>'
        +'<ul><li>Products upload karke level badhayein <em>(Level up)</em></li>'
        +'<li>Har level par badge aur reward (existing rules)</li>'
        +'<li>Progress track karein aur agla level unlock karein</li></ul>'
        +'<span class="ro-cta">'+(active==="levels"?"Aap yahan hain":"Levels kholein →")+'</span></a></div>';
  }
  window.psRewardOptions=function(active){
    draw(active,10,100);                       /* turant dikhao, phir asli (admin ki set ki hui) values se badlo */
    try{
      if(window.supabaseClient)supabaseClient.rpc("seller_refer_progress").then(function(r){
        if(r&&r.data&&!r.data.error&&r.data.needed)draw(active,r.data.needed,r.data.reward);
      },function(){});
    }catch(e){}
  };
})();
