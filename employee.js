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
  const {data:shifts,error:shiftError}=await db.from("shifts").select("starts_at,ends_at,role_label").eq("company_id",m.company_id).eq("member_id",m.id).gte("starts_at",new Date().toISOString()).order("starts_at");
  if(shiftError){$("employeeStatus").textContent="Could not load shifts: "+shiftError.message;}
  else if(!shifts?.length){$("employeeShifts").textContent="No upcoming shifts have been scheduled yet.";}
  else{$("employeeShifts").innerHTML=shifts.map(s=>{const a=new Date(s.starts_at),b=new Date(s.ends_at);return '<div class="staff-item"><b>'+safe(a.toLocaleDateString(undefined,{weekday:"short",day:"numeric",month:"short",year:"numeric"}))+'</b><span style="margin-left:auto">'+safe(a.toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}))+'–'+safe(b.toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}))+'</span><small>'+safe(s.role_label)+'</small></div>';}).join("");}
 }
}