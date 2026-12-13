import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
if('serviceWorker' in navigator && location.protocol!=='file:'){window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));}
const menu=document.querySelector('.menu-btn'),nav=document.querySelector('nav');
menu?.addEventListener('click',()=>{const open=nav.classList.toggle('open');menu.setAttribute('aria-expanded',String(open));});
nav?.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>nav.classList.remove('open')));
const revealItems=document.querySelectorAll('.reveal');
if('IntersectionObserver'in window){const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('visible');observer.unobserve(entry.target);}}),{threshold:.12});revealItems.forEach(item=>observer.observe(item));}else revealItems.forEach(item=>item.classList.add('visible'));

const SUPABASE_URL="https://ymlmhdfnqeaplduujwih.supabase.co";
const SUPABASE_KEY="sb_publishable__xdrpKKN5l2OvvupObwPdw_s2W5nsih";
const db=createClient(SUPABASE_URL,SUPABASE_KEY);
(()=> {
 const $=s=>document.querySelector(s);
 if(!$('#calendarGrid')) return;
 const status=$('#formMessage');
 const today=new Date();today.setHours(0,0,0,0);
 const iso=d=>{const x=new Date(d.getTime()-d.getTimezoneOffset()*60000);return x.toISOString().slice(0,10)};
 const safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 let offset=0,staff=[],shifts=[],companyId=null,user=null,ready=false;
 const startWeek=()=>{const d=new Date(today);d.setDate(d.getDate()-((d.getDay()+6)%7)+offset*7);return d;};
 const message=(s,isError=false)=>{status.textContent=s;status.style.color=isError?'#b33':'#159568';};
 function render(){
  const start=iso(startWeek()),end=new Date(startWeek());end.setDate(end.getDate()+7);const endIso=iso(end);
  const weekly=shifts.filter(s=>s.date>=start&&s.date<endIso);
  $('#totalStaff').textContent=staff.length;$('#totalShifts').textContent=weekly.length;
  $('#totalHours').textContent=weekly.reduce((n,s)=>n+Math.max(0,(new Date('1970-01-01T'+s.end)-new Date('1970-01-01T'+s.start))/3600000),0).toFixed(1);
  $('#weekLabel').textContent=startWeek().toLocaleDateString(undefined,{day:'numeric',month:'short'})+' – '+new Date(end.getTime()-86400000).toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'});
  $('#staffList').innerHTML=staff.length?staff.map(p=>'<div class="staff-item"><span class="staff-initial">'+safe((p.name||'?')[0].toUpperCase())+'</span><b>'+safe(p.name)+'</b><small style="margin-left:auto;color:#8290a5">'+(p.status==='invited'?'Pending account':'Active')+'</small></div>').join(''):'<div class="empty-state">No team members yet. Add your first employee.</div>';
  const select=$('#shiftEmployee'),old=select.value;
  select.innerHTML=staff.length?'<option value="">Choose employee</option>'+staff.map(p=>'<option value="'+safe(p.id)+'">'+safe(p.name)+'</option>').join(''):'<option value="">Add a team member first</option>';
  if(staff.some(p=>p.id===old))select.value=old;
  const names=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
  $('#calendarGrid').innerHTML=names.map((name,i)=>{const d=new Date(startWeek());d.setDate(d.getDate()+i);const date=iso(d),items=shifts.filter(s=>s.date===date).sort((a,b)=>a.start.localeCompare(b.start));return '<div class="day-column '+(date===iso(today)?'is-today':'')+'"><div class="day-head"><b>'+name+'</b><span>'+d.getDate()+'</span></div>'+(items.length?items.map(s=>{const person=staff.find(p=>p.id===s.member_id),period=s.start<'12:00'?'morning':s.start<'17:00'?'afternoon':'evening';return '<div class="shift-chip '+period+'"><b>'+safe(person?.name||'Staff')+'</b><span>'+s.start+'–'+s.end+'</span><span>'+safe(s.role||'Team shift')+'</span></div>'}).join(''):'<div class="empty-day">No shifts</div>')+'</div>'}).join('');
 }
 async function loadRoster(){
  if(!user){companyId=null;staff=[];shifts=[];render();message('Log in with a manager account to use shared scheduling.');return;}
  const {data:members,error}=await db.from('company_members').select('id,company_id,display_name,role,status,email').eq('user_id',user.id).eq('status','active').limit(1);
  if(error){message('Could not load your team: '+error.message,true);return;}
  const manager=members?.find(m=>m.role==='manager');
  if(!manager){companyId=null;staff=[];shifts=[];render();message('A manager workspace is needed before you can manage the shared roster.');return;}
  companyId=manager.company_id;
  const [peopleResult,shiftResult]=await Promise.all([
   db.from('company_members').select('id,display_name,email,status').eq('company_id',companyId).order('created_at'),
   db.from('shifts').select('id,member_id,starts_at,ends_at,role_label').eq('company_id',companyId).gte('starts_at',startWeek().toISOString()).lt('starts_at',new Date(startWeek().getTime()+7*86400000).toISOString())
  ]);
  if(peopleResult.error){message('Could not load team members: '+peopleResult.error.message,true);return;}
  if(shiftResult.error){message('Could not load shifts: '+shiftResult.error.message,true);return;}
  staff=(peopleResult.data||[]).map(p=>({...p,name:p.display_name}));
  shifts=(shiftResult.data||[]).map(s=>{const a=new Date(s.starts_at),b=new Date(s.ends_at);return {...s,date:iso(a),start:a.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit',hour12:false}),end:b.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit',hour12:false}),role:s.role_label};});
  ready=true;render();message('Shared company roster connected. Changes are saved online.');
 }
 $('#addStaffBtn').addEventListener('click',()=>{$('#staffForm').classList.toggle('hidden');$('#staffName').focus();});
 $('#staffForm').addEventListener('submit',async e=>{
  e.preventDefault();if(!companyId){message('Log in and create your company workspace first.',true);return;}
  const name=$('#staffName').value.trim(),email=$('#staffEmail').value.trim().toLowerCase();
  if(!name||!email){message('Enter the employee name and email address.',true);return;}
  if(staff.some(p=>p.email?.toLowerCase()===email)){message('This email is already on your team.',true);return;}
  message('Adding team member…');
  const {data,error}=await db.from('company_members').insert({company_id:companyId,email,display_name:name,role:'employee',status:'invited'}).select('id,display_name,email,status').single();
  if(error){message('Could not add employee: '+error.message,true);return;}
  staff.push({...data,name:data.display_name});$('#staffName').value='';$('#staffEmail').value='';$('#staffForm').classList.add('hidden');render();message('Team member added. They are listed as pending until an account invitation flow is completed.');
 });
 $('#shiftForm').addEventListener('submit',async e=>{
  e.preventDefault();if(!companyId||!user){message('Log in with your manager account first.',true);return;}
  const memberId=$('#shiftEmployee').value,date=$('#shiftDate').value,start=$('#shiftStart').value,end=$('#shiftEnd').value,role=$('#shiftRole').value.trim();
  if(!memberId){message('Add and select a team member first.',true);return;}if(!date||end<=start){message('Choose a date and an end time later than the start time.',true);return;}
  const startAt=new Date(date+'T'+start),endAt=new Date(date+'T'+end);
  message('Saving shift to your company roster…');
  const {error}=await db.from('shifts').insert({company_id:companyId,member_id:memberId,starts_at:startAt.toISOString(),ends_at:endAt.toISOString(),role_label:role||'Staff',created_by:user.id});
  if(error){message('Could not save shift: '+error.message,true);return;}
  $('#formMessage').textContent='Shift saved online.';await loadRoster();
 });
 async function changeWeek(delta){offset+=delta;await loadRoster();}
 $('#prevWeek').addEventListener('click',()=>changeWeek(-1));$('#nextWeek').addEventListener('click',()=>changeWeek(1));$('#todayWeek').addEventListener('click',()=>{offset=0;loadRoster();});
 $('#shiftDate').value=iso(today);
 db.auth.getSession().then(({data})=>{user=data.session?.user||null;loadRoster();});
 db.auth.onAuthStateChange((_event,session)=>{user=session?.user||null;loadRoster();});
})();
