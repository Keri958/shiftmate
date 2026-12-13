import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const db=createClient("https://ymlmhdfnqeaplduujwih.supabase.co","sb_publishable__xdrpKKN5l2OvvupObwPdw_s2W5nsih");
const $=id=>document.getElementById(id);
$("workspaceLogout").addEventListener("click",async()=>{await db.auth.signOut();location.href="start.html";});
const {data:{session}}=await db.auth.getSession();
if(!session?.user){$("workspaceGate").innerHTML='Please <a href="start.html">log in</a> to open your private workspace.';}
else{
 const {data:members,error}=await db.from("company_members").select("company_id,display_name,role,status").eq("user_id",session.user.id).eq("status","active").eq("role","manager").limit(1);
 if(error){$("workspaceGate").textContent="Could not verify manager access: "+error.message;}
 else if(!members?.length){$("workspaceGate").innerHTML='No manager workspace found. <a href="start.html">Finish account setup</a>.';}
 else{
  $("workspaceGate").classList.add("account-hidden");$("workspaceContent").classList.remove("account-hidden");
  const $q=id=>document.getElementById(id),status=$q("formMessage"),companyId=members[0].company_id,user=session.user;
  const today=new Date();today.setHours(0,0,0,0);let offset=0,staff=[],shifts=[];
  const iso=d=>{const x=new Date(d.getTime()-d.getTimezoneOffset()*60000);return x.toISOString().slice(0,10);};
  const safe=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const startWeek=()=>{const d=new Date(today);d.setDate(d.getDate()-((d.getDay()+6)%7)+offset*7);return d;};
  const message=(s,bad=false)=>{status.textContent=s;status.style.color=bad?"#b33":"#159568";};
  function render(){
   const start=iso(startWeek()),end=new Date(startWeek());end.setDate(end.getDate()+7);const endIso=iso(end),weekly=shifts.filter(s=>s.date>=start&&s.date<endIso);
   $q("totalStaff").textContent=staff.length;$q("totalShifts").textContent=weekly.length;$q("totalHours").textContent=weekly.reduce((n,s)=>n+Math.max(0,(new Date("1970-01-01T"+s.end)-new Date("1970-01-01T"+s.start))/3600000),0).toFixed(1);
   $q("weekLabel").textContent=startWeek().toLocaleDateString(undefined,{day:"numeric",month:"short"})+" – "+new Date(end.getTime()-86400000).toLocaleDateString(undefined,{day:"numeric",month:"short",year:"numeric"});
   $q("staffList").innerHTML=staff.length?staff.map(p=>'<div class="staff-item"><span class="staff-initial">'+safe((p.name||"?")[0].toUpperCase())+'</span><b>'+safe(p.name)+'</b><small style="margin-left:auto;color:#8290a5">'+(p.status==="invited"?"Pending account":"Active")+"</small>"+(p.status==="invited"?'<button type="button" class="account-secondary invite-again" data-member-id="'+safe(p.id)+'">Get link</button>':"")+"</div>").join(""):'<div class="empty-state">No team members yet. Add your first employee.</div>';
   const select=$q("shiftEmployee"),old=select.value;select.innerHTML=staff.length?'<option value="">Choose employee</option>'+staff.map(p=>'<option value="'+safe(p.id)+'">'+safe(p.name)+"</option>").join(""):'<option value="">Add a team member first</option>';if(staff.some(p=>p.id===old))select.value=old;
   const names=["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
   $q("calendarGrid").innerHTML=names.map((name,i)=>{const d=new Date(startWeek());d.setDate(d.getDate()+i);const date=iso(d),items=shifts.filter(s=>s.date===date).sort((a,b)=>a.start.localeCompare(b.start));return '<div class="day-column '+(date===iso(today)?"is-today":"")+'"><div class="day-head"><b>'+name+'</b><span>'+d.getDate()+"</span></div>"+(items.length?items.map(s=>{const person=staff.find(p=>p.id===s.member_id),period=s.start<"12:00"?"morning":s.start<"17:00"?"afternoon":"evening";return '<div class="shift-chip '+period+'"><b>'+safe(person?.name||"Staff")+"</b><span>"+s.start+"–"+s.end+"</span><span>"+safe(s.role||"Team shift")+"</span></div>";}).join(""):'<div class="empty-day">No shifts</div>')+"</div>";}).join("");
  }
  async function loadRoster(){
   const start=startWeek(),end=new Date(start);end.setDate(end.getDate()+7);
   const [people,planned]=await Promise.all([db.from("company_members").select("id,display_name,email,status").eq("company_id",companyId).order("created_at"),db.from("shifts").select("id,member_id,starts_at,ends_at,role_label").eq("company_id",companyId).gte("starts_at",start.toISOString()).lt("starts_at",end.toISOString())]);
   if(people.error){message("Could not load team: "+people.error.message,true);return;}if(planned.error){message("Could not load shifts: "+planned.error.message,true);return;}
   staff=(people.data||[]).map(p=>({...p,name:p.display_name}));shifts=(planned.data||[]).map(s=>{const a=new Date(s.starts_at),b=new Date(s.ends_at);return {...s,date:iso(a),start:a.toLocaleTimeString([],{hour:"2-digit",minute:"2-digit",hour12:false}),end:b.toLocaleTimeString([],{hour:"2-digit",minute:"2-digit",hour12:false}),role:s.role_label};});render();message("Your shared company roster is connected. Changes are saved online.");
  }
  async function loadSwapRequests(){
   const box=$q("swapRequestList");
   const {data,error}=await db.from("shift_swap_requests").select("id,status,note,created_at,requester:company_members!shift_swap_requests_requester_member_id_fkey(display_name),target:company_members!shift_swap_requests_target_member_id_fkey(display_name),requester_shift:shifts!shift_swap_requests_requester_shift_id_fkey(starts_at,ends_at),target_shift:shifts!shift_swap_requests_target_shift_id_fkey(starts_at,ends_at)").eq("company_id",companyId).order("created_at",{ascending:false}).limit(30);
   if(error){box.textContent="Could not load swap requests: "+error.message;return;}
   if(!data?.length){box.innerHTML='<div class="empty-state">No shift-swap requests yet.</div>';return;}
   box.innerHTML=data.map(r=>{const fmt=v=>v?new Date(v).toLocaleString([],{weekday:"short",day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"}):"Shift";return '<article class="swap-request"><div class="swap-request-head"><b>'+safe(r.requester?.display_name||"Employee")+' ↔ '+safe(r.target?.display_name||"Employee")+'</b><span class="swap-status '+safe(r.status)+'">'+safe(r.status)+'</span></div><p>'+safe(fmt(r.requester_shift?.starts_at))+' ↔ '+safe(fmt(r.target_shift?.starts_at))+'</p>'+(r.note?'<small>'+safe(r.note)+'</small>':"")+(r.status==="pending"?'<div class="swap-actions"><button type="button" class="primary-btn swap-decision" data-id="'+safe(r.id)+'" data-decision="approved">Approve swap</button><button type="button" class="account-secondary swap-decision" data-id="'+safe(r.id)+'" data-decision="rejected">Reject</button></div>':"")+'</article>';}).join("");
  }
  $q("refreshSwapRequests").addEventListener("click",loadSwapRequests);$q("swapRequestList").addEventListener("click",async e=>{const btn=e.target.closest(".swap-decision");if(!btn)return;btn.disabled=true;message("Reviewing swap request…");const {error}=await db.rpc("decide_shift_swap",{p_request_id:btn.dataset.id,p_decision:btn.dataset.decision});if(error){message("Could not review request: "+error.message,true);btn.disabled=false;return;}message("Swap request "+btn.dataset.decision+".");await Promise.all([loadSwapRequests(),loadRoster()]);});
  async function createAndShowInvite(memberId,email){
   message("Creating invitation link…");
   const {data:token,error}=await db.rpc("create_employee_invite",{p_member_id:memberId});
   if(error){message("Could not create invitation: "+error.message,true);return;}
   const link=location.origin+"/join.html?token="+encodeURIComponent(token);
   status.replaceChildren(document.createTextNode("Private 7-day invitation link for "+email+": "));
   const anchor=document.createElement("a");anchor.href=link;anchor.textContent="Open invitation";anchor.target="_blank";anchor.rel="noopener";status.append(anchor);
   const copy=document.createElement("button");copy.type="button";copy.className="account-secondary";copy.textContent="Copy link";
   copy.addEventListener("click",async()=>{try{await navigator.clipboard.writeText(link);message("Invitation link copied. Send it to "+email+".");}catch{message("Copy unavailable. Open the invitation link and copy it from the address bar.");}});
   status.append(document.createTextNode(" "),copy);
  }
  $q("staffList").addEventListener("click",async e=>{const btn=e.target.closest(".invite-again");if(!btn)return;const person=staff.find(p=>p.id===btn.dataset.memberId);if(person)await createAndShowInvite(person.id,person.email);});
  $q("addStaffBtn").addEventListener("click",()=>{$q("staffForm").classList.toggle("hidden");$q("staffName").focus();});
  $q("staffForm").addEventListener("submit",async e=>{e.preventDefault();const name=$q("staffName").value.trim(),email=$q("staffEmail").value.trim().toLowerCase();if(!name||!email)return;if(staff.some(p=>p.email?.toLowerCase()===email)){message("This email is already on your team.",true);return;}message("Adding team member…");const {data:person,error}=await db.from("company_members").insert({company_id:companyId,email,display_name:name,role:"employee",status:"invited"}).select("id,display_name,email,status").single();if(error){message("Could not add employee: "+error.message,true);return;}$q("staffName").value="";$q("staffEmail").value="";$q("staffForm").classList.add("hidden");await loadRoster();await createAndShowInvite(person.id,email);});
  $q("shiftForm").addEventListener("submit",async e=>{e.preventDefault();const memberId=$q("shiftEmployee").value,date=$q("shiftDate").value,start=$q("shiftStart").value,end=$q("shiftEnd").value,role=$q("shiftRole").value.trim();if(!memberId){message("Add and select a team member first.",true);return;}if(!date||end<=start){message("Choose an end time later than the start time.",true);return;}const from=new Date(date+"T"+start),to=new Date(date+"T"+end);message("Saving shift…");const {error}=await db.from("shifts").insert({company_id:companyId,member_id:memberId,starts_at:from.toISOString(),ends_at:to.toISOString(),role_label:role||"Staff",created_by:user.id});if(error){message("Could not save shift: "+error.message,true);return;}await loadRoster();message("Shift saved to your online roster.");});
  const change=async d=>{offset+=d;await loadRoster();};$q("prevWeek").addEventListener("click",()=>change(-1));$q("nextWeek").addEventListener("click",()=>change(1));$q("todayWeek").addEventListener("click",()=>{offset=0;loadRoster();});
  $q("shiftDate").value=iso(today);await loadRoster();await loadSwapRequests();
 }
}
