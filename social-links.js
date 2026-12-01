/* PS Maart - Social icons (Facebook, Instagram, YouTube, X).
   Links admin dashboard > "Social Links" tab se set hote hain. Khali link wala icon nahi dikhta;
   koi bhi link na ho to kuch bhi nahi dikhta. Is file me koi secret nahi (anon key public hoti hai). */
(function(){
  var URL_="https://nctscffhnztscczjxhat.supabase.co",KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5jdHNjZmZobnp0c2Njemp4aGF0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTA0NDM0MjUsImV4cCI6MjEwNjAxOTQyNX0.1bR1XER2te7enAtKXaRdTqPnsigh3VJyCLXVbPjKKWw",CK="psSocialV1";
  var ICONS={
    facebook:'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.6-1.5h1.5V4.4c-.3 0-1.2-.1-2.2-.1-2.3 0-3.9 1.400-3.9 4v2.200H7.900v3h2.600V21z"/></svg>',
    instagram:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="4.500" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="3.700" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="16.800" cy="7.200" r="1.200" fill="currentColor"/></svg>',
    youtube:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6" width="18" height="12" rx="3.500" fill="currentColor"/><path d="M10.200 9.300v5.400l4.600-2.700z" fill="#000"/></svg>',
    x:'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M17.800 4h2.700l-5.900 6.700L21.500 20h-5.400l-4.300-5.600L6.900 20H4.200l6.300-7.200L3.700 4h5.500l3.900 5.100zm-.9 14.400h1.500L8.400 5.500H6.800z"/></svg>'
  };
  var NAMES={facebook:"Facebook",instagram:"Instagram",youtube:"YouTube",x:"X (Twitter)"};
  var OK={facebook:/^https:\/\/(www\.|m\.)?(facebook\.com|fb\.com)\//i,instagram:/^https:\/\/(www\.)?instagram\.com\//i,
          youtube:/^https:\/\/(www\.|m\.)?(youtube\.com|youtu\.be)\//i,x:/^https:\/\/(www\.)?(x\.com|twitter\.com)\//i};

  function css(){
    if(document.getElementById("psSocialCss"))return;
    var s=document.createElement("style");s.id="psSocialCss";
    s.textContent=".ps-social{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:10px;margin:0 0 12px}"
    +".ps-social small{width:100%;text-align:center;color:#bfae93;font-size:12px;letter-spacing:.3px}"
    +".ps-social .ps-soc{display:inline-flex!important;align-items:center;justify-content:center;width:38px;height:38px;margin:0!important;border-radius:50%;"
    +"background:#000;color:#fff!important;border:1.5px solid #C9922E;text-decoration:none!important;transition:background .2s,color .2s,transform .2s}"
    +".ps-social .ps-soc svg{width:20px;height:20px;display:block}"
    +".ps-social a.ps-soc:hover,.ps-social a.ps-soc:focus-visible{background:#C9922E;color:#000!important;transform:translateY(-2px)}"
    +".ps-social .ps-soc.off{opacity:.5;cursor:default}";
    document.head.appendChild(s);
  }
  function build(links){
    links=links||{};
    var host=document.querySelector(".footer-bottom")||document.querySelector("footer");
    if(!host||host.querySelector(".ps-social"))return;
    css();
    var box=document.createElement("div");box.className="ps-social";
    var lab=document.createElement("small");lab.textContent="Follow PS Maart";box.appendChild(lab);
    Object.keys(NAMES).forEach(function(k){
      var u=links[k],live=u&&OK[k].test(u),a=document.createElement(live?"a":"span");
      a.className="ps-soc";a.innerHTML=ICONS[k];a.title=NAMES[k]+(live?"":" - coming soon");
      if(live){a.href=u;a.target="_blank";a.rel="noopener noreferrer";a.setAttribute("aria-label","PS Maart on "+NAMES[k]);}
      else{a.setAttribute("aria-label",NAMES[k]+" coming soon");a.setAttribute("aria-disabled","true");a.classList.add("off");}
      box.appendChild(a);
    });
    host.insertBefore(box,host.firstChild);
  }
  function run(){
    var c=null;try{c=JSON.parse(sessionStorage.getItem(CK)||"null");}catch(_){}
    if(c&&Date.now()-c.t<300000){build(c.l);return;}
    fetch(URL_+"/rest/v1/rpc/get_social_links",{method:"POST",headers:{apikey:KEY,Authorization:"Bearer "+KEY,"Content-Type":"application/json"},body:"{}"})
      .then(function(r){return r.ok?r.json():null;})
      .then(function(l){if(l&&typeof l==="object"){try{sessionStorage.setItem(CK,JSON.stringify({t:Date.now(),l:l}));}catch(_){}build(l);}else build({});})
      .catch(function(){build({});});
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",run);else run();
})();
