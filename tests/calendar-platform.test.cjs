"use strict";
// Run: node tests/calendar-platform.test.cjs
// Uses deterministic test-only fixtures and a mocked Supabase client. No live mutations.
const fs=require("node:fs");
const path=require("node:path");

async function runTests(source,primitives={}){
 const {TextEncoder:Encoder=TextEncoder,URL:URLImpl=URL}=primitives;
 const makeNode=()=>({autocomplete:"",innerHTML:"",dataset:{},listeners:{},addEventListener(n,fn){this.listeners[n]=fn},querySelector(s){return s===".fch-calendar-page"&&this.innerHTML.includes('class="fch-calendar-page"')?this:null},querySelectorAll(){return []},setAttribute(){},removeAttribute(){},scrollIntoView(){},reportValidity(){return true},showModal(){this.open=true},close(){this.open=false},focus(){},classList:new class{constructor(){this.classes=new Set()}toggle(name,force){const on=force===undefined?!this.classes.has(name):force;on?this.classes.add(name):this.classes.delete(name);return on}add(name){this.classes.add(name)}remove(name){this.classes.delete(name)}contains(name){return this.classes.has(name)}}});
 const nodes=new Map();
 const document={querySelector(s){if(!nodes.has(s))nodes.set(s,makeNode());return nodes.get(s)},querySelectorAll(){return []},documentElement:{dataset:{theme:"light"}},activeElement:null,body:{appendChild(){}},createElement(){return {href:"",download:"",click(){downloads.push({name:this.download,href:this.href})},remove(){}}}};
 const queryLog=[],viewChanges=[],scheduled=[],downloads=[],exportedBlobs=[];
 let respond=async()=>({data:[],error:null});
 class Query{
  constructor(table){this.info={table,eq:[],neq:[],gte:[],lte:[],order:[],range:null};queryLog.push(this.info)}
  select(){return this} eq(...a){this.info.eq.push(a);return this} neq(...a){this.info.neq.push(a);return this}
  gte(...a){this.info.gte.push(a);return this} lte(...a){this.info.lte.push(a);return this}
  order(...a){this.info.order.push(a);return this} range(...a){this.info.range=a;return this}
  insert(x){this.info.insert=x;return this}delete(){this.info.delete=true;return this}
  single(){return this}maybeSingle(){return this}limit(){return this}then(resolve,reject){return Promise.resolve(respond(this.info)).then(resolve,reject)}
 }
 const sb={from(table){return new Query(table)}},window={location:{origin:"https://workspace.invalid"},FCH_CONFIG:{supabaseUrl:"https://example.invalid",supabasePublishableKey:"test"},supabase:{createClient(){return sb}},FCH_APP:{openPage(p){viewChanges.push(p)},refreshSavedView(){viewChanges.push("refresh")}},FCH_FORMULA:{authChanged(options){viewChanges.push("formula-cleared");viewChanges.push(options?.clearContext?"source-cleared":"source-preserved")}},confirm(){return true}};
 const TestURL=class extends URLImpl{static createObjectURL(blob){exportedBlobs.push(blob);return "blob:test"}static revokeObjectURL(){}};class TestBlob{constructor(parts,options){this.parts=parts;this.type=options?.type}}
 const storage=new Map(),localStorage={getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)};
 const consoleStub={warn(){},error(){}},notices=[];
 // Expose the actual private functions in a test-only copy before the browser bootstrap.
 const marker="\nbindAuth();\n";const idx=source.lastIndexOf(marker);if(idx<0)throw Error("Calendar bootstrap marker not found");
 const hook=source.slice(0,idx)+'\nreturn {calendarSpan,validDate,shiftDate,isVerified,isUnderReview,allDayEvents,eventsForDate,monthEvents,buildCalendarFile,exportableMonthEvents,loadCalendarData,openCalendar,navigateToDate,renderCalendar,addPersonalEvent,deletePersonalEvent,statusText,calendarMarkup,localRows,setLocalRows,scopeKey,legacyArchiveAvailable,legacyRaw,exportLegacyArchive,showAuth,hideAuth,renderAuthMode,performAuth,readAuthReturn,matchesRecovery,insertCalculation,syncSaved,acceptSession,setState(v){if("month" in v)calendarMonth=v.month;if("selected" in v)selectedDate=v.selected;if("country" in v)countryCode=v.country;if("user" in v)currentUser=v.user;if("public" in v)publicEvents=v.public;if("personal" in v)personalEvents=v.personal;if("type" in v)calendarTypeFilter=v.type;if("status" in v)calendarStatusFilter=v.status;if("draft" in v)eventDraft=v.draft},getState(){return {calendarBusy,publicEvents,personalEvents,selectedDate,calendarMonth,calendarError,publicError,personalError}}};\n';
 const api=new Function("window","document","localStorage","toastNotice","console","TextEncoder","URL","setTimeout","Blob","return "+hook.trim()+"\n})();")(window,document,localStorage,x=>notices.push(x),consoleStub,Encoder,TestURL,fn=>{scheduled.push(fn)},TestBlob);
 return await exercise(api);
 async function exercise(api){
  const checks=[];
  function check(name,value){if(!value)throw Error("FAIL "+name);checks.push(name)}
  const backdrop=document.querySelector("#fchAuthBackdrop"),password=document.querySelector("#fchPassword");
  backdrop.classList.add("fch-hidden");
  api.showAuth("login");
  check("sign-in dialog opens from hidden state with current-password autocomplete",!backdrop.classList.contains("fch-hidden")&&password.autocomplete==="current-password"&&password.required);
  api.renderAuthMode("signup");
  check("signup switches password autocomplete and shows name input",password.autocomplete==="new-password"&&!document.querySelector("#fchNameField").classList.contains("fch-hidden"));
  api.hideAuth();
  check("closing account panel hides backdrop",backdrop.classList.contains("fch-hidden"));
  api.showAuth("login");
  check("reopening restores login password mode",password.autocomplete==="current-password"&&document.querySelector("#fchNameField").classList.contains("fch-hidden")&&!backdrop.classList.contains("fch-hidden"));
  api.hideAuth();
  const email=document.querySelector("#fchEmail"),message=document.querySelector("#fchAuthMessage");
  const requests=[];
  sb.auth={
   async signInWithPassword(input){requests.push(input);return {error:{code:"invalid_credentials"}}},
   async signUp(){return {data:{user:{identities:[]},session:null}}},
   async resetPasswordForEmail(address,options){requests.push({address,...options});return {}},
   async signInWithOtp(input){requests.push(input);return {}},
   async getUser(){return {data:{user:{id:"other-owner"}}}},
   async updateUser(){requests.push("updated");return {}}
  };
  api.showAuth("login");email.value=" someone@example.invalid ";password.value=" test ";
  await api.performAuth("login");
  check("login trims email and preserves password whitespace",requests[0].email==="someone@example.invalid"&&requests[0].password===" test ");
  check("invalid credentials offer a password reset",backdrop.open&&message.textContent.includes("reset your password"));
  api.showAuth("forgot");await api.performAuth("forgot");
  check("recovery keeps email, clears password and redirects to this app",requests[1].address==="someone@example.invalid"&&requests[1].redirectTo===window.location.origin+"/?auth=reset"&&!password.value);
  await api.performAuth("forgot");
  check("repeated reset submissions are paused",requests.length===2);
  const callback="#type=recovery&access_token=fixture&refresh_token=other";
  const recovered={access_token:"fixture",user:{id:"owner"}};
  check("legacy and dedicated reset callbacks match the returned session",["","?auth=reset"].every(q=>api.matchesRecovery(api.readAuthReturn(q,callback),recovered)));
  check("a reset route cannot authorize an existing session",!api.matchesRecovery(api.readAuthReturn("?auth=reset",""),recovered));
  check("a different session cannot satisfy a reset link",!api.matchesRecovery(api.readAuthReturn("",callback),{...recovered,access_token:"unrelated"}));
  check("query and fragment errors prevent password updates",!api.matchesRecovery(api.readAuthReturn("?error=expired",callback),recovered)&&api.readAuthReturn("","#error_code=otp_expired").error);
  api.showAuth("login");await api.performAuth("link");
  check("email sign-in never registers a new account",requests[2].options.shouldCreateUser===false);
  api.showAuth("signup");password.value="fixture-only";await api.performAuth("signup");
  check("signup without a session avoids claiming an account was created",message.textContent.includes("confirmation link")&&!/account created/i.test(message.textContent)&&!password.value);
  api.setState({user:{id:"owner"}});api.showAuth("update");
  password.value="fixture-only";const confirm=document.querySelector("#fchConfirm");confirm.value="mismatch";
  await api.performAuth("update");
  check("new passwords must match",message.textContent.includes("don’t match")&&requests.length===3);
  confirm.value=password.value;await api.performAuth("update");
  check("a changed account blocks password updates",requests.length===3&&message.textContent.includes("expired"));
  sb.auth.getUser=async()=>({data:{user:{id:"owner"}}});await api.performAuth("update");
  check("verified owner can save, then both password fields clear",requests[3]==="updated"&&!password.value&&!confirm.value);
  api.hideAuth();api.setState({user:null});
  const current=new Date(2026,11,1),unverified={event_id:"review",event_date:"2026-12-12",title:"Potential deadline",event_kind:"deadline",verification_status:"source_found",publication_status:"source_found"};
  const verified={event_id:"holiday",event_date:"2026-12-12",title:"Verified holiday",event_kind:"holiday",verification_status:"verified",publication_status:"published",description:"Comma, semicolon; new\nline",source_url:"https://example.invalid/holiday"};
  const personal={id:"private-1",title:"Private note",start_date:"2026-12-11",end_date:"2026-12-12",all_day:true,description:"Notes"};
  check("date span includes Monday 30 Nov and Sunday 10 Jan",JSON.stringify(api.calendarSpan(current))===JSON.stringify({first:"2026-12-01",last:"2026-12-31",gridStart:"2026-11-30",gridEnd:"2027-01-10"}));
  check("invalid dates rejected",!api.validDate("2026-02-31")&&!api.validDate("2026-00-01")&&api.validDate("2028-02-29"));
  api.setState({month:current,selected:"2026-12-12",country:"IN",user:{id:"user-test"},public:[unverified,verified],personal:[personal],status:"all",type:"all"});
  check("multi-day personal event appears on both dates",api.eventsForDate("2026-12-11").length===1&&api.eventsForDate("2026-12-12").length===3);
  check("explicit verification requires published status",!api.isVerified({...verified,publication_status:"source_found"})&&api.isVerified(verified));
  check("source-found deadline labeled for review",api.calendarMarkup().includes("SOURCE FOUND · REVIEW"));
  check("source link escaped and calendar statuses accessible",api.calendarMarkup().includes('aria-label="Filter public verification status"')&&api.calendarMarkup().includes("href=\"https://example.invalid/holiday\""));
  api.setState({status:"verified"});check("verified filter hides unverified while preserving private items",api.eventsForDate("2026-12-12").map(e=>e.event_id).join(",")==="holiday,private-1");
  api.setState({status:"all",type:"deadline"});check("deadline filter isolates deadlines",api.eventsForDate("2026-12-12").map(e=>e.event_id).join(",")==="review");
  api.setState({type:"all"});check("month export omits under-review deadlines",api.exportableMonthEvents().map(e=>e.event_id).join(",")==="holiday,private-1");
  const ics=api.buildCalendarFile(api.exportableMonthEvents());
  check("ICS uses all-day exclusive end for multi-day personal event",ics.includes("DTSTART;VALUE=DATE:20261211\r\nDTEND;VALUE=DATE:20261213"));
  check("ICS escapes descriptions",ics.includes("Comma\\, semicolon\\; new\\nline"));
  check("ICS has CRLF and proper envelope",ics.startsWith("BEGIN:VCALENDAR\r\n")&&ics.endsWith("END:VCALENDAR\r\n"));
  const long=api.buildCalendarFile([{...verified,title:"😀".repeat(80)}]);check("ICS folds UTF-8 lines to 75 octets",long.split("\r\n").every(l=>new Encoder().encode(l).length<=75));
  api.setState({user:null});check("signed-out view never displays previous personal rows",api.eventsForDate("2026-12-12").length===2&&!api.calendarMarkup().includes("Private note"));
  let resolveOld;const pending=new Promise(res=>{resolveOld=res});
  respond=async q=>q.eq.some(v=>v[1]==="IN")?pending:{data:[{...verified,event_id:"us-holiday"}],error:null};
  const first=api.loadCalendarData();api.setState({country:"US"});await api.loadCalendarData();resolveOld({data:[unverified],error:null});await first;
  check("latest country navigation wins stale request race",api.getState().publicEvents[0].event_id==="us-holiday"&&!api.getState().calendarBusy);
  check("fetch includes visible spillover dates",queryLog.some(q=>q.gte.some(x=>x[1]==="2026-11-30")&&q.lte.some(x=>x[1]==="2027-01-10")));
  api.setState({user:{id:"user-test"}});
  respond=async q=>q.table==="calendar_public_events"?{data:null,error:new Error("feed unavailable")}:{data:[personal],error:null};
  await api.loadCalendarData();
  check("partial failure preserves working private events",!!api.getState().publicError&&api.getState().personalEvents.length===1&&api.statusText().includes("Public feed unavailable"));
  check("personal query explicitly filters the current owner",queryLog.some(q=>q.table==="user_calendar_events"&&q.eq.some(v=>v[0]==="user_id"&&v[1]==="user-test")));
  respond=async q=>q.table==="calendar_public_events"&&q.range[0]===0?{data:Array.from({length:500},(_,i)=>({...verified,event_id:"test-"+i})),error:null}:{data:q.table==="calendar_public_events"?[verified]:[],error:null};
  await api.openCalendar();
  check("paginated public feed handles more than 500 events through openCalendar",api.getState().publicEvents.length===501&&queryLog.some(q=>q.range?.[0]===500));
  api.setState({user:{id:"user-test"},draft:{title:"Private test",start:"2027-01-12",end:"2027-01-13",details:"test only"}});
  document.querySelector("#fchEventTitle").value="Private test";document.querySelector("#fchEventDate").value="2027-01-12";document.querySelector("#fchEventEnd").value="2027-01-13";document.querySelector("#fchEventDetails").value="test only";
  respond=async q=>q.insert?{data:{id:"test-id"},error:null}:{data:[],error:null};
  await api.addPersonalEvent({preventDefault(){}});
  check("mock insert includes owner/date range and moves view to saved event month",queryLog.some(q=>q.insert?.user_id==="user-test"&&q.insert.end_date==="2027-01-13")&&api.getState().selectedDate==="2027-01-12"&&api.getState().calendarMonth.getMonth()===0);
  check("successful mocked insertion reports confirmation",notices.includes("Personal event added."));
  api.setState({user:{id:"user-test"},personal:[personal]});
  respond=async q=>q.delete?{data:[{id:"private-1"}],error:null}:{data:[],error:null};
  await api.deletePersonalEvent("private-1");
  check("mock delete filters owner and event ID and verifies returned ID",queryLog.some(q=>q.delete&&q.eq.some(v=>v[1]==="user-test")&&q.eq.some(v=>v[1]==="private-1"))&&notices.includes("Personal event deleted."));

  // Account-local saved results: legacy untagged cache is preserved and never imported;
  // guest data is not auto-synced, and delayed writes stay in the original owner scope.
  const row=id=>({id,toolId:"test",title:"Private "+id,category:"Accounting",inputData:{amount:"123.45"},outputData:{text:"Output 123.45"}});
  const legacy=JSON.stringify([row("legacy")]);
  localStorage.setItem("fch-saved-v1",legacy);
  api.setState({user:null});api.setLocalRows([row("guest")]);
  check("legacy archive remains separate and is discoverable for explicit local recovery",api.legacyArchiveAvailable()&&api.legacyRaw()===legacy&&api.localRows().map(x=>x.id).join(",")==="guest");
  api.setState({user:{id:"owner-A"}});api.setLocalRows([row("owner-a")]);
  api.setState({user:{id:"owner-B"}});api.setLocalRows([row("owner-b")]);
  api.setState({user:{id:"owner-A"}});
  check("switching account only reveals the active owner's local saved rows",api.localRows().map(x=>x.id).join(",")==="owner-a");
  api.setState({user:{id:"owner-B"}});
  respond=async q=>q.insert?{data:{id:"cloud-b"},error:null}:q.table==="fch_saved_calculations"?{data:[{id:"cloud-b",tool_id:"test",title:"Private owner-b",category:"Accounting",summary:"",input_data:{},output_data:{},created_at:"2026-12-25T00:00:00Z"}],error:null}:{data:[],error:null};
  const logStart=queryLog.length;await api.syncSaved("owner-B");
  const writes=queryLog.slice(logStart).filter(x=>x.insert);
  check("sync only uploads active owner and never guest or legacy archive",writes.length===1&&writes[0].insert.user_id==="owner-B"&&writes[0].insert.title==="Private owner-b");
  check("sync preserves the exact saved input and output snapshot payload",writes[0].insert.input_data.amount==="123.45"&&writes[0].insert.output_data.text==="Output 123.45");
  check("generic saved-work sync excludes custom formulas from local caching",queryLog.slice(logStart).some(q=>q.neq.some(v=>v[0]==="tool_id"&&v[1]==="custom-formula")));
  check("guest and legacy archives unchanged after authenticated sync",api.localRows(null).map(x=>x.id).join(",")==="guest"&&api.legacyRaw()===legacy);
  check("owner A was untouched by owner B sync",api.localRows("owner-A").map(x=>x.id).join(",")==="owner-a");
  const downloadsBefore=downloads.length;api.exportLegacyArchive();check("legacy export is blocked while signed in",downloads.length===downloadsBefore);
  api.setState({user:{id:"owner-A"}});
  let finishInsert;const held=new Promise(resolve=>{finishInsert=resolve});
  respond=q=>q.insert?held:{data:[],error:null};
  const pendingStart=queryLog.length,promiseA=api.insertCalculation(row("owner-a"),"owner-A"),promiseB=api.insertCalculation(row("owner-a"),"owner-A");
  api.setState({user:{id:"owner-B"}});finishInsert({data:{id:"cloud-a"},error:null});await Promise.all([promiseA,promiseB]);
  check("concurrent same-row insert requests deduplicated",queryLog.slice(pendingStart).filter(x=>x.insert).length===1);
  check("late insert completion patches only original owner's cache",api.localRows("owner-A")[0].cloudId==="cloud-a"&&api.localRows("owner-B")[0]?.cloudId!=="cloud-a");
  const startBad=queryLog.length,bad=await api.insertCalculation(row("guest"),"owner-B");
  check("insert refuses guest row outside active account scope",!!bad.error&&queryLog.length===startBad);
  document.querySelector("#mainContent").innerHTML="";
  api.acceptSession(null);
  check("actual sign-out switches to guest scope without deleting owner caches",api.localRows().map(x=>x.id).join(",")==="guest"&&api.localRows("owner-A").length===1&&viewChanges.includes("overview"));
  api.showAuth("login");check("legacy export button is visible while signed out with an archive",!document.querySelector("#fchLegacyExport").classList.contains("fch-hidden"));api.hideAuth();
  const beforeExportLog=queryLog.length;api.exportLegacyArchive();check("legacy recovery creates local-only JSON archive and no network requests",downloads.length===downloadsBefore+1&&downloads.at(-1).name.endsWith(".json")&&exportedBlobs.at(-1).parts[0]===legacy&&queryLog.length===beforeExportLog&&api.legacyRaw()===legacy);
  api.acceptSession({user:{id:"owner-A"}});
  check("public formula context survives sign-in but clears on signed-in identity departure",viewChanges.includes("source-cleared")&&viewChanges.includes("source-preserved"));
  check("formula workspace cleared on identity transition",viewChanges.filter(x=>x==="formula-cleared").length>=2);
  check("actual re-sign-in restores own scoped saved rows",api.localRows().map(x=>x.id).join(",")==="owner-a"&&api.legacyRaw()===legacy);
  check("auth defers client calls outside callback lock",scheduled.length>=2);
  return checks;
 }
}

runTests(fs.readFileSync(path.join(__dirname,"..","fincraft-platform.js"),"utf8")).then(checks=>{for(const name of checks)console.log("PASS",name);console.log(checks.length+" calendar/account checks passed")}).catch(error=>{console.error(error);process.exitCode=1});
