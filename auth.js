import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const SUPABASE_URL="https://ymlmhdfnqeaplduujwih.supabase.co";
const SUPABASE_PUBLISHABLE_KEY="sb_publishable__xdrpKKN5l2OvvupObwPdw_s2W5nsih";
const supabase=createClient(SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY);
const $=id=>document.getElementById(id);
const status=(message,type="")=>{const el=$("accountStatus");el.textContent=message;el.className="account-status "+type;};
const show=(id)=>["authFields","companyFields","accountReady"].forEach(x=>$(x).classList.toggle("account-hidden",x!==id));
const credentials=()=>({email:$("authEmail").value.trim(),password:$("authPassword").value});
async function loadWorkspace(user){
  const {data:members,error}=await supabase.from("company_members").select("company_id,display_name,role,status").eq("user_id",user.id).eq("status","active").limit(1);
  if(error){status("Signed in, but workspace lookup failed: "+error.message,"error");return;}
  if(members?.length){show("accountReady");$("welcomeTitle").textContent="Welcome, "+(members[0].display_name||user.email);$("welcomeText").textContent="Your manager workspace is connected. Company ID: "+members[0].company_id;status("Account and workspace connected.","success");}
  else{show("companyFields");status("Account verified. Create your company workspace to continue.","success");}
}
$("signUpBtn").addEventListener("click",async()=>{
 const {email,password}=credentials();if(!email||password.length<8){status("Enter a valid email and a password of at least 8 characters.","error");return;}
 status("Creating your account…");
 const {data,error}=await supabase.auth.signUp({email,password,options:{emailRedirectTo:window.location.origin+"/"}});
 if(error){status(error.message,"error");return;}
 if(data.session){await loadWorkspace(data.user);}else{status("Account created. Check your email for the confirmation link, then return here and log in.","success");}
});
$("signInBtn").addEventListener("click",async()=>{
 const {email,password}=credentials();if(!email||!password){status("Enter your email and password.","error");return;}
 status("Logging in…");const {data,error}=await supabase.auth.signInWithPassword({email,password});
 if(error){status(error.message,"error");return;}await loadWorkspace(data.user);
});
$("createCompanyBtn").addEventListener("click",async()=>{
 const name=$("companyName").value.trim();if(!name){status("Enter your company name.","error");return;}
 status("Creating your company workspace…");
 const {data:userData,error:userError}=await supabase.auth.getUser();if(userError||!userData.user){status("Please log in again.","error");show("authFields");return;}
 const {data:company,error}=await supabase.from("companies").insert({name,created_by:userData.user.id}).select("id").single();
 if(error){status("Could not create company: "+error.message,"error");return;}
 const {error:memberError}=await supabase.from("company_members").insert({company_id:company.id,user_id:userData.user.id,email:userData.user.email,display_name:name+" Manager",role:"manager",status:"active"});
 if(memberError){status("Company was created, but manager setup needs attention: "+memberError.message,"error");return;}
 await loadWorkspace(userData.user);
});
async function logout(){await supabase.auth.signOut();show("authFields");status("Logged out.");}
$("signOutBtn").addEventListener("click",logout);$("signOutReadyBtn").addEventListener("click",logout);
const {data:{session}}=await supabase.auth.getSession();
if(session?.user){await loadWorkspace(session.user);}else{show("authFields");status("Create an account or log in to set up your workspace.");}
supabase.auth.onAuthStateChange((_event,session)=>{if(!session){show("authFields");status("You are logged out.");}});
