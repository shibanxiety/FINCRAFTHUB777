
(()=> {
"use strict";
const cfg=window.FCH_CONFIG;
if(!cfg||!window.supabase||typeof window.supabase.createClient!=="function"){
 console.error("FincraftHub platform services could not start: Supabase client/config unavailable.");
 return;
}
const sb=window.supabase.createClient(cfg.supabaseUrl,cfg.supabasePublishableKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
window.fchSupabase=sb;
const LEGACY_STORE="fch-saved-v1",SCOPED_STORE="fch-saved-v2:";
let currentUser=null,pendingSave=null,authMode="login",countryOptions=[{id:"IN",name:"India"},{id:"US",name:"United States"},{id:"GB",name:"United Kingdom"},{id:"SG",name:"Singapore"},{id:"HK",name:"Hong Kong"},{id:"JP",name:"Japan"},{id:"NZ",name:"New Zealand"},{id:"PH",name:"Philippines"},{id:"ZA",name:"South Africa"},{id:"ID",name:"Indonesia"}],userInitTask=null,userInitUid=null,calendarMonth=new Date(new Date().getFullYear(),new Date().getMonth(),1),selectedDate=isoDate(new Date()),publicEvents=[],personalEvents=[],countryCode="IN",calendarBusy=false,pendingDelete=null,calendarError="",publicError="",personalError="",calendarRequest=0,calendarStatusFilter="all",calendarTypeFilter="all",calendarLoadedAt=null,eventDraft=null,calendarMutation=false,authObserved=false;
const $=s=>document.querySelector(s);
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function isoDate(d){return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-")}
function scopeKey(uid=currentUser?.id||null){return SCOPED_STORE+(uid?"owner:"+encodeURIComponent(uid):"guest")}
function localRows(uid=currentUser?.id||null){try{const rows=JSON.parse(localStorage.getItem(scopeKey(uid))||"[]");return Array.isArray(rows)?rows:[]}catch(e){return[]}}
function setLocalRows(rows,uid=currentUser?.id||null){try{localStorage.setItem(scopeKey(uid),JSON.stringify(rows.slice(0,100)));return true}catch(e){console.warn("Could not update local saved-work cache",e);toastNotice("Could not update saved work on this device.");return false}}
function legacyRaw(){try{return localStorage.getItem(LEGACY_STORE)}catch(e){return null}}
function legacyArchiveAvailable(){const raw=legacyRaw();return !!raw&&raw.trim()!=="[]"&&raw.trim()!==""}
function updateLegacyRecovery(){const old=$("#fchLegacyExport");if(old)old.classList.toggle("fch-hidden",!!currentUser||!legacyArchiveAvailable())}
function exportLegacyArchive(){
 // Prior versions did not tag the owner of unsynced results. Never read them into
 // the current account or upload them. Offer a deliberate local recovery only while signed out.
 const raw=legacyRaw();if(currentUser||!legacyArchiveAvailable()||!raw)return;
 if(!window.confirm("Export this browser's old saved-work archive? It may contain calculations from a prior account. Only continue on your own trusted device. This creates a local file and does not upload anything."))return;
 let ext="json";try{JSON.parse(raw)}catch(e){ext="txt"}
 const url=URL.createObjectURL(new Blob([raw],{type:ext==="json"?"application/json":"text/plain"})),a=document.createElement("a");a.href=url;a.download="fincrafthub-legacy-device-archive."+ext;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
 toastNotice("Legacy history exported locally; it has not been uploaded.");
}
function accountMarkup(){if($("#fchAuthBackdrop"))return;const el=document.createElement("div");el.id="fchAuthBackdrop";el.className="fch-auth-backdrop fch-hidden";el.innerHTML='<section class="fch-auth-panel" role="dialog" aria-modal="true" aria-labelledby="fchAuthTitle"><button type="button" class="fch-auth-close" id="fchAuthClose" aria-label="Close">×</button><div class="fch-auth-kicker">FINCRAFTHUB / ACCOUNT</div><h2 class="fch-auth-title" id="fchAuthTitle">Your finance workspace.</h2><p class="fch-auth-copy" id="fchAuthCopy">Sign in to sync saved calculations and keep your calendar tools connected.</p><div class="fch-auth-tabs"><button type="button" data-auth-mode="login">SIGN IN</button><button type="button" data-auth-mode="signup">CREATE ACCOUNT</button></div><form id="fchAuthForm"><div class="fch-auth-field fch-hidden" id="fchNameField"><label for="fchFullName">FULL NAME</label><input id="fchFullName" autocomplete="name" maxlength="120"></div><div class="fch-auth-field"><label for="fchEmail">EMAIL ADDRESS</label><input id="fchEmail" type="email" autocomplete="email" required></div><div class="fch-auth-field" id="fchPasswordField"><label for="fchPassword">PASSWORD</label><input id="fchPassword" type="password" autocomplete="current-password" minlength="8"></div><button class="fch-auth-submit" id="fchAuthSubmit" type="submit">SIGN IN ↗</button></form><button type="button" class="fch-auth-magic" id="fchMagicLink">SEND A SECURE EMAIL SIGN-IN LINK</button><button type="button" class="fch-auth-magic fch-hidden" id="fchLegacyExport">EXPORT LEGACY DEVICE HISTORY (.JSON)</button><p class="fch-auth-message" id="fchAuthMessage" role="status"></p><p class="fch-auth-foot">Your account is shared with ReguCalendar through the existing Supabase identity. Account calculations sync only to your own account. Guest calculations and older device history are not uploaded automatically. Sign in before saving a calculation you want synced.</p></section>';document.body.appendChild(el)}
function authMessage(msg,type){const n=$("#fchAuthMessage");if(n){n.textContent=msg||"";n.className="fch-auth-message"+(type?" "+type:"")}}
function renderAuthMode(mode){authMode=mode==="signup"?"signup":"login";$("#fchAuthTitle").textContent=authMode==="signup"?"Create your workspace.":"Your finance workspace.";$("#fchAuthCopy").textContent=authMode==="signup"?"Use your existing email identity or create a new FincraftHub account.":"Sign in to sync saved calculations and keep your calendar tools connected.";$("#fchNameField").classList.toggle("fch-hidden",authMode!=="signup");$("#fchPasswordField").classList.remove("fch-hidden");$("#fchPassword").required=true;$("#fchPassword").autocomplete(authMode==="signup"?"new-password":"current-password");$("#fchAuthSubmit").textContent=authMode==="signup"?"CREATE ACCOUNT ↗":"SIGN IN ↗";document.querySelectorAll("[data-auth-mode]").forEach(b=>b.classList.toggle("active",b.dataset.authMode===authMode));authMessage("")}
function showAuth(mode){accountMarkup();$("#fchAuthForm").classList.remove("fch-hidden");document.querySelectorAll("[data-auth-mode]").forEach(b=>b.classList.remove("fch-hidden"));$("#fchMagicLink").textContent="SEND A SECURE EMAIL SIGN-IN LINK";renderAuthMode(mode||"login");updateLegacyRecovery();$("#fchAuthBackdrop").classList.remove("fch-hidden");setTimeout(()=>$("#fchEmail").focus(),50)}
function hideAuth(){$("#fchAuthBackdrop")?.classList.add("fch-hidden")}
function updateAccountButton(){const b=$("#accountButton");if(!b)return;if(currentUser){const label=(currentUser.email||"Account").split("@")[0];b.textContent=(label[0]||"U").toUpperCase();b.title=currentUser.email+" · Account settings";b.setAttribute("aria-label","Account: "+currentUser.email);b.dataset.signedIn="true"}else{b.textContent="S";b.title="Sign in to FincraftHub";b.setAttribute("aria-label","Sign in to FincraftHub");b.dataset.signedIn="false"}}
function formSnapshot(){const out={};document.querySelectorAll("#toolForm input,#toolForm select,#toolForm textarea").forEach(el=>{if(el.id&&el.type!=="hidden")out[el.id]=el.value});return out}
function outputSnapshot(){const n=$("#toolResults");return {text:n?(n.innerText||"").slice(0,12000):""}}
function patchSavedRow(id,patch,uid){const a=localRows(uid),i=a.findIndex(x=>x.id===id);if(i>=0){a[i]=Object.assign({},a[i],patch);setLocalRows(a,uid)}}
const pendingCalculationInserts=new Map();
async function insertCalculation(row,uid=currentUser?.id){
 if(!uid||currentUser?.id!==uid)return {error:new Error("Sign in to sync this result.")};
 if(!localRows(uid).some(x=>x.id===row.id))return {error:new Error("Result is not in this account's saved-work scope.")};
 const key=uid+":"+row.id;if(pendingCalculationInserts.has(key))return pendingCalculationInserts.get(key);
 const task=(async()=>{
  const payload={user_id:uid,tool_id:row.toolId,title:row.title,category:row.category,summary:row.summary||"",input_data:row.inputData||{},output_data:row.outputData||{}};
  try{
   const {data,error}=await sb.from("fch_saved_calculations").insert(payload).select("id").single();
   if(!error&&data?.id){patchSavedRow(row.id,{cloudId:data.id},uid);return {data}}
   return {error:error||new Error("Could not confirm saved result.")};
  }catch(error){return {error}}
 })().finally(()=>{pendingCalculationInserts.delete(key)});
 pendingCalculationInserts.set(key,task);return task;
}
async function syncSaved(uid=currentUser?.id){
 if(!uid||currentUser?.id!==uid)return;
 let rows=localRows(uid);
 for(const row of rows.filter(x=>!x.cloudId)){
  const res=await insertCalculation(row,uid);
  if(currentUser?.id!==uid)return;
  if(res.error)console.warn("A local saved item could not sync",res.error.message);
 }
 rows=localRows(uid);
 const cloudSnapshot=new Set(rows.filter(x=>x.cloudId).map(x=>x.cloudId));
 const {data,error}=await sb.from("fch_saved_calculations").select("id,tool_id,title,category,summary,input_data,output_data,created_at").eq("user_id",uid).order("created_at",{ascending:false}).limit(100);
 if(currentUser?.id!==uid)return;
 if(error){console.warn("Cloud saved work could not load",error.message);return}
 rows=localRows(uid);
 const localByCloud=new Map(rows.filter(x=>x.cloudId).map(x=>[x.cloudId,x]));
 const cloud=(data||[]).map(r=>{
  const old=localByCloud.get(r.id);
  return Object.assign({},old||{},{id:old?old.id:r.id,cloudId:r.id,toolId:r.tool_id,title:r.title,category:r.category,summary:r.summary,date:new Date(r.created_at).toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"}).toUpperCase(),inputData:r.input_data||{},outputData:r.output_data||{}});
 });
 const returned=new Set(cloud.map(x=>x.cloudId));
 const localOnly=rows.filter(x=>!x.cloudId||(!returned.has(x.cloudId)&&!cloudSnapshot.has(x.cloudId)));
 const merged=cloud.concat(localOnly).slice(0,100);
 setLocalRows(merged,uid);window.FCH_APP?.refreshSavedView?.();
}
async function savePreferences(){
 if(!currentUser)return;
 const theme=document.documentElement.dataset.theme==="light"?"light":"dark";
 const {error}=await sb.from("fch_workspace_preferences").upsert({user_id:currentUser.id,theme:theme,home_module:"overview",preferred_currency:"INR",updated_at:new Date().toISOString()},{onConflict:"user_id"});
 if(error)console.warn("Workspace preference could not sync",error.message)
}
async function loadPreferences(uid=currentUser?.id){
 if(!uid||currentUser?.id!==uid)return;
 const {data,error}=await sb.from("fch_workspace_preferences").select("theme").eq("user_id",uid).maybeSingle();
 if(currentUser?.id===uid&&!error&&data&&data.theme){document.documentElement.dataset.theme=data.theme;try{localStorage.setItem("fch-theme",data.theme)}catch(e){}}
}
async function initSignedInUser(){
 if(!currentUser)return;
 const uid=currentUser.id;
 if(userInitTask&&userInitUid===uid)return userInitTask;
 userInitUid=uid;
 const task=(async()=>{
  updateAccountButton();
  await loadPreferences(uid);
  if(currentUser?.id!==uid)return;
  await syncSaved(uid);
  if(currentUser?.id===uid&&$("#fchAuthBackdrop"))hideAuth();
 })().finally(()=>{if(userInitTask===task){userInitTask=null;userInitUid=null}});
 userInitTask=task;
 return task;
}
function bindAuth(){
 accountMarkup();
 $("#fchAuthForm").addEventListener("submit",async e=>{
  e.preventDefault();const email=$("#fchEmail").value.trim(),password=$("#fchPassword").value,btn=$("#fchAuthSubmit");
  if(!email||!password){authMessage("Enter your email and password.","error");return}
  if(authMode==="signup"&&password.length<8){authMessage("Use a password with at least 8 characters.","error");return}
  btn.disabled=true;btn.textContent=authMode==="signup"?"CREATING ACCOUNT…":"SIGNING IN…";authMessage("");
  try{
   if(authMode==="signup"){
    const fullName=$("#fchFullName").value.trim();
    const {data,error}=await sb.auth.signUp({email,password,options:{emailRedirectTo:window.location.origin,data:{full_name:fullName}}});
    if(error)throw error;
    authMessage(data.session?"Account created. Your workspace is ready.":"Account created. Check your email to confirm the address, then return here to sign in.","success");
   }else{
    const {error}=await sb.auth.signInWithPassword({email,password});if(error)throw error;
    authMessage("Signed in. Syncing your workspace…","success");
   }
  }catch(err){authMessage(err.message||"Authentication failed. Try again.","error")}
  finally{btn.disabled=false;btn.textContent=authMode==="signup"?"CREATE ACCOUNT ↗":"SIGN IN ↗"}
 });
}
function dateLabel(d){return new Intl.DateTimeFormat("en-IN",{weekday:"long",day:"numeric",month:"long",year:"numeric"}).format(d)}
function monthLabel(d){return new Intl.DateTimeFormat("en-IN",{month:"long",year:"numeric"}).format(d)}
function setNavCalendar(){document.querySelectorAll(".nav-item").forEach(n=>n.classList.toggle("active",n.dataset.page==="calendar"));const crumb=$("#crumbCurrent");if(crumb)crumb.textContent="REGUCALENDAR"}
function calendarVisible(){return !!$("#mainContent")?.querySelector(".fch-calendar-page")}
function calendarSpan(month){
 const y=month.getFullYear(),m=month.getMonth(),first=new Date(y,m,1),offset=(first.getDay()+6)%7;
 return {first:isoDate(first),last:isoDate(new Date(y,m+1,0)),gridStart:isoDate(new Date(y,m,1-offset)),gridEnd:isoDate(new Date(y,m,42-offset))};
}
function dateFromISO(key){return new Date(key+"T12:00:00")}
function validDate(key){return /^\d{4}-\d{2}-\d{2}$/.test(key)&&Number.isFinite(dateFromISO(key).getTime())&&isoDate(dateFromISO(key))===key}
function shiftDate(key,n){const date=dateFromISO(key);date.setDate(date.getDate()+n);return isoDate(date)}
function isVerified(e){return e.verification_status==="verified"&&e.publication_status==="published"}
function isUnderReview(e){return e.verification_status==="source_found"||e.publication_status==="source_found"}
function allDayEvents(){
 const rows=(publicEvents||[]).filter(e=>e&&validDate(e.event_date||""));
 if(!currentUser)return rows;
 return rows.concat((personalEvents||[]).filter(e=>validDate(e.start_date||"")&&validDate(e.end_date||"")).map(e=>({event_id:e.id,event_date:e.start_date,event_end:e.end_date,title:e.title,description:e.description,event_kind:"personal",verification_status:"personal",publication_status:"private",source_url:e.source_url,source_label:e.source_title,personal:true,raw:e})));
}
function eventStart(e){return e.event_date}
function eventEnd(e){return e.event_end||e.event_date}
function typeMatches(e){return calendarTypeFilter==="all"||(calendarTypeFilter==="other"?!["deadline","holiday","personal"].includes(e.event_kind):e.event_kind===calendarTypeFilter)}
function statusMatches(e){
 if(e.personal)return true;
 if(calendarStatusFilter==="verified")return isVerified(e);
 if(calendarStatusFilter==="review")return isUnderReview(e)||!isVerified(e);
 return true;
}
function filteredEvents(){return allDayEvents().filter(e=>typeMatches(e)&&statusMatches(e))}
function eventsForDate(date){return filteredEvents().filter(e=>eventStart(e)<=date&&eventEnd(e)>=date)}
function monthEvents(rows=allDayEvents()){
 const span=calendarSpan(calendarMonth);return rows.filter(e=>eventStart(e)<=span.last&&eventEnd(e)>=span.first)
}
function safeSource(url){try{const u=new URL(url);return u.protocol==="https:"?u.href:""}catch(e){return ""}}
function eventCard(e){
 const verified=isVerified(e),personal=!!e.personal,review=isUnderReview(e);
 const badge=personal?"YOUR EVENT":verified?"VERIFIED":review?"SOURCE FOUND · REVIEW":"UNVERIFIED";
 const badgeClass=personal?"":verified?"verified":review?"review":"";
 const description=e.description||"",source=safeSource(e.source_url),time=personal&&e.raw&&!e.raw.all_day?[e.raw.start_time,e.raw.end_time].filter(Boolean).map(t=>String(t).slice(0,5)).join(" – "):"";
 const when=personal&&eventEnd(e)!==eventStart(e)?dateLabel(dateFromISO(eventStart(e)))+" – "+dateLabel(dateFromISO(eventEnd(e))):"";
 return '<article class="fch-event-row"><div class="fch-event-badge '+badgeClass+'">'+badge+'</div><div class="fch-event-title">'+esc(e.title||"Untitled event")+'</div><div class="fch-event-meta">'+esc((e.event_kind||"event").toUpperCase())+(e.jurisdiction?" · "+esc(e.jurisdiction):"")+(e.authority_name?" · "+esc(e.authority_name):"")+'</div>'+(when||time?'<div class="fch-event-meta">'+esc([when,time].filter(Boolean).join(" · "))+'</div>':"")+(personal&&e.raw?.location?'<div class="fch-event-meta">'+esc(e.raw.location)+'</div>':"")+(description?'<div class="fch-event-desc">'+esc(description.slice(0,700))+'</div>':"")+(source?'<a href="'+esc(source)+'" target="_blank" rel="noopener">'+esc(e.source_label||"OPEN SOURCE")+' ↗</a>':"")+(personal?'<button type="button" class="text-button" data-fch-delete-event="'+esc(e.event_id)+'" '+(calendarMutation?"disabled":"")+'>DELETE YOUR EVENT ×</button>':"")+'</article>';
}
function statusText(){
 if(calendarBusy)return "Loading calendar data…";
 const notes=[];
 if(publicError)notes.push("Public feed unavailable. Retry to see deadlines and holidays.");
 if(personalError)notes.push("Personal events unavailable. Retry; existing events have not been changed.");
 const rows=monthEvents();
 if(!publicError){
  const live=rows.filter(e=>!e.personal);
  notes.push(live.length+" public events ("+live.filter(isVerified).length+" verified, "+live.filter(e=>!isVerified(e)).length+" under review/unverified)");
 }
 if(currentUser&&!personalError)notes.push(rows.filter(e=>e.personal).length+" personal events");
 if(!currentUser)notes.push("Sign in for private events");
 if(!publicError&&!personalError&&calendarLoadedAt)notes.push("Checked "+calendarLoadedAt.toLocaleTimeString("en-IN",{hour:"2-digit",minute:"2-digit"}));
 return notes.join(" · ")
}
function emptyAgenda(){
 if(calendarBusy)return "Loading events for the selected date…";
 if(publicError||personalError)return "Some events could not be loaded. Retry before relying on this date.";
 return "No events match your selected date and filters. Absence of an entry does not confirm that no legal deadline exists.";
}
function draftForDate(){return eventDraft||{title:"",start:selectedDate,end:selectedDate,details:""}}
function calendarMarkup(){
 const d=calendarMonth,y=d.getFullYear(),m=d.getMonth(),first=new Date(y,m,1),offset=(first.getDay()+6)%7;
 const start=new Date(y,m,1-offset),today=isoDate(new Date());let days="";
 for(let i=0;i<42;i++){
  const cell=new Date(start.getFullYear(),start.getMonth(),start.getDate()+i),key=isoDate(cell),items=eventsForDate(key),inside=cell.getMonth()===m;
  const dots=items.slice(0,4).map(e=>'<i class="'+(e.personal?"personal":isVerified(e)?"verified":"review")+'" aria-hidden="true"></i>').join("");
  const label=dateLabel(cell)+", "+items.length+" matching event"+(items.length===1?"":"s")+(key===today?", today":"");
  days+='<button type="button" class="fch-day '+(inside?"":"outside")+' '+(key===selectedDate?"selected ":"")+(key===today?"today":"")+'" data-fch-date="'+key+'" aria-label="'+esc(label)+'" aria-pressed="'+(key===selectedDate?"true":"false")+'" '+(key===today?'aria-current="date" ':'')+'tabindex="'+(key===selectedDate?"0":"-1")+'"><span class="fch-day-num">'+cell.getDate()+'</span><span class="fch-day-dots">'+dots+'</span>'+(items.length?'<span class="fch-day-count">'+items.length+' item'+(items.length===1?"":"s")+'</span>':"")+'</button>';
 }
 const dayEvents=eventsForDate(selectedDate),agenda=dayEvents.length?dayEvents.map(eventCard).join(""):'<div class="fch-empty">'+esc(emptyAgenda())+'</div>';
 const opt=(items,selected)=>items.map(([id,label])=>'<option value="'+esc(id)+'" '+(id===selected?"selected":"")+'>'+esc(label)+'</option>').join("");
 const draft=draftForDate(),disabled=calendarMutation?"disabled":"";
 return '<div class="fch-calendar-page"><header class="fch-calendar-head"><div><h1>ReguCalendar<span class="heading-dot">.</span></h1><p>Tax, regulatory and licensing dates alongside your personal calendar. Public dates are shown with their verification status and source trail.</p></div><div class="fch-calendar-actions"><select id="fchCountry" aria-label="Select country">'+opt(countryOptions.map(c=>[c.id,c.name]),countryCode)+'</select><select id="fchEventKind" aria-label="Filter event type">'+opt([["all","All event types"],["deadline","Deadlines"],["holiday","Holidays"],["personal","My events"],["other","Other events"]],calendarTypeFilter)+'</select><select id="fchEventStatus" aria-label="Filter public verification status">'+opt([["all","All public statuses"],["verified","Verified public only"],["review","Needs review"]],calendarStatusFilter)+'</select><button type="button" id="fchToday">Today</button><button type="button" id="fchRetry">Refresh</button><button type="button" id="fchMonthExport" title="Export eligible public and your visible personal events for this month" '+(calendarBusy||publicError||personalError?'disabled':'')+'>Export month (.ics)</button><a href="https://regucalendar.vercel.app/" target="_blank" rel="noopener">FULL REGUCALENDAR ↗</a></div></header><div class="fch-load-note" id="fchCalendarStatus" role="status" aria-live="polite">'+esc(statusText())+'</div><div class="fch-calendar-shell"><section class="fch-calendar-board" aria-busy="'+(calendarBusy?"true":"false")+'"><div class="fch-month-nav"><button type="button" id="fchPrevMonth" aria-label="Previous month">←</button><strong aria-live="polite">'+esc(monthLabel(d))+'</strong><button type="button" id="fchNextMonth" aria-label="Next month">→</button></div><div class="fch-weekdays"><span>MON</span><span>TUE</span><span>WED</span><span>THU</span><span>FRI</span><span>SAT</span><span>SUN</span></div><div class="fch-month-grid" aria-label="'+esc(monthLabel(d))+'">'+days+'</div></section><aside class="fch-calendar-agenda"><h2 class="fch-agenda-title">Day agenda</h2><div class="fch-agenda-date">'+esc(dateLabel(dateFromISO(selectedDate)))+'</div>'+agenda+'</aside></div><div class="fch-calendar-bottom"><section class="fch-calendar-add"><h3>Add a personal event</h3><p>Private to your account and synced with the existing ReguCalendar. The end date is inclusive.</p>'+(currentUser?'<form class="fch-add-form" id="fchAddEvent"><label>Event title<input id="fchEventTitle" maxlength="160" placeholder="Event title" value="'+esc(draft.title)+'" required '+disabled+'></label><label>Start date<input id="fchEventDate" type="date" value="'+esc(draft.start)+'" required '+disabled+'></label><label>End date<input id="fchEventEnd" type="date" value="'+esc(draft.end)+'" required '+disabled+'></label><label>Notes (optional)<input id="fchEventDetails" maxlength="500" value="'+esc(draft.details)+'" '+disabled+'></label><button type="submit" '+disabled+'>'+(calendarMutation?"SAVING…":"ADD EVENT +")+'</button></form>':'<div class="fch-account-card"><span>Sign in to create personal events.</span><button type="button" id="fchSignInCalendar">SIGN IN ↗</button></div>')+'</section><p class="fch-source-note">A “SOURCE FOUND” label means a relevant primary source has been identified but the date or applicability remains under review. Export includes only verified published public events and your matching personal events for this month. Review source links before acting on a legal deadline; coverage varies by jurisdiction.</p></div></div>';
}
async function loadCalendarData({focusDate=false}={}){
 const request=++calendarRequest,uid=currentUser?.id||null,country=countryCode,span=calendarSpan(calendarMonth);
 calendarBusy=true;calendarError="";publicError="";personalError="";calendarLoadedAt=null;
 publicEvents=[];personalEvents=[];
 if(calendarVisible())renderCalendar({focusDate});
 const result=async p=>{try{return await p}catch(error){return {data:null,error}}};
 const publicPromise=()=>sb.from("calendar_public_events").select("event_id,country_id,category_id,event_date,title,description,period,jurisdiction,authority_name,source_url,source_label,event_kind,verification_status,publication_status,event_type").eq("country_id",country).gte("event_date",span.gridStart).lte("event_date",span.gridEnd).order("event_date",{ascending:true}).order("event_id",{ascending:true});
 const personalPromise=()=>uid?sb.from("user_calendar_events").select("id,title,start_date,end_date,all_day,start_time,end_time,location,description,color,source_url,source_title").eq("user_id",uid).gte("end_date",span.gridStart).lte("start_date",span.gridEnd).order("start_date",{ascending:true}).order("id",{ascending:true}):Promise.resolve({data:[],error:null});
 // Supabase defaults to a bounded response size. Query the visible six-week span with
 // deterministic ordering and fetch subsequent pages without mixing request generations.
 async function readPaged(build){
  const data=[];for(let page=0;page<20;page++){
   let query;try{query=build()}catch(error){return {data:[],error}}
   let requestQuery;try{requestQuery=query&&typeof query.range==="function"?query.range(page*500,page*500+499):query}catch(error){return {data:[],error}}
   const r=await result(requestQuery);
   if(r.error)return {data:[],error:r.error};
   const batch=r.data||[];data.push(...batch);
   if(batch.length<500||!query||typeof query.range!=="function")return {data,error:null};
  }
  return {data:[],error:new Error("Calendar result exceeded the supported page limit.")}
 }
 const [a,b]=await Promise.all([readPaged(publicPromise),readPaged(personalPromise)]);
 // Never let older navigation or an old signed-in identity overwrite the current view.
 if(request!==calendarRequest||uid!==(currentUser?.id||null)||country!==countryCode)return;
 if(a.error){publicError="Public feed unavailable";console.warn("Calendar public feed could not load",a.error.message)}else publicEvents=a.data||[];
 if(b.error){personalError="Personal feed unavailable";console.warn("Personal events could not load",b.error.message)}else personalEvents=b.data||[];
 calendarBusy=false;calendarLoadedAt=new Date();calendarError=[publicError,personalError].filter(Boolean).join(" · ");
 if(calendarVisible())renderCalendar({focusDate:focusDate&&document.activeElement?.matches?.("[data-fch-date]")})
}
function navigateToDate(date,focusDate=false){
 if(!validDate(date))return;
 if(!eventDraft?.title&&!eventDraft?.details)eventDraft=null;
 selectedDate=date;
 const next=dateFromISO(date),changed=next.getMonth()!==calendarMonth.getMonth()||next.getFullYear()!==calendarMonth.getFullYear();
 if(changed){calendarMonth=new Date(next.getFullYear(),next.getMonth(),1);loadCalendarData({focusDate})}
 else renderCalendar({focusDate});
}
function monthStep(n){
 const next=new Date(calendarMonth.getFullYear(),calendarMonth.getMonth()+n,1);
 navigateToDate(isoDate(next));
}
function readDraft(){
 const title=$("#fchEventTitle"),start=$("#fchEventDate"),end=$("#fchEventEnd"),details=$("#fchEventDetails");
 if(title&&start&&end&&details)eventDraft={title:title.value,start:start.value,end:end.value,details:details.value};
 return draftForDate()
}
async function addPersonalEvent(e){
 e.preventDefault();if(!currentUser){showAuth("login");return}
 if(calendarMutation)return;
 const {title:raw,start,end,details}=readDraft(),title=raw.trim(),uid=currentUser.id;
 if(!title||title.length>160||!validDate(start)||!validDate(end)||end<start){toastNotice("Enter an event title and valid date range. End date cannot precede start.");return}
 calendarMutation=true;renderCalendar();
 try{
  const {data,error}=await sb.from("user_calendar_events").insert({user_id:uid,title,start_date:start,end_date:end,all_day:true,color:"blue",description:details.trim()||null}).select("id").single();
  if(uid!==currentUser?.id)return;
  if(error||!data?.id){toastNotice("Could not confirm event was saved. Refresh before retrying.");console.warn("Personal event insert",error?.message);return}
  eventDraft=null;calendarTypeFilter="all";selectedDate=start;
  const month=dateFromISO(start);calendarMonth=new Date(month.getFullYear(),month.getMonth(),1);
  await loadCalendarData();toastNotice("Personal event added.");
 }catch(err){if(uid===currentUser?.id)toastNotice("Event save could not be confirmed. Refresh before retrying.");console.warn("Personal event insert",err)}
 finally{if(uid===currentUser?.id){calendarMutation=false;if(calendarVisible())renderCalendar()}}
}
async function deletePersonalEvent(id){
 const uid=currentUser?.id,row=personalEvents.find(e=>e.id===id);
 if(!uid||!row||calendarMutation)return;
 if(!window.confirm('Delete "'+String(row.title||"this event")+'"? This removes it from your ReguCalendar account.'))return;
 calendarMutation=true;renderCalendar();
 try{
  const {data,error}=await sb.from("user_calendar_events").delete().eq("id",id).eq("user_id",uid).select("id");
  if(uid!==currentUser?.id)return;
  if(error||!data?.some(x=>x.id===id)){toastNotice("Could not confirm event deletion. Refresh and check.");return}
  await loadCalendarData();toastNotice("Personal event deleted.");
 }catch(err){if(uid===currentUser?.id)toastNotice("Event deletion could not be confirmed. Refresh and check.");console.warn("Personal event delete",err)}
 finally{if(uid===currentUser?.id){calendarMutation=false;if(calendarVisible())renderCalendar()}}
}
function icsEscape(v){return String(v??"").replace(/\\/g,"\\\\").replace(/\r\n|\r|\n/g,"\\n").replace(/;/g,"\\;").replace(/,/g,"\\,")}
function icsDate(s){return s.replace(/-/g,"")}
function icsTime(s){return (String(s||"").replace(/:/g,"").split(".")[0]+"000000").slice(0,6)}
function foldContentLine(line){
 const enc=new TextEncoder();let output="",part="",bytes=0;
 for(const ch of line){const size=enc.encode(ch).length;if(bytes+size>75){output+=part+"\r\n";part=" ";bytes=1}part+=ch;bytes+=size}
 return output+part
}
function exportableMonthEvents(){return monthEvents(filteredEvents()).filter(e=>e.personal||isVerified(e))}
function buildCalendarFile(rows){
 const stamp=new Date().toISOString().replace(/[-:]/g,"").replace(/\.\d{3}/,"");
 const lines=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//FincraftHub//ReguCalendar//EN","CALSCALE:GREGORIAN","METHOD:PUBLISH"];
 for(const e of rows){
  const start=eventStart(e),end=eventEnd(e);if(!validDate(start)||!validDate(end)||end<start)continue;
  const uid=encodeURIComponent(String(e.event_id||start+"-"+e.title));
  lines.push("BEGIN:VEVENT","UID:"+uid+"@fincrafthub.regucalendar","DTSTAMP:"+stamp);
  if(e.personal&&e.raw?.all_day===false&&e.raw.start_time){
   lines.push("DTSTART:"+icsDate(start)+"T"+icsTime(e.raw.start_time));
   if(e.raw.end_time)lines.push("DTEND:"+icsDate(end)+"T"+icsTime(e.raw.end_time));
  }else{lines.push("DTSTART;VALUE=DATE:"+icsDate(start),"DTEND;VALUE=DATE:"+icsDate(shiftDate(end,1)))}
  lines.push("SUMMARY:"+icsEscape(e.title||"Untitled event"));
  if(e.description)lines.push("DESCRIPTION:"+icsEscape(e.description));
  if(e.personal&&e.raw?.location)lines.push("LOCATION:"+icsEscape(e.raw.location));
  const source=safeSource(e.source_url);if(source)lines.push("URL:"+source.replace(/[\r\n]/g,""));
  lines.push("CATEGORIES:"+icsEscape(e.event_kind||"event"),"END:VEVENT");
 }
 lines.push("END:VCALENDAR");
 return lines.map(foldContentLine).join("\r\n")+"\r\n"
}
function exportCalendarMonth(){
 if(calendarBusy||publicError||personalError)return;
 const rows=exportableMonthEvents();
 if(!rows.length){toastNotice("No verified or personal events match your month and filters.");return}
 const file=new Blob([buildCalendarFile(rows)],{type:"text/calendar;charset=utf-8"});
 const url=URL.createObjectURL(file),a=document.createElement("a");
 a.href=url;a.download="regucalendar-"+countryCode+"-"+isoDate(calendarMonth).slice(0,7)+".ics";document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
 toastNotice(rows.length+" calendar event"+(rows.length===1?"":"s")+" exported.");
}
function renderCalendar({focusDate=false}={}){
 const main=$("#mainContent");if(!main)return;
 main.innerHTML=calendarMarkup();setNavCalendar();
 $("#fchPrevMonth").addEventListener("click",()=>monthStep(-1));
 $("#fchNextMonth").addEventListener("click",()=>monthStep(1));
 $("#fchToday").addEventListener("click",()=>navigateToDate(isoDate(new Date())));
 $("#fchRetry").addEventListener("click",()=>loadCalendarData());
 $("#fchMonthExport").addEventListener("click",exportCalendarMonth);
 main.querySelectorAll("[data-fch-date]").forEach(b=>{
  b.addEventListener("click",()=>navigateToDate(b.dataset.fchDate,true));
  b.addEventListener("keydown",ev=>{
   const step={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7}[ev.key];
   if(step!==undefined){ev.preventDefault();navigateToDate(shiftDate(b.dataset.fchDate,step),true)}
  })
 });
 if(focusDate)main.querySelector('[data-fch-date="'+selectedDate+'"]')?.focus({preventScroll:true});
 $("#fchCountry").addEventListener("change",e=>{countryCode=e.target.value;loadCalendarData()});
 $("#fchEventKind").addEventListener("change",e=>{calendarTypeFilter=e.target.value;renderCalendar();$("#fchEventKind")?.focus({preventScroll:true})});
 $("#fchEventStatus").addEventListener("change",e=>{calendarStatusFilter=e.target.value;renderCalendar();$("#fchEventStatus")?.focus({preventScroll:true})});
 const form=$("#fchAddEvent");
 form?.addEventListener("input",e=>{readDraft();if(e.target.id==="fchEventDate"&&validDate(eventDraft.start)&&eventDraft.end<eventDraft.start){eventDraft.end=eventDraft.start;$("#fchEventEnd").value=eventDraft.end}});
 form?.addEventListener("submit",addPersonalEvent);
 main.querySelectorAll("[data-fch-delete-event]").forEach(b=>b.addEventListener("click",()=>deletePersonalEvent(b.dataset.fchDeleteEvent)));
}
async function openCalendar(){
 if(!$("#mainContent"))return;
 calendarMonth=new Date(calendarMonth.getFullYear(),calendarMonth.getMonth(),1);
 if(!calendarVisible())renderCalendar();
 await loadCalendarData();
}
function bindWorkspaceClicks(){
 document.addEventListener("click",e=>{
  const datePage=e.target.closest('[data-page="calendar"]');
  if(datePage){e.preventDefault();e.stopImmediatePropagation();document.body.classList.remove("sidebar-open");openCalendar();return}
  if(e.target.closest("#accountButton")){
   e.preventDefault();showAuth("login");
   if(currentUser){
    $("#fchAuthTitle").textContent="Account connected.";$("#fchAuthCopy").textContent=currentUser.email;
    $("#fchAuthForm").classList.add("fch-hidden");
    document.querySelectorAll("[data-auth-mode]").forEach(b=>b.classList.add("fch-hidden"));
    $("#fchMagicLink").textContent="SIGN OUT";
   }else{
    $("#fchAuthForm").classList.remove("fch-hidden");
    document.querySelectorAll("[data-auth-mode]").forEach(b=>b.classList.remove("fch-hidden"));
    $("#fchMagicLink").textContent="SEND A SECURE EMAIL SIGN-IN LINK";
   }
   return;
  }
  if(e.target.closest("#fchAuthClose")||e.target.id==="fchAuthBackdrop"){hideAuth();return}
  const mode=e.target.closest("[data-auth-mode]");
  if(mode){
   $("#fchAuthForm").classList.remove("fch-hidden");$("#fchMagicLink").textContent="SEND A SECURE EMAIL SIGN-IN LINK";
   document.querySelectorAll("[data-auth-mode]").forEach(b=>b.classList.remove("fch-hidden"));
   renderAuthMode(mode.dataset.authMode);return;
  }
  if(e.target.closest("#fchLegacyExport")){exportLegacyArchive();return}
  if(e.target.closest("#fchMagicLink")){
   if(currentUser){sb.auth.signOut().then(({error})=>{if(error)authMessage(error.message,"error");else{hideAuth();toastNotice("Signed out.")}});return}
   const email=$("#fchEmail").value.trim();if(!email){authMessage("Enter your email address first.","error");return}
   $("#fchMagicLink").disabled=true;
   sb.auth.signInWithOtp({email,options:{emailRedirectTo:window.location.origin}})
    .then(({error})=>authMessage(error?"Could not send the email link: "+error.message:"Check your inbox for a secure sign-in link.",error?"error":"success"))
    .finally(()=>{$("#fchMagicLink").disabled=false});
   return;
  }
  if(e.target.closest("#fchSignInCalendar")){showAuth("login");return}
  if(e.target.closest("#saveResult")){
   const before=pendingSave;pendingSave=null;const uid=currentUser?.id||null;
   const rows=localRows(uid);if(!before||before.uid!==uid||!rows.length||rows[0].id===before.id)return;
   const row=rows[0],enriched=Object.assign({},row,{inputData:formSnapshot(),outputData:outputSnapshot()});
   rows[0]=enriched;setLocalRows(rows,uid);
   if(uid){insertCalculation(enriched,uid).then(r=>{if(currentUser?.id!==uid)return;if(r.error)toastNotice("Saved locally in your account's device workspace; cloud sync failed.");else toastNotice("Result saved to your FincraftHub account.")})}
   else toastNotice("Saved to the guest workspace on this device. Guest history is not uploaded on sign-in.");
   return;
  }
  const del=e.target.closest("[data-delete-saved]");
  if(del){
   const target=pendingDelete;pendingDelete=null;
   if(target&&target.uid===currentUser?.id&&target.cloudId){
    sb.from("fch_saved_calculations").delete().eq("id",target.cloudId).eq("user_id",target.uid)
     .then(({error})=>{if(error)toastNotice("Local item deleted; cloud delete failed.")});
   }
   return;
  }
  if(e.target.closest("#themeToggle")){savePreferences();return}
 });
 document.addEventListener("click",e=>{
  const open=e.target.closest("[data-open-saved]");if(!open)return;
  const uid=currentUser?.id||null,row=localRows(uid).find(x=>x.id===open.dataset.openSaved);if(!row||!row.inputData)return;
  setTimeout(()=>{
   if(uid!==(currentUser?.id||null))return;
   Object.entries(row.inputData).forEach(([id,value])=>{const el=document.getElementById(id);if(el)el.value=value});
   $("#toolForm")?.dispatchEvent(new Event("input",{bubbles:true}));
  },0);
 });
}
function capturePendingSave(e){const b=e.target.closest("#saveResult");if(b){const uid=currentUser?.id||null;pendingSave={uid,id:localRows(uid)[0]?.id||null}}}
function capturePendingDelete(e){const b=e.target.closest("[data-delete-saved]");if(b){const uid=currentUser?.id||null,row=localRows(uid).find(x=>x.id===b.dataset.deleteSaved);pendingDelete=row?Object.assign({},row,{uid}):null}}
function capturePendingRestore(e){const b=e.target.closest("[data-open-saved]");if(b){window.__fchPendingRestore=localRows().find(x=>x.id===b.dataset.openSaved)||null}}
function acceptSession(session,{initial=false}={}){
 const next=session?.user||null,oldId=currentUser?.id||null,newId=next?.id||null;
 currentUser=next;updateAccountButton();
 if(initial||oldId!==newId){
  // Invalidate old calendar requests and clear private cache before the next identity can render.
  calendarRequest++;personalEvents=[];publicEvents=[];calendarBusy=false;calendarMutation=false;eventDraft=null;pendingSave=null;pendingDelete=null;window.__fchPendingRestore=null;
  updateLegacyRecovery();
  // Keep per-owner/guest storage intact. Clear private screen content on a signed-in identity change.
  if(calendarVisible()){calendarBusy=true;renderCalendar()}
  else if(oldId&&oldId!==newId)window.FCH_APP?.openPage?.("overview");
  else window.FCH_APP?.refreshSavedView?.()
  setTimeout(()=>{
   if(newId!==(currentUser?.id||null))return;
   if(calendarVisible())loadCalendarData().catch(err=>console.warn("Calendar refresh failed",err));
   if(currentUser)initSignedInUser().catch(err=>console.warn("Account initialisation issue",err));
  },0);
 }
}
bindAuth();
document.addEventListener("click",capturePendingSave,true);
document.addEventListener("click",capturePendingDelete,true);
document.addEventListener("click",capturePendingRestore,true);
bindWorkspaceClicks();
sb.auth.onAuthStateChange((event,session)=>{
 // The callback is synchronous; defer calls that use the Supabase client until after auth releases its lock.
 const initial=!authObserved;
 authObserved=true;acceptSession(session,{initial});
});
sb.auth.getSession().then(({data,error})=>{if(error)console.warn("Supabase session could not load",error.message);if(!authObserved){authObserved=true;acceptSession(data?.session||null,{initial:true})}});
window.FCH_PLATFORM={openCalendar:openCalendar,showAuth:showAuth,client:sb,getLocalSaved:()=>localRows(),setLocalSaved:rows=>setLocalRows(rows)};
})();
