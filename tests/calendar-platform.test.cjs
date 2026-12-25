"use strict";
// Run: node tests/calendar-platform.test.cjs
// Uses deterministic test-only fixtures and a mocked Supabase client. No live mutations.
const fs=require("node:fs");
const path=require("node:path");

async function runTests(source,primitives={}){
 const {TextEncoder:Encoder=TextEncoder,URL:URLImpl=URL}=primitives;
 const makeNode=()=>({innerHTML:"",listeners:{},addEventListener(n,fn){this.listeners[n]=fn},querySelector(s){return s===".fch-calendar-page"&&this.innerHTML.includes('class="fch-calendar-page"')?this:null},querySelectorAll(){return []},setAttribute(){},focus(){},classList:{toggle(){},add(){},remove(){}}});
 const nodes=new Map();
 const document={querySelector(s){if(!nodes.has(s))nodes.set(s,makeNode());return nodes.get(s)},querySelectorAll(){return []},documentElement:{dataset:{theme:"light"}},activeElement:null};
 const queryLog=[];
 let respond=async()=>({data:[],error:null});
 class Query{
  constructor(table){this.info={table,eq:[],gte:[],lte:[],order:[],range:null};queryLog.push(this.info)}
  select(){return this} eq(...a){this.info.eq.push(a);return this}
  gte(...a){this.info.gte.push(a);return this} lte(...a){this.info.lte.push(a);return this}
  order(...a){this.info.order.push(a);return this} range(...a){this.info.range=a;return this}
  insert(x){this.info.insert=x;return this}delete(){this.info.delete=true;return this}
  single(){return this}then(resolve,reject){return Promise.resolve(respond(this.info)).then(resolve,reject)}
 }
 const sb={from(table){return new Query(table)}},window={FCH_CONFIG:{supabaseUrl:"https://example.invalid",supabasePublishableKey:"test"},supabase:{createClient(){return sb}},confirm(){return true}};
 const storage=new Map(),localStorage={getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)};
 const consoleStub={warn(){},error(){}},notices=[];
 // Expose the actual private functions in a test-only copy before the browser bootstrap.
 const marker="\nbindAuth();\n";const idx=source.lastIndexOf(marker);if(idx<0)throw Error("Calendar bootstrap marker not found");
 const hook=source.slice(0,idx)+'\nreturn {calendarSpan,validDate,shiftDate,isVerified,isUnderReview,allDayEvents,eventsForDate,monthEvents,buildCalendarFile,exportableMonthEvents,loadCalendarData,openCalendar,navigateToDate,renderCalendar,addPersonalEvent,deletePersonalEvent,statusText,calendarMarkup,setState(v){if("month" in v)calendarMonth=v.month;if("selected" in v)selectedDate=v.selected;if("country" in v)countryCode=v.country;if("user" in v)currentUser=v.user;if("public" in v)publicEvents=v.public;if("personal" in v)personalEvents=v.personal;if("type" in v)calendarTypeFilter=v.type;if("status" in v)calendarStatusFilter=v.status;if("draft" in v)eventDraft=v.draft},getState(){return {calendarBusy,publicEvents,personalEvents,selectedDate,calendarMonth,calendarError,publicError,personalError}}};\n';
 const api=new Function("window","document","localStorage","toastNotice","console","TextEncoder","URL","return "+hook.trim()+"\n})();")(window,document,localStorage,x=>notices.push(x),consoleStub,Encoder,URLImpl);
 return await exercise(api);
 async function exercise(api){
  const checks=[];
  function check(name,value){if(!value)throw Error("FAIL "+name);checks.push(name)}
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
  return checks;
 }
}

runTests(fs.readFileSync(path.join(__dirname,"..","fincraft-platform.js"),"utf8")).then(checks=>{for(const name of checks)console.log("PASS",name);console.log(checks.length+" calendar checks passed")}).catch(error=>{console.error(error);process.exitCode=1});
