module.exports=async(req,res)=>{
res.setHeader('Cache-Control','private, no-store');
res.setHeader('Vary','Authorization');
if(req.method!=='POST')return res.status(405).json({error:'Use POST'});
const auth=req.headers.authorization||'',url=process.env.SUPABASE_URL,key=process.env.SUPABASE_PUBLISHABLE_KEY,owner=process.env.PINTEREST_OWNER_USER_ID;
if(!auth.startsWith('Bearer ')||!url||!key)return res.status(401).json({error:'Sign in first'});
try{
const u=await fetch(url+'/auth/v1/user',{headers:{apikey:key,Authorization:auth},signal:AbortSignal.timeout(7000)});
if(!u.ok)return res.status(401).json({error:'Sign in again'});
const user=await u.json();
if(!owner||user.id!==owner||!user.email_confirmed_at)return res.status(403).json({error:'Owner access required'});
const token=process.env.PINTEREST_ACCESS_TOKEN_2||process.env.PINTEREST_ACCESS_TOKEN;
if(!token)return res.status(503).json({error:'Production token not configured'});
const board=typeof req.body?.board==='string'?req.body.board:'';
if(board&&!/^[0-9]{1,30}$/.test(board))return res.status(400).json({error:'Invalid board'});
const path=board?'/boards/'+board+'/pins?page_size=25':'/boards?page_size=25';
const r=await fetch('https://api.pinterest.com/v5'+path,{headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(8000),redirect:'error'});
if(!r.ok)return res.status(r.status===429?429:502).json({error:'Pinterest returned '+r.status+'. Check token and access permissions.'});
const data=await r.json();
const items=(data.items||[]).map(x=>board?{id:String(x.id),title:String(x.title||'Untitled pin'),description:String(x.description||''),image:Object.values(x.media?.images||{}).filter(v=>typeof v?.url==='string'&&/^https:\/\/[^/]*\.pinimg\.com\//i.test(v.url)).sort((a,b)=>(b.width||0)-(a.width||0))[0]?.url||null}:{id:String(x.id),name:String(x.name||'Untitled board')});
return res.json({items,more:Boolean(data.bookmark)});
}catch{return res.status(502).json({error:'Unable to reach Pinterest or authentication service'})}
};