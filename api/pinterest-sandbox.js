// Read-only Pinterest sandbox probe. No publishing or token exposure.
module.exports=async(req,res)=>{
res.setHeader('Cache-Control','no-store');
if(req.method!=='POST')return res.status(405).json({error:'Use POST'});
const auth=req.headers.authorization||'',url=process.env.SUPABASE_URL,key=process.env.SUPABASE_PUBLISHABLE_KEY;
if(!auth.startsWith('Bearer ')||!url||!key)return res.status(401).json({error:'Sign in first'});
try{
const u=await fetch(url+'/auth/v1/user',{headers:{apikey:key,Authorization:auth},signal:AbortSignal.timeout(8000)});
if(!u.ok)return res.status(401).json({error:'Sign in again'});
const user=await u.json();
if(!process.env.PINTEREST_OWNER_USER_ID||user.id!==process.env.PINTEREST_OWNER_USER_ID)return res.status(403).json({error:'Pinterest sandbox is not enabled for this workspace'});
const token=process.env.PINTEREST_SANDBOX_TOKEN;
if(!token)return res.status(503).json({error:'Pinterest sandbox token is not configured'});
const r=await fetch('https://api-sandbox.pinterest.com/v5/boards?page_size=25',{headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(10000)});
if(!r.ok)return res.status(r.status===429?429:502).json({error:'Pinterest sandbox request failed ('+r.status+'). Verify access and token validity.'});
const b=await r.json();
return res.json({mode:'sandbox',boards:(b.items||[]).map(x=>({id:String(x.id),name:String(x.name||'Untitled board')})),more:Boolean(b.bookmark)});
}catch{return res.status(502).json({error:'Could not reach the service. Try again later.'})}
};