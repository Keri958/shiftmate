import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const SUPABASE_URL="https://ymlmhdfnqeaplduujwih.supabase.co";
const SUPABASE_KEY="sb_publishable__xdrpKKN5l2OvvupObwPdw_s2W5nsih";
const supabase=createClient(SUPABASE_URL,SUPABASE_KEY);
const $=id=>document.getElementById(id);
const status=(message,type="")=>{const el=$("accountStatus");el.textContent=message;el.className="account-status "+type;};
const show=id=>{["authFields","companyFields","accountReady"].forEach(x=>$(x).classList.toggle("account-hidden",x!==id));$("stepTwo").classList.toggle("active",id!=="authFields");};
const credentials=()=>({email:$("authEmail").value.trim(),password:$("authPassword").value});
async function routeUser(user){
 const {data,error}=await supabase.from("company_members").select("company_id,display_name,role,status").eq("user_id",user.id).eq("status","active").eq("role","manager").limit(1);
 if(error){status("Signed in, but workspace lookup failed: "+error.message,"error");return;}
 if(data?.length){show("accountReady");$("welcomeTitle").textContent="Welcome, "+(data[0].display_name||user.email);$("welcomeText").textContent="Your manager workspace is ready. Open it to manage your team.";status("Account and company workspace connected.","success");}
 else{show("companyFields");status("Account ready. Add your company name to continue.","success");}
}
$("signUpBtn").addEventListener("click",async()=>{
 const {email,password}=credentials();if(!email||password.length<8){status("Enter a valid email and a password of at least 8 characters.","error");return;}
 status("Creating your account…");const {data,error}=await supabase.auth.signUp({email,password,options:{emailRedirectTo:window.location.origin+"/start.html"}});
 if(error){status(error.message,"error");return;}
 if(data.session){await routeUser(data.user);}else{status("Account created. Check your email and tap the newest confirmation link. Then return here and log in.","success");}
});
$("signInBtn").addEventListener("click",async()=>{
 const {email,password}=credentials();if(!email||!password){status("Enter your email and password.","error");return;}
 status("Logging in…");const {data,error}=await supabase.auth.signInWithPassword({email,password});
 if(error){status(error.message,"error");return;}await routeUser(data.user);
});
$("createCompanyBtn").addEventListener("click",async()=>{
 const name=$("companyName").value.trim();if(!name){status("Enter your company name.","error");return;}
 status("Creating your company workspace…");const {data:{user},error:userError}=await supabase.auth.getUser();
 if(userError||!user){status("Please log in again.","error");show("authFields");return;}
 const {data:company,error}=await supabase.from("companies").insert({name,created_by:user.id}).select("id").single();
 if(error){status("Could not create company: "+error.message,"error");return;}
 const {error:memberError}=await supabase.from("company_members").insert({company_id:company.id,user_id:user.id,email:user.email,display_name:name+" Manager",role:"manager",status:"active"});
 if(memberError){status("Company was created, but manager setup needs attention: "+memberError.message,"error");return;}
 await routeUser(user);
});
async function logout(){await supabase.auth.signOut();show("authFields");status("Logged out.");}
$("signOutBtn").addEventListener("click",logout);$("signOutReadyBtn").addEventListener("click",logout);
const {data:{session}}=await supabase.auth.getSession();
if(session?.user){await routeUser(session.user);}else{show("authFields");status("Create an account or log in to set up your workspace.");}
supabase.auth.onAuthStateChange((_event,session)=>{if(!session){show("authFields");status("You are logged out.");}});
