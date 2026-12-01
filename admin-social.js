/* PS Maart Admin - Social Links (Facebook / Instagram / YouTube / X). Sirf admin; server RPC admin check karta hai. */
(function(){
  var E=dpEsc,F=[["facebook","Facebook","https://www.facebook.com/aapka-page"],["instagram","Instagram","https://www.instagram.com/aapka_id"],
                 ["youtube","YouTube","https://www.youtube.com/@aapka-channel"],["x","X (Twitter)","https://x.com/aapka_id"]];
  function friendly(m){m=String(m||"");
    if(/could not find the function|does not exist|schema cache/i.test(m))return "SOCIAL-LINKS.sql abhi run nahi hua. Supabase > SQL Editor me chalayein. ("+m+")";
    return m;}
  window.adminSocInit=async function(){
    var r=document.getElementById("socRoot");if(!r)return;r.innerHTML="Loading...";
    try{
      var l=await dpRpc("get_social_links")||{};
      r.innerHTML='<div class="dp-card" style="max-width:560px"><div class="dp-hint">Jis account ka link khali chhodenge wo icon website par nahi dikhega. Link ban jaye to yahan daal kar Save dabayein, website par apne aap aa jayega (5 minute tak purana cache dikh sakta hai).</div>'
        +F.map(function(f){return '<label class="dp-l">'+E(f[1])+' link</label><input class="dp-in" id="soc_'+f[0]+'" type="url" maxlength="300" placeholder="'+E(f[2])+'" value="'+E(l[f[0]]||"")+'">';}).join("")
        +'<div id="socMsg" style="margin-top:10px"></div><button class="dp-btn gold" style="margin-top:12px" onclick="adminSocSave()">Save links</button></div>';
    }catch(e){r.innerHTML='<div class="dp-msg bad">'+E(friendly(e.message))+'</div>';}
  };
  window.adminSocSave=async function(){
    var o={};F.forEach(function(f){o[f[0]]=document.getElementById("soc_"+f[0]).value.trim();});
    try{await dpRpc("admin_set_social_links",{p_links:o});try{sessionStorage.removeItem("psSocialV1");}catch(_){}dpMsg("socMsg","Save ho gaya ✅","ok");}
    catch(e){dpMsg("socMsg",friendly(e.message),"bad");}
  };
})();
