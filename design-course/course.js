/* Everyday AI: interactive layer. Progress lives in localStorage under "aiw" (or DATA.key) and never leaves the browser. */
(()=>{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=v=>String(v??"").replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[m]));
const inl=s=>esc(s).replace(/\*\*(.+?)\*\*/g,"<strong>$1</strong>").replace(/\[([^\]]+)\]\((https:\/\/[^)\s]+)\)/g,'<a href="$2" target="_blank" rel="noopener">$1</a>');
const md=t=>String(t||"").trim().split(/\n\s*\n/).map(p=>{const l=p.split("\n");return l.every(x=>x.startsWith("- "))?"<ul>"+l.map(x=>"<li>"+inl(x.slice(2))+"</li>").join("")+"</ul>":"<p>"+inl(l.join(" "))+"</p>"}).join("");
const marks=s=>esc(s).replace(/(\[[^\]\n]+\])/g,"<mark>$1</mark>");
const still=matchMedia("(prefers-reduced-motion: reduce)").matches;
const DATA=JSON.parse($("#c-data").textContent),LS=DATA.lessons,L=DATA.lesson;
const K=DATA.key||"aiw",today=()=>new Date().toISOString().slice(0,10);

let S;try{S=JSON.parse(localStorage.getItem(K))||{}}catch(e){S={}}
if(typeof S!=="object"||Array.isArray(S))S={};
S.done=S.done&&typeof S.done==="object"?S.done:{};S.quiz=S.quiz||{};S.chk=S.chk||{};S.days=Array.isArray(S.days)?S.days:[];
if(!["everyday","office","tech"].includes(S.aud)){let o;try{o=JSON.parse(localStorage.getItem("ai10-aud"))}catch(e){}S.aud=["everyday","office","tech"].includes(o)?o:"everyday"}
const save=()=>{try{localStorage.setItem(K,JSON.stringify(S))}catch(e){}};
if(L&&!S.days.includes(today())){S.days.push(today());S.days=S.days.slice(-400);save()}

/* copy buttons */
const copy=async(text,btn)=>{try{await navigator.clipboard.writeText(text)}catch(e){const t=document.createElement("textarea");t.value=text;document.body.append(t);t.select();document.execCommand("copy");t.remove()}
 const o=btn.textContent;btn.textContent="Copied";btn.classList.add("ok");setTimeout(()=>{btn.textContent=o;btn.classList.remove("ok")},1600)};
document.addEventListener("click",e=>{const b=e.target.closest(".c-copy");if(!b)return;const pre=b.closest("figure,.c-out,.c-stepbody")?.querySelector("pre");if(pre)copy(pre.textContent,b)});

/* audience tabs, everywhere on the page */
function setAud(a){S.aud=a;save();
 $$("[role=tab][data-aud]").forEach(t=>t.setAttribute("aria-selected",t.dataset.aud===a));
 $$(".c-ex>p[data-aud]").forEach(p=>p.hidden=p.dataset.aud!==a)}
document.addEventListener("click",e=>{const t=e.target.closest("[role=tab][data-aud]");if(t)setAud(t.dataset.aud)});
setAud(S.aud);

/* line drawings draw on when seen */
if(!still&&"IntersectionObserver" in window){const io=new IntersectionObserver(es=>es.forEach(x=>{if(x.isIntersecting){x.target.classList.add("draw");io.unobserve(x.target)}}),{threshold:.4});$$(".c-art").forEach(a=>io.observe(a))}

