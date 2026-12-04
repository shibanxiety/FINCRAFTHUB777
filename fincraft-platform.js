
(()=> {
"use strict";
const cfg=window.FCH_CONFIG;
if(!cfg||!window.supabase||typeof window.supabase.createClient!=="function"){
 console.error("FincraftHub platform services could not start: Supabase client/config unavailable.");
 return;
}
const sb=window.supabase.createClient(cfg.supabaseUrl,cfg.supabasePublishableKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
window.fchSupabase=sb;
const STORE="fch-saved-v1";
let currentUser=null,authMode="login",calendarMonth=new Date(new Date().getFullYear(),new Date().getMonth(),1),selectedDate=isoDate(new Date()),publicEvents=[],personalEvents=[],countryCode="IN",calendarBusy=false,pendingDelete=null,calendarError="";
const $=s=>document.querySelector(s);
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function isoDate(d){return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-")}
function localRows(){try{return JSON.parse(localStorage.getItem(STORE)||"[]")}catch(e){return[]}}
function setLocalRows(rows){try{localStorage.setItem(STORE,JSON.stringify(rows.slice(0,100)))}catch(e){console.warn("Could not update local saved-work cache",e)}}
function accountMarkup(){if($("#fchAuthBackdrop"))return;const el=document.createElement("div");el.id="fchAuthBackdrop";el.className="fch-auth-backdrop fch-hidden";el.innerHTML='<section class="fch-auth-panel" role="dialog" aria-modal="true" aria-labelledby="fchAuthTitle"><button type="button" class="fch-auth-close" id="fchAuthClose" aria-label="Close">×</button><div class="fch-auth-kicker">FINCRAFTHUB / ACCOUNT</div><h2 class="fch-auth-title" id="fchAuthTitle">Your finance workspace.</h2><p class="fch-auth-copy" id="fchAuthCopy">Sign in to sync saved calculations and keep your calendar tools connected.</p><div class="fch-auth-tabs"><button type="button" data-auth-mode="login">SIGN IN</button><button type="button" data-auth-mode="signup">CREATE ACCOUNT</button></div><form id="fchAuthForm"><div class="fch-auth-field fch-hidden" id="fchNameField"><label for="fchFullName">FULL NAME</label><input id="fchFullName" autocomplete="name" maxlength="120"></div><div class="fch-auth-field"><label for="fchEmail">EMAIL ADDRESS</label><input id="fchEmail" type="email" autocomplete="email" required></div><div class="fch-auth-field" id="fchPasswordField"><label for="fchPassword">PASSWORD</label><input id="fchPassword" type="password" autocomplete="current-password" minlength="8"></div><button class="fch-auth-submit" id="fchAuthSubmit" type="submit">SIGN IN ↗</button></form><button type="button" class="fch-auth-magic" id="fchMagicLink">SEND A SECURE EMAIL SIGN-IN LINK</button><p class="fch-auth-message" id="fchAuthMessage" role="status"></p><p class="fch-auth-foot">Your account is shared with ReguCalendar through the existing Supabase identity. Saved finance work is private to your signed-in account.</p></section>';document.body.appendChild(el)}
function authMessage(msg,type){const n=$("#fchAuthMessage");if(n){n.textContent=msg||"";n.className="fch-auth-message"+(type?" "+type:"")}}
function renderAuthMode(mode){authMode=mode==="signup"?"signup":"login";$("#fchAuthTitle").textContent=authMode==="signup"?"Create your workspace.":"Your finance workspace.";$("#fchAuthCopy").textContent=authMode==="signup"?"Use your existing email identity or create a new FincraftHub account.":"Sign in to sync saved calculations and keep your calendar tools connected.";$("#fchNameField").classList.toggle("fch-hidden",authMode!=="signup");$("#fchPasswordField").classList.remove("fch-hidden");$("#fchPassword").required=true;$("#fchPassword").autocomplete(authMode==="signup"?"new-password":"current-password");$("#fchAuthSubmit").textContent=authMode==="signup"?"CREATE ACCOUNT ↗":"SIGN IN ↗";document.querySelectorAll("[data-auth-mode]").forEach(b=>b.classList.toggle("active",b.dataset.authMode===authMode));authMessage("")}
function showAuth(mode){accountMarkup();renderAuthMode(mode||"login");$("#fchAuthBackdrop").classList.remove("fch-hidden");setTimeout(()=>$("#fchEmail").focus(),50)}
function hideAuth(){$("#fchAuthBackdrop")?.classList.add("fch-hidden")}
function updateAccountButton(){const b=$("#accountButton");if(!b)return;if(currentUser){const label=(currentUser.email||"Account").split("@")[0];b.textContent=(label[0]||"U").toUpperCase();b.title=currentUser.email+" · Account settings";b.setAttribute("aria-label","Account: "+currentUser.email);b.dataset.signedIn="true"}else{b.textContent="S";b.title="Sign in to FincraftHub";b.setAttribute("aria-label","Sign in to FincraftHub");b.dataset.signedIn="false"}}
function formSnapshot(){const out={};document.querySelectorAll("#toolForm input,#toolForm select,#toolForm textarea").forEach(el=>{if(el.id&&el.type!=="hidden")out[el.id]=el.value});return out}
function outputSnapshot(){const n=$("#toolResults");return {text:n?(n.innerText||"").slice(0,12000):""}}
function patchSavedRow(id,patch){const a=localRows(),i=a.findIndex(x=>x.id===id);if(i>=0){a[i]=Object.assign({},a[i],patch);setLocalRows(a)}}
async function insertCalculation(row){
 if(!currentUser)return {error:new Error("Sign in to sync this result.")};
 const payload={user_id:currentUser.id,tool_id:row.toolId,title:row.title,category:row.category,summary:row.summary||"",input_data:row.inputData||{},output_data:row.outputData||{}};
 const {data,error}=await sb.from("fch_saved_calculations").insert(payload).select("id").single();
 if(!error&&data){patchSavedRow(row.id,{cloudId:data.id});return {data}}
 return {error}
}
async function syncSaved(){
 if(!currentUser)return;
 let rows=localRows();
 for(const row of rows.filter(x=>!x.cloudId)){
  const res=await insertCalculation(row);
  if(res.error)console.warn("A local saved item could not sync",res.error.message);
 }
 rows=localRows();
 const {data,error}=await sb.from("fch_saved_calculations").select("id,tool_id,title,category,summary,input_data,output_data,created_at").order("created_at",{ascending:false}).limit(100);
 if(error){console.warn("Cloud saved work could not load",error.message);return}
 const localByCloud=new Map(rows.filter(x=>x.cloudId).map(x=>[x.cloudId,x]));
 const cloud=(data||[]).map(r=>{
  const old=localByCloud.get(r.id);
  return Object.assign({},old||{},{id:old?old.id:r.id,cloudId:r.id,toolId:r.tool_id,title:r.title,category:r.category,summary:r.summary,date:new Date(r.created_at).toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"}).toUpperCase(),inputData:r.input_data||{},outputData:r.output_data||{}});
 });
 const localOnly=rows.filter(x=>!x.cloudId);
 const merged=cloud.concat(localOnly).slice(0,100);
 setLocalRows(merged);
}
async function savePreferences(){
 if(!currentUser)return;
 const theme=document.documentElement.dataset.theme==="light"?"light":"dark";
 const {error}=await sb.from("fch_workspace_preferences").upsert({user_id:currentUser.id,theme:theme,home_module:"overview",preferred_currency:"INR",updated_at:new Date().toISOString()},{onConflict:"user_id"});
 if(error)console.warn("Workspace preference could not sync",error.message)
}
async function loadPreferences(){
 if(!currentUser)return;
 const {data,error}=await sb.from("fch_workspace_preferences").select("theme").eq("user_id",currentUser.id).maybeSingle();
 if(!error&&data&&data.theme){document.documentElement.dataset.theme=data.theme;try{localStorage.setItem("fch-theme",data.theme)}catch(e){}}
}
async function initSignedInUser(){
 updateAccountButton();
 await loadPreferences();
 await syncSaved();
 if($("#fchAuthBackdrop"))hideAuth();
}
function bindAuth(){
 accountMarkup();
 document.addEventListener("click",e=>{
  if(e.target.closest("#accountButton")){e.preventDefault();if(currentUser){showAuth("login");$("#fchAuthTitle").textContent="Account connected.";$("#fchAuthCopy").textContent=currentUser.email;$("#fchAuthForm").classList.add("fch-hidden");$("#fchMagicLink").textContent="SIGN OUT";}else{showAuth("login")} }
  if(e.target.closest("#fchAuthClose")||e.target.id==="fchAuthBackdrop")hideAuth();
  const mode=e.target.closest("[data-auth-mode]");if(mode){$("#fchAuthForm").classList.remove("fch-hidden");$("#fchMagicLink").textContent="SEND A SECURE EMAIL SIGN-IN LINK";renderAuthMode(mode.dataset.authMode)}
  if(e.target.closest("#fchMagicLink")){
   if(currentUser){sb.auth.signOut().then(({error})=>{if(error)authMessage(error.message,"error");else{hideAuth();toastNotice("Signed out.")}});return}
   const email=$("#fchEmail").value.trim();if(!email){authMessage("Enter your email address first.","error");return}
   $("#fchMagicLink").disabled=true;
   sb.auth.signInWithOtp({email,options:{emailRedirectTo:window.location.origin}}).then(({error})=>{authMessage(error?error.message:"Check your inbox for a secure sign-in link.",error?"error":"success")}).finally(()=>{$("#fchMagicLink").disabled=false});
  }
 });
 $("#fchAuthForm").addEventListener("submit",async e=>{
  e.preventDefault();const email=$("#fchEmail").value.trim(),password=$("#fchPassword").value;const btn=$("#fchAuthSubmit");
  if(!email||!password){authMessage("Enter your email and password.","error");return}
  if(authMode==="signup"&&password.length<8){authMessage("Use a password with at least 8 characters.","error");return}
  btn.disabled=true;btn.textContent=authMode==="signup"?"CREATING ACCOUNT…":"SIGNING IN…";authMessage("");
  try{
   if(authMode==="signup"){
    const fullName=$("#fchFullName").value.trim();
    const {data,error}=await sb.auth.signUp({email,password,options:{emailRedirectTo:window.location.origin,data:{full_name:fullName}}});
    if(error)throw error;
    if(data.session){authMessage("Account created. Your workspace is ready.","success");}
    else{authMessage("Account created. Check your email to confirm the address, then return here to sign in.","success");}
   }else{
    const {error}=await sb.auth.signInWithPassword({email,password});if(error)throw error;
    authMessage("Signed in. Syncing your workspace…","success");
   }
  }catch(err){authMessage(err.message||"Authentication failed. Try again.","error")}
  finally{btn.disabled=false;btn.textContent=authMode==="signup"?"CREATE ACCOUNT ↗":"SIGN IN ↗"}
 });
}
function toastNotice(message){const t=$("#toast");if(!t)return;t.textContent=message;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2500)}
function dateLabel(d){return new Intl.DateTimeFormat("en-IN",{weekday:"long",day:"numeric",month:"long",year:"numeric"}).format(d)}
function monthLabel(d){return new Intl.DateTimeFormat("en-IN",{month:"long",year:"numeric"}).format(d)}
function setNavCalendar(){document.querySelectorAll(".nav-item").forEach(n=>n.classList.toggle("active",n.dataset.page==="calendar"));const crumb=$("#crumbCurrent");if(crumb)crumb.textContent="REGUCALENDAR"}
function allDayEvents(){return publicEvents.concat(personalEvents.map(e=>({event_id:e.id,event_date:e.start_date,title:e.title,description:e.description,event_kind:"personal",verification_status:"personal",publication_status:"private",source_url:e.source_url,source_label:e.source_title,personal:true,raw:e})))}
function eventsForDate(date){return allDayEvents().filter(e=>e.event_date===date||(e.personal&&e.raw&&e.raw.end_date>=date&&e.raw.start_date<=date))}
function eventCard(e){
 const verified=e.verification_status==="verified",personal=!!e.personal,review=e.verification_status==="source_found";
 const badge=personal?"YOUR EVENT":verified?"VERIFIED":review?"SOURCE FOUND · REVIEW":"UNVERIFIED";
 const badgeClass=personal?"":verified?"verified":review?"review":"";
 const description=e.description||"";
 return '<article class="fch-event-row"><div class="fch-event-badge '+badgeClass+'">'+badge+'</div><div class="fch-event-title">'+esc(e.title)+'</div><div class="fch-event-meta">'+esc((e.event_kind||"event").toUpperCase())+(e.jurisdiction?" · "+esc(e.jurisdiction):"")+(e.authority_name?" · "+esc(e.authority_name):"")+'</div>'+(description?'<div class="fch-event-desc">'+esc(description.slice(0,700))+'</div>':"")+(e.source_url&&/^https:\/\//i.test(e.source_url)?'<a href="'+esc(e.source_url)+'" target="_blank" rel="noopener">OPEN SOURCE ↗</a>':"")+(personal?'<button type="button" class="text-button" data-fch-delete-event="'+esc(e.event_id)+'">DELETE YOUR EVENT ×</button>':"")+'</article>';
}
function calendarMarkup(){
 const d=calendarMonth,y=d.getFullYear(),m=d.getMonth(),first=new Date(y,m,1),offset=(first.getDay()+6)%7;
 const start=new Date(y,m,1-offset),today=isoDate(new Date());let days="";
 for(let i=0;i<42;i++){
  const cell=new Date(start.getFullYear(),start.getMonth(),start.getDate()+i),key=isoDate(cell),items=eventsForDate(key),inside=cell.getMonth()===m;
  const dots=items.slice(0,4).map(e=>'<i class="'+(e.personal?"personal":"")+'"></i>').join("");
  days+='<button type="button" class="fch-day '+(inside?"":"outside")+' '+(key===selectedDate?"selected ":"")+(key===today?"today":"")+'" data-fch-date="'+key+'"><span class="fch-day-num">'+cell.getDate()+'</span><span class="fch-day-dots">'+dots+'</span>'+(items.length?'<span class="fch-day-count">'+items.length+' item'+(items.length===1?"":"s")+'</span>':"")+'</button>';
 }
 const dayEvents=eventsForDate(selectedDate);
 const agenda=dayEvents.length?dayEvents.map(eventCard).join(""):'<div class="fch-empty">No deadlines or personal events on this date.</div>';
 return '<div class="fch-calendar-page"><header class="fch-calendar-head"><div><div class="fch-kicker">FCH PLATFORM MODULE / COMPLIANCE</div><h1>ReguCalendar<span class="heading-dot">.</span></h1><p>Tax, regulatory and licensing dates alongside your personal calendar. Public dates are shown with their verification status and source trail.</p></div><div class="fch-calendar-actions"><select id="fchCountry" aria-label="Select country"><option value="IN">India</option></select><a href="https://regucalendar.vercel.app/" target="_blank" rel="noopener">FULL REGUCALENDAR ↗</a></div></header><div class="fch-load-note" id="fchCalendarStatus">'+(calendarBusy?"LOADING CALENDAR DATA…":calendarError?esc(calendarError):"OFFICIAL / PUBLISHED DATA · PERSONAL EVENTS REQUIRE SIGN-IN")+'</div><div class="fch-calendar-shell"><section class="fch-calendar-board"><div class="fch-month-nav"><button type="button" id="fchPrevMonth" aria-label="Previous month">←</button><strong>'+esc(monthLabel(d))+'</strong><button type="button" id="fchNextMonth" aria-label="Next month">→</button></div><div class="fch-weekdays"><span>MON</span><span>TUE</span><span>WED</span><span>THU</span><span>FRI</span><span>SAT</span><span>SUN</span></div><div class="fch-month-grid">'+days+'</div></section><aside class="fch-calendar-agenda"><h2 class="fch-agenda-title">Day agenda</h2><div class="fch-agenda-date">'+esc(dateLabel(new Date(selectedDate+"T12:00:00")))+'</div>'+(dayEvents.length?dayEvents.map(eventCard).join(""):agenda)+'</aside></div><div class="fch-calendar-bottom"><section class="fch-calendar-add"><h3>Add a personal event</h3><p>Private to your account. This event is stored in your existing ReguCalendar database.</p>'+(currentUser?'<form class="fch-add-form" id="fchAddEvent"><input id="fchEventTitle" maxlength="160" placeholder="Event title" required><input id="fchEventDate" type="date" value="'+selectedDate+'" required><button type="submit">ADD EVENT +</button></form>':'<div class="fch-account-card"><span>Sign in to create personal events.</span><button type="button" id="fchSignInCalendar">SIGN IN ↗</button></div>')+'</section><p class="fch-source-note">A “SOURCE FOUND” label means a relevant primary source has been identified but the date or applicability remains under review. It is not presented as a confirmed legal deadline. For the full calendar workflow, open ReguCalendar.</p></div></div>';
}
async function loadCalendarData(){
 if(calendarBusy)return;calendarBusy=true;calendarError="";
 const status=$("#fchCalendarStatus");if(status)status.textContent="LOADING CALENDAR DATA…";
 const first=new Date(calendarMonth.getFullYear(),calendarMonth.getMonth(),1),last=new Date(calendarMonth.getFullYear(),calendarMonth.getMonth()+1,0);
 const start=isoDate(first),end=isoDate(last);
 const publicPromise=sb.from("calendar_public_events").select("event_id,country_id,category_id,event_date,title,description,period,jurisdiction,authority_name,source_url,source_label,event_kind,verification_status,publication_status,event_type").eq("country_id",countryCode).gte("event_date",start).lte("event_date",end).order("event_date",{ascending:true});
 const personalPromise=currentUser?sb.from("user_calendar_events").select("id,title,start_date,end_date,all_day,start_time,end_time,location,description,color,source_url,source_title").gte("end_date",start).lte("start_date",end).order("start_date",{ascending:true}):Promise.resolve({data:[],error:null});
 const [a,b]=await Promise.all([publicPromise,personalPromise]);
 if(a.error){calendarError="PUBLIC CALENDAR FEED UNAVAILABLE · "+a.error.message;publicEvents=[]}else publicEvents=a.data||[];
 if(b.error){console.warn("Personal events could not load",b.error.message);personalEvents=[]}else personalEvents=b.data||[];
 calendarBusy=false;renderCalendar();const s=$("#fchCalendarStatus");if(s)s.textContent=calendarError||((publicEvents.length)+" PUBLIC EVENTS · "+(personalEvents.length)+" PERSONAL EVENTS · STATUS LABELS SHOWN");
}
async function loadCountries(){
 const select=$("#fchCountry");if(!select)return;
 const {data,error}=await sb.from("countries").select("id,name").eq("active",true).order("name");
 if(error){console.warn("Country list could not load",error.message);return}
 const countries=data||[];
 select.innerHTML=countries.map(c=>'<option value="'+esc(c.id)+'">'+esc(c.name)+'</option>').join("");
 select.value=countries.some(c=>c.id==="IN")?"IN":(countries[0]?countries[0].id:"IN");
 countryCode=select.value;
}
async function addPersonalEvent(e){
 e.preventDefault();if(!currentUser){showAuth("login");return}
 const title=$("#fchEventTitle").value.trim(),date=$("#fchEventDate").value;
 if(!title||!date)return;
 const {error}=await sb.from("user_calendar_events").insert({user_id:currentUser.id,title,start_date:date,end_date:date,all_day:true,color:"blue"});
 if(error){toastNotice("Could not save event: "+error.message);return}
 selectedDate=date;await loadCalendarData();toastNotice("Personal event added.");
}
function renderCalendar(){
 const main=$("#mainContent");if(!main)return;
 main.innerHTML=calendarMarkup();setNavCalendar();
 const prev=$("#fchPrevMonth"),next=$("#fchNextMonth");
 prev.addEventListener("click",()=>{calendarMonth=new Date(calendarMonth.getFullYear(),calendarMonth.getMonth()-1,1);selectedDate=isoDate(calendarMonth);loadCalendarData()});
 next.addEventListener("click",()=>{calendarMonth=new Date(calendarMonth.getFullYear(),calendarMonth.getMonth()+1,1);selectedDate=isoDate(calendarMonth);loadCalendarData()});
 main.querySelectorAll("[data-fch-date]").forEach(b=>b.addEventListener("click",()=>{selectedDate=b.dataset.fchDate;renderCalendar()}));
 const country=$("#fchCountry");country.addEventListener("change",()=>{countryCode=country.value;loadCalendarData()});
 $("#fchAddEvent")?.addEventListener("submit",addPersonalEvent);
 $("#fchSignInCalendar")?.addEventListener("click",()=>showAuth("login"));
 main.querySelectorAll("[data-fch-delete-event]").forEach(b=>b.addEventListener("click",async()=>{
  const {error}=await sb.from("user_calendar_events").delete().eq("id",b.dataset.fchDeleteEvent).eq("user_id",currentUser.id);
  if(error){toastNotice("Could not delete event: "+error.message);return}await loadCalendarData();toastNotice("Personal event deleted.");
 }));
}
async function openCalendar(){
 if(!$("#mainContent"))return;
 calendarMonth=new Date(calendarMonth.getFullYear(),calendarMonth.getMonth(),1);
 renderCalendar();await loadCountries();await loadCalendarData();
}
function bindWorkspaceClicks(){
 document.addEventListener("click",e=>{
  const datePage=e.target.closest('[data-page="calendar"]');
  if(datePage){e.preventDefault();e.stopImmediatePropagation();document.body.classList.remove("sidebar-open");openCalendar();return}
  if(e.target.closest("#accountButton")){e.preventDefault();if(currentUser){showAuth("login");$("#fchAuthTitle").textContent="Account connected.";$("#fchAuthCopy").textContent=currentUser.email;$("#fchAuthForm").classList.add("fch-hidden");$("#fchMagicLink").textContent="SIGN OUT"}else showAuth("login");return}
  if(e.target.closest("#fchAuthClose")||e.target.id==="fchAuthBackdrop"){hideAuth();return}
  const mode=e.target.closest("[data-auth-mode]");if(mode){$("#fchAuthForm").classList.remove("fch-hidden");$("#fchMagicLink").textContent="SEND A SECURE EMAIL SIGN-IN LINK";renderAuthMode(mode.dataset.authMode);return}
  if(e.target.closest("#fchMagicLink")){
   if(currentUser){sb.auth.signOut().then(({error})=>{if(error)authMessage(error.message,"error");else{hideAuth();toastNotice("Signed out.")}});return}
   const email=$("#fchEmail").value.trim();if(!email){authMessage("Enter your email address first.","error");return}
   $("#fchMagicLink").disabled=true;sb.auth.signInWithOtp({email,options:{emailRedirectTo:window.location.origin}}).then(({error})=>authMessage(error?error.message:"Check your inbox for a secure sign-in link.",error?"error":"success")).finally(()=>{$("#fchMagicLink").disabled=false});return;
  }
  if(e.target.closest("#fchSignInCalendar")){showAuth("login");return}
  if(e.target.closest("#saveResult")){
   const rows=localRows();if(!rows.length)return;const row=rows[0];
   const enriched=Object.assign({},row,{inputData:formSnapshot(),outputData:outputSnapshot()});rows[0]=enriched;setLocalRows(rows);
   if(currentUser){insertCalculation(enriched).then(r=>{if(r.error)toastNotice("Saved locally; cloud sync failed.");else toastNotice("Result saved to your FincraftHub account.")})}
   else toastNotice("Result saved on this device. Sign in to sync it.");
   return;
  }
  const del=e.target.closest("[data-delete-saved]");
  if(del&&pendingDelete&&pendingDelete.cloudId){sb.from("fch_saved_calculations").delete().eq("id",pendingDelete.cloudId).eq("user_id",currentUser?.id||"").then(({error})=>{if(error)toastNotice("Local item deleted; cloud delete failed.")});pendingDelete=null;return}
  if(e.target.closest("#themeToggle")){savePreferences();return}
 });
 document.addEventListener("click",e=>{const d=e.target.closest("[data-delete-saved]");if(d)pendingDelete=null});
 document.addEventListener("click",e=>{
  const open=e.target.closest("[data-open-saved]");if(!open)return;
  const row=localRows().find(x=>x.id===open.dataset.openSaved);if(!row||!row.inputData)return;
  setTimeout(()=>{Object.entries(row.inputData).forEach(([id,value])=>{const el=$("#"+CSS.escape(id));if(el)el.value=value});$("#toolForm")?.dispatchEvent(new Event("input",{bubbles:true}));},0);
 });
 document.addEventListener("click",e=>{
  if(!e.target.closest("#saveResult"))return;
 });
 document.addEventListener("click",e=>{
  if(!e.target.closest("#saveResult"))return;
 });
 document.addEventListener("click",e=>{
  if(!e.target.closest("#saveResult"))return;
 });
 document.addEventListener("click",e=>{
  if(!e.target.closest("#saveResult"))return;
 });
 document.addEventListener("click",e=>{
  if(!e.target.closest("#saveResult"))return;
 });
 document.addEventListener("click",e=>{
  if(!e.target.closest("#saveResult"))return;
 });
}
function capturePendingDelete(e){const b=e.target.closest("[data-delete-saved]");if(b){pendingDelete=localRows().find(x=>x.id===b.dataset.deleteSaved)||null}}
function capturePendingRestore(e){const b=e.target.closest("[data-open-saved]");if(b){window.__fchPendingRestore=localRows().find(x=>x.id===b.dataset.openSaved)||null}}
bindAuth();
document.addEventListener("click",capturePendingDelete,true);
document.addEventListener("click",capturePendingRestore,true);
bindWorkspaceClicks();
sb.auth.onAuthStateChange((event,session)=>{
 currentUser=session?.user||null;updateAccountButton();
 if(currentUser){Promise.resolve().then(initSignedInUser).catch(err=>console.warn("Account initialisation issue",err))}
 else{personalEvents=[];updateAccountButton()}
});
sb.auth.getSession().then(({data,error})=>{if(error)console.warn("Supabase session could not load",error.message);currentUser=data?.session?.user||null;updateAccountButton();if(currentUser)initSignedInUser().catch(err=>console.warn(err))});
window.FCH_PLATFORM={openCalendar:openCalendar,showAuth:showAuth,client:sb};
})();
