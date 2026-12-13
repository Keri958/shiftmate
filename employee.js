import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const db=createClient("https://ymlmhdfnqeaplduujwih.supabase.co","sb_publishable__xdrpKKN5l2OvvupObwPdw_s2W5nsih"),$=id=>document.getElementById(id);
const safe=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
$("employeeLogout").addEventListener("click",async()=>{await db.auth.signOut();location.href="join.html";});
const {data:{session}}=await db.auth.getSession();
if(!session?.user){$("employeeGate").innerHTML='Please <a href="join.html">log in through your invitation</a>.';}
else{
 const {data:members,error}=await db.from("company_members").select("id,company_id,display_name,role,status,companies(name)").eq("user_id",session.user.id).eq("role","employee").eq("status","active");
 if(error){$("employeeGate").textContent="Could not load your employee profile: "+error.message;}
 else if(!members?.length){$("employeeGate").innerHTML='No active employee profile found. <a href="join.html">Return to your invitation</a>.';}
 else{
  const m=members[0];$("employeeGate").classList.add("account-hidden");$("employeeContent").classList.remove("account-hidden");$("employeeName").textContent="Hello, "+m.display_name;$("employeeCompany").textContent=(m.companies?.name||"Your company")+" · Employee schedule";
  const {data:shifts,error:shiftError}=await db.from("shifts").select("id,starts_at,ends_at,role_label").eq("company_id",m.company_id).eq("member_id",m.id).gte("starts_at",new Date().toISOString()).order("starts_at");
  if(shiftError){$("employeeStatus").textContent="Could not load shifts: "+shiftError.message;}
  else if(!shifts?.length){$("employeeShifts").textContent="No upcoming shifts have been scheduled yet.";}
  else{$("employeeShifts").innerHTML=shifts.map(s=>{const a=new Date(s.starts_at),b=new Date(s.ends_at);return '<div class="staff-item"><b>'+safe(a.toLocaleDateString(undefined,{weekday:"short",day:"numeric",month:"short",year:"numeric"}))+'</b><span style="margin-left:auto">'+safe(a.toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}))+'–'+safe(b.toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}))+'</span><small>'+safe(s.role_label)+'</small></div>';}).join("");}
  const ownSelect=$("swapMyShift"),otherSelect=$("swapOtherShift");
  ownSelect.innerHTML=shifts.length?'<option value="">Choose your shift</option>'+shifts.map(s=>{const d=new Date(s.starts_at);return '<option value="'+safe(s.id)+'">'+safe(d.toLocaleDateString(undefined,{weekday:"short",day:"numeric",month:"short"}))+' · '+safe(d.toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}))+'</option>';}).join(""):'<option value="">No upcoming shifts available</option>';
  const {data:options,error:optionsError}=await db.rpc("get_shift_swap_options");
  if(optionsError){otherSelect.innerHTML='<option value="">Could not load coworker shifts</option>';$("swapMessage").textContent=optionsError.message;}
  else{otherSelect.innerHTML=options?.length?'<option value="">Choose coworker’s shift</option>'+options.map(s=>{const d=new Date(s.starts_at);return '<option value="'+safe(s.shift_id)+'" data-member="'+safe(s.member_id)+'">'+safe(s.employee_name)+' · '+safe(d.toLocaleDateString(undefined,{weekday:"short",day:"numeric",month:"short"}))+' '+safe(d.toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}))+'</option>';}).join(""):'<option value="">No coworker shifts available</option>';}
  $("swapRequestForm").addEventListener("submit",async ev=>{ev.preventDefault();const own=ownSelect.value,target=otherSelect.selectedOptions[0];if(!own||!target?.value){$("swapMessage").textContent="Choose both shifts first.";return;}if(!confirm("Send this shift-swap request to your manager?"))return;$("swapMessage").textContent="Sending request…";const {error}=await db.from("shift_swap_requests").insert({company_id:m.company_id,requester_member_id:m.id,requester_shift_id:own,target_member_id:target.dataset.member,target_shift_id:target.value,note:$("swapNote").value.trim()||null});if(error){$("swapMessage").textContent="Could not send request: "+error.message;}else{$("swapMessage").textContent="Request sent. Your manager must approve it before the roster changes.";$("swapRequestForm").reset();}});

 }
}