/* ---------- widgets ---------- */
const W={
sort(el,b,key){
 el.insertAdjacentHTML("afterbegin","<h3>Sort these</h3>");
 const ul=document.createElement("ul");ul.className="c-sitems";
 ul.innerHTML=b.items.map((it,i)=>`<li data-i="${i}"><p class="c-st">${inl(it.text)}</p><div class="c-bins" role="group" aria-label="Choose a group">${b.bins.map(x=>`<button type="button" data-bin="${esc(x.id)}" aria-pressed="false">${esc(x.label)}</button>`).join("")}</div><p class="c-why" hidden></p></li>`).join("");
 const sc=document.createElement("p");sc.className="c-score";sc.setAttribute("aria-live","polite");
 el.append(ul,sc);
 const got={};
 ul.addEventListener("click",e=>{const btn=e.target.closest("[data-bin]");if(!btn)return;const li=btn.closest("li"),i=+li.dataset.i,it=b.items[i];
  if(i in got)return;got[i]=btn.dataset.bin===it.bin;
  $$("button",li).forEach(x=>{x.disabled=true;if(x===btn){x.setAttribute("aria-pressed","true");x.classList.add(got[i]?"right":"wrong")}if(x.dataset.bin===it.bin&&!got[i])x.classList.add("answer")});
  const w=$(".c-why",li);w.hidden=false;w.innerHTML=`<span class="${got[i]?"c-ok":"c-no"}">${got[i]?"Right.":"Not quite."}</span> ${inl(it.why)}`;
  li.classList.add("got");
  const n=Object.keys(got).length,r=Object.values(got).filter(Boolean).length;
  sc.textContent=n===b.items.length?`You got ${r} of ${n} right.`:`${n} of ${b.items.length} sorted`})},
spot(el,b){
 el.insertAdjacentHTML("afterbegin","<h3>Spot the problem</h3>");
 const box=document.createElement("div");box.className="c-spot";
 box.innerHTML=b.sentences.map((s,i)=>`<button type="button" aria-pressed="false" data-i="${i}">${inl(s.text)}</button> `).join("");
 const acts=document.createElement("div");acts.className="c-acts";acts.innerHTML=`<button type="button" class="c-b2 c-chkbtn">Check my picks</button><span class="c-score" aria-live="polite"></span>`;
 const why=document.createElement("ul");why.className="c-spotwhy";
 el.append(box,acts,why);
 box.addEventListener("click",e=>{const x=e.target.closest("button");if(!x||box.classList.contains("checked"))return;x.setAttribute("aria-pressed",x.getAttribute("aria-pressed")!=="true")});
 $(".c-chkbtn",acts).addEventListener("click",ev=>{box.classList.add("checked");let hit=0,fp=0;const bad=b.sentences.filter(s=>s.bad).length;
  $$("button",box).forEach(x=>{const s=b.sentences[+x.dataset.i],p=x.getAttribute("aria-pressed")==="true";x.disabled=true;
   if(s.bad){x.classList.add("bad");if(p)hit++;else x.classList.add("miss")}else if(p)fp++});
  why.innerHTML=b.sentences.map((s,i)=>s.bad||($$("button",box)[i].getAttribute("aria-pressed")==="true")?`<li><span class="${s.bad?"c-no":"c-ok"}">${s.bad?"Problem:":"This one is fine:"}</span> “${inl(s.text)}” ${inl(s.why)}</li>`:"").join("");
  $(".c-score",acts).textContent=`You found ${hit} of ${bad}${fp?`, and flagged ${fp} that ${fp>1?"were":"was"} fine`:""}.`;ev.currentTarget.remove()})},
builder(el,b){
 el.insertAdjacentHTML("afterbegin","<h3>Build it</h3>");
 const g=document.createElement("div");g.className="c-bgrid";
 g.innerHTML=`<div class="c-fields">${b.fields.map(f=>`<label>${esc(f.label)}<small>${esc(f.hint||"")}</small><textarea data-k="${esc(f.key)}" rows="2"></textarea></label>`).join("")}</div>
 <div class="c-out"><div class="c-outh"><span class="c-cnt"></span><span><button type="button" class="c-b2 c-fill">Example</button> <button type="button" class="c-copy">Copy</button>${/^---/.test(b.template)?' <button type="button" class="c-b2 c-dl">Download</button>':""}</span></div><div class="c-meter">${b.fields.map(()=>"<i></i>").join("")}</div><pre aria-live="polite"></pre></div>`;
 el.append(g);
 const ta=$$("textarea",g),pre=$("pre",g),bars=$$(".c-meter i",g);
 const draw=()=>{const v={};ta.forEach(t=>v[t.dataset.k]=t.value.trim());
  pre.innerHTML=marks(b.template.replace(/\{(\w+)\}/g,(m,k)=>v[k]||"["+(b.fields.find(f=>f.key===k)?.label||k).toLowerCase()+"]"));
  const n=ta.filter(t=>t.value.trim()).length;bars.forEach((x,i)=>x.classList.toggle("on",i<n));$(".c-cnt",g).textContent=`${n} of ${ta.length} filled`};
 const grow=t=>{t.style.height="auto";t.style.height=t.scrollHeight+2+"px"};
 g.addEventListener("input",e=>{if(e.target.tagName==="TEXTAREA")grow(e.target);draw()});
 $(".c-fill",g).addEventListener("click",()=>{ta.forEach(t=>{t.value=b.fields.find(f=>f.key===t.dataset.k)?.example||"";grow(t)});draw()});
 $(".c-dl",g)?.addEventListener("click",()=>{const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([pre.textContent],{type:"text/markdown"}));a.download="SKILL.md";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),500)});
 draw()},
compare(el,b){
 el.insertAdjacentHTML("afterbegin","<h3>Before and after</h3>");
 el.insertAdjacentHTML("beforeend",`<div role="tablist" class="c-cmptabs" aria-label="Version"><button type="button" role="tab" aria-selected="true" data-v="0">Before</button><button type="button" role="tab" aria-selected="false" data-v="1">After</button></div>
 <div class="c-cmp one"><div class="show"><h4>Before</h4><pre>${marks(b.before)}</pre></div><div><h4>After</h4><pre>${marks(b.after)}</pre></div></div>
 <ul class="c-cmpnotes">${b.notes.map(n=>"<li>"+inl(n)+"</li>").join("")}</ul>`);
 const panes=$$(".c-cmp>div",el);
 $(".c-cmptabs",el).addEventListener("click",e=>{const t=e.target.closest("[data-v]");if(!t)return;$$("[data-v]",el).forEach(x=>x.setAttribute("aria-selected",x===t));panes.forEach((p,i)=>p.classList.toggle("show",i===+t.dataset.v))})},
stepper(el,b){
 el.insertAdjacentHTML("afterbegin","<h3>Step by step</h3>");
 el.insertAdjacentHTML("beforeend",`<div class="c-dots">${b.steps.map((s,i)=>`<button type="button" aria-label="Step ${i+1}: ${esc(s.title)}">${i+1}</button>`).join("")}</div><div class="c-stepbody" aria-live="polite"></div><div class="c-acts"><button type="button" class="c-b2 c-back">Back</button><button type="button" class="btn c-fwd">Next step</button></div>`);
 let k=0;const seen=new Set(),dots=$$(".c-dots button",el),body=$(".c-stepbody",el);
 const show=i=>{k=i;seen.add(i);const s=b.steps[i];
  body.classList.remove("in");void body.offsetWidth;body.classList.add("in");
  body.innerHTML=`<p class="c-kick">Step ${i+1} of ${b.steps.length}</p><h4>${esc(s.title)}</h4>${md(s.md)}${s.prompt?`<figure class="c-prompt"><figcaption>Prompt for this step<button type="button" class="c-copy">Copy</button></figcaption><pre>${marks(s.prompt)}</pre></figure>`:""}`;
  dots.forEach((d,j)=>{d.classList.toggle("on",j===i);d.classList.toggle("seen",seen.has(j));d.setAttribute("aria-current",j===i?"step":"false")});
  $(".c-back",el).disabled=i===0;$(".c-fwd",el).textContent=i===b.steps.length-1?"Done":"Next step"};
 $(".c-back",el).onclick=()=>k&&show(k-1);
 $(".c-fwd",el).onclick=()=>{if(k<b.steps.length-1)show(k+1);else $(".c-fwd",el).textContent="All steps seen"};
 dots.forEach((d,i)=>d.onclick=()=>show(i));show(0)},
table(el,b){
 el.insertAdjacentHTML("afterbegin","<h3>Look it up</h3>");
 const f=Number.isInteger(b.filter)?b.filter:-1,vals=f>=0?[...new Set(b.rows.flatMap(r=>String(r[f]).split(/,\s*/)))].sort():[];
 el.insertAdjacentHTML("beforeend",`<div class="c-tbar">${f>=0?`<label>${esc(b.columns[f])} <select class="c-tf"><option value="">All</option>${vals.map(v=>`<option>${esc(v)}</option>`).join("")}</select></label>`:""}<label><span class="sr">Search the table</span><input type="search" class="c-tq" placeholder="Search"></label></div>
 <div class="c-tw"><table><thead><tr>${b.columns.map(c=>`<th scope="col">${esc(c)}</th>`).join("")}</tr></thead><tbody></tbody></table></div><p class="c-score" aria-live="polite"></p>`);
 const tb=$("tbody",el);
 const draw=()=>{const fv=$(".c-tf",el)?.value||"",q=$(".c-tq",el).value.trim().toLowerCase();
  const r=b.rows.filter(row=>(!fv||String(row[f]).split(/,\s*/).includes(fv))&&(!q||row.join(" ").toLowerCase().includes(q)));
  tb.innerHTML=r.map(row=>"<tr>"+row.map((c,i)=>`<td data-h="${esc(b.columns[i])}">${inl(c)}</td>`).join("")+"</tr>").join("")||`<tr><td colspan="${b.columns.length}">Nothing matches.</td></tr>`;
  $(".c-score",el).textContent=r.length<b.rows.length?`Showing ${r.length} of ${b.rows.length}`:""};
 el.addEventListener("input",draw);el.addEventListener("change",draw);draw()},
checklist(el,b,key){
 const st=S.chk[key]||[];
 el.insertAdjacentHTML("afterbegin","<h3>Checklist</h3>");
 el.insertAdjacentHTML("beforeend",`<ul class="c-chk">${b.items.map((x,i)=>`<li><label><input type="checkbox" data-i="${i}"${st[i]?" checked":""}><span>${inl(x)}</span></label></li>`).join("")}</ul><p class="c-score" aria-live="polite"></p>`);
 const cnt=()=>{const n=$$("input",el).filter(x=>x.checked).length;$(".c-score",el).textContent=`${n} of ${b.items.length} ticked${n===b.items.length?". All done.":""}`};
 el.addEventListener("change",()=>{S.chk[key]=$$("input",el).map(x=>x.checked);save();cnt()});cnt()}
};

/* ---------- lesson page ---------- */
if(L){
 $$(".c-w").forEach(el=>{const b=L.blocks[+el.dataset.b];try{W[b.type](el,b,L.id+"-"+el.dataset.b)}catch(err){el.insertAdjacentHTML("beforeend",'<p class="c-why">This exercise could not load.</p>')}});
 // reading progress
 const bar=$("#c-readbar"),art=$(".c-lesson");
 const rd=()=>{const r=art.getBoundingClientRect(),h=r.height-innerHeight;bar.style.width=Math.max(0,Math.min(100,h>0?-r.top/h*100:100))+"%"};
 addEventListener("scroll",rd,{passive:true});rd();
 // quiz
 const ans=S.quiz[L.id]||{},qz=$("#c-quiz");
 qz.innerHTML=L.quiz.map((q,i)=>`<div class="c-q" data-q="${i}"><p>${i+1}. ${inl(q.q)}</p><div class="c-opts">${q.options.map((o,j)=>`<button type="button" data-o="${j}">${inl(o)}</button>`).join("")}</div><p class="c-why" hidden aria-live="polite"></p></div>`).join("")+'<div id="c-qdone"></div>';
 const mark=(i,j)=>{const q=L.quiz[i],box=$(`[data-q="${i}"]`,qz);
  $$("button",box).forEach(x=>{x.disabled=true;const o=+x.dataset.o;if(o===q.answer)x.classList.add("right");else if(o===j)x.classList.add("wrong")});
  const w=$(".c-why",box);w.hidden=false;w.innerHTML=`<span class="${j===q.answer?"c-ok":"c-no"}">${j===q.answer?"Right.":"Not quite."}</span> ${inl(q.why)}`};
 const finish=()=>{if(Object.keys(ans).length<L.quiz.length)return;
  const score=L.quiz.filter((q,i)=>ans[i]===q.answer).length,first=!S.done[L.id];
  S.done[L.id]={score,at:today()};save();
  const k=LS.findIndex(x=>x.id===L.id),nx=LS.find((x,i)=>i>k&&!S.done[x.id])||LS.find(x=>!S.done[x.id]);
  const left=LS.filter(x=>!S.done[x.id]).length;
  $("#c-qdone").innerHTML=`<div class="c-done"><b>${score===3?"Full marks.":score+" of 3 right."} Lesson ${L.n} is done.</b><p>${left?`${left} lesson${left>1?"s":""} to go.`:"That was the last one. You have finished the course."} ${nx?`<a href="../${nx.slug}/">Next: ${esc(nx.title)}</a>`:`<a href="../#lessons">Back to all lessons</a>`}</p></div>`;
  if(first&&!still)$("#c-qdone .c-done").animate([{transform:"scale(.97)",opacity:0},{transform:"none",opacity:1}],{duration:350,easing:"ease-out"})};
 Object.entries(ans).forEach(([i,j])=>mark(+i,j));finish();
 qz.addEventListener("click",e=>{const b=e.target.closest("[data-o]");if(!b||b.disabled)return;const i=+b.closest("[data-q]").dataset.q,j=+b.dataset.o;ans[i]=j;S.quiz[L.id]=ans;save();mark(i,j);finish()});
}

/* ---------- overview ---------- */
if(!L&&$("#progress")){
 const n=LS.length,done=LS.filter(x=>S.done[x.id]),pct=Math.round(done.length/n*100);
 const ring=$(".c-ring-v");requestAnimationFrame(()=>ring.style.strokeDashoffset=326.7*(1-done.length/n));
 $("#d-pct").textContent=pct+"%";$("#d-done").textContent=`${done.length} of ${n}`;
 const qa=Object.values(S.done).reduce((a,x)=>a+(x.score||0),0);
 $("#d-quiz").textContent=done.length?`${qa} of ${done.length*3}`:"Not started";
 $("#d-days").textContent=S.days.length;
 const left=LS.filter(x=>!S.done[x.id]).reduce((a,x)=>a+x.minutes,0);$("#d-left").textContent=left?`About ${left} min`:"None";
 const nx=LS.find(x=>!S.done[x.id]);
 if(nx){$("#d-next").textContent=`Lesson ${nx.n}: ${nx.title}`;$("#d-nextb").href=nx.slug+"/";$("#d-nextb").textContent=done.length?"Continue":"Start";
  $("#c-go").href=nx.slug+"/";$("#c-go").textContent=done.length?`Continue with lesson ${nx.n}`:"Start lesson 1"}
 else{$("#d-nextk").textContent="All done";$("#d-next").textContent="You finished every lesson.";$("#d-nextb").href="#lessons";$("#d-nextb").textContent="Review lessons";$("#c-go").href="#lessons";$("#c-go").textContent="Review the lessons"}
 $$(".c-list li").forEach(li=>li.classList.toggle("done",!!S.done[li.dataset.id]));
 $$(".c-part").forEach(p=>{const ls=$$("li",p),d=ls.filter(li=>li.classList.contains("done")).length;$(".c-pbar i",p).style.width=(ls.length?d/ls.length*100:0)+"%"});
 // filters
 const filt=()=>{const show=$("#c-show").value,q=$("#c-q").value.trim().toLowerCase();let any=0;
  $$(".c-part").forEach(p=>{let vis=0;$$("li",p).forEach(li=>{const ok=(show==="all"||(show==="done")===li.classList.contains("done"))&&(!q||li.textContent.toLowerCase().includes(q));li.hidden=!ok;vis+=ok});p.hidden=!vis;any+=vis});
  $("#c-none").hidden=!!any};
 $("#c-show").addEventListener("change",filt);$("#c-q").addEventListener("input",filt);
 $("#d-reset").addEventListener("click",()=>{if(confirm("Clear your progress, quiz answers and ticks in this browser?")){localStorage.removeItem(K);location.reload()}});
}
/* ---------- glossary ---------- */
if($("#g-list")){
 const es=$$(".g-e"),ls=$$(".g-l"),q=$("#g-q");let cat="";
 const run=()=>{const w=q.value.trim().toLowerCase();let n=0;
  es.forEach(x=>{const ok=(!cat||x.dataset.c===cat)&&(!w||x.textContent.toLowerCase().includes(w));x.hidden=!ok;n+=ok});
  ls.forEach(h=>{let s=h.nextElementSibling,v=false;while(s&&!s.classList.contains("g-l")){if(!s.hidden)v=true;s=s.nextElementSibling}h.hidden=!v});
  $("#g-n").textContent=`${n} term${n===1?"":"s"}${cat?" in "+cat:""}${w?` matching “${q.value.trim()}”`:""}`;$("#g-none").hidden=!!n;$("#g-clear").hidden=!(cat||w);
  $("#g-t").value=cat;$$("#g-tiles [data-c]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.c===cat)));
  const u=new URLSearchParams();w&&u.set("q",q.value.trim());cat&&u.set("topic",cat);
  history.replaceState(null,"",(u.toString()?"?"+u:location.pathname)+location.hash)};
 const toTerms=()=>{if($("#terms").getBoundingClientRect().top<0)$("#terms").scrollIntoView({behavior:still?"auto":"smooth"})};
 const pick=c=>{cat=c;run();toTerms()};
 q.addEventListener("input",run);
 $("#g-tiles").addEventListener("click",e=>{const b=e.target.closest("[data-c]");if(b)pick(b.dataset.c)});
 $("#g-t").addEventListener("change",e=>pick(e.target.value));
 $("#g-clear").addEventListener("click",()=>{cat="";q.value="";run()});
 const p=new URLSearchParams(location.search);q.value=p.get("q")||"";cat=[...$("#g-t").options].some(o=>o.value&&o.value===p.get("topic"))?p.get("topic"):"";
 if(q.value||cat)run();
}
})();
/* frameworks page: filter by job */
if(document.getElementById("f-tabs")){const tabs=document.getElementById("f-tabs");
 tabs.addEventListener("click",e=>{const t=e.target.closest("[data-job]");if(!t)return;
  tabs.querySelectorAll("button").forEach(b=>b.setAttribute("aria-selected",String(b===t)));
  document.querySelectorAll(".f-card").forEach(c=>c.hidden=t.dataset.job!=="All"&&c.dataset.job!==t.dataset.job)})}
