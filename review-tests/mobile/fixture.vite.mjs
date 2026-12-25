import {defineConfig} from 'vite'
import react from '@vitejs/plugin-react'
import path from 'node:path'
const drill='In the next custom round, name the room shown on your HUD and check your callout against the map.'
let paid=false, events=[],reviews=0,writes=0
export default defineConfig({
 plugins:[react(),{name:'local-review-qa',enforce:'pre',resolveId(id){if(/(?:^|\/)cognito(?:\.js)?$/.test(id))return path.resolve('review-tests/mobile/cognito.fixture.js')},configureServer(server){server.middlewares.use(async(req,res,next)=>{
 const p=req.url.split('?')[0];if(!p.startsWith('/__recon_qa/'))return next()
 const json=v=>{res.setHeader('Content-Type','application/json');res.end(JSON.stringify(v))}
 if(p.endsWith('/begin')){paid=false;events=[];reviews=0;writes=0;res.setHeader('Set-Cookie','recon_qa_login=1; Path=/; SameSite=Strict');res.writeHead(302,{Location:'/pricing'});res.end();return}
 if(p.endsWith('/pay')){paid=true;res.writeHead(302,{Location:'/account?checkout=success&session_id=cs_test_localqa'});res.end();return}
 if(p.endsWith('/checkout')){res.setHeader('Content-Type','text/html');res.end('<meta name="viewport" content="width=device-width"><p>Local payment fixture, Basic $1.99 per month</p><form action="/__recon_qa/pay" method="post"><button>Confirm fixture payment</button></form>');return}
 if(p.endsWith('/counts'))return json({reviews,writes,saveCount:events.length})
 if(req.headers.authorization!=='Bearer offline-fixture'){res.statusCode=401;return json({error:'fixture login required'})}
 let body='';for await(const c of req)body+=c
 let v=body?JSON.parse(body):{}
 const profile={username:'qa',primary_game:'r6',game_profiles:{r6:{}}}
 if(p.endsWith('/membership-checkout'))return json(v.tier==='basic'?{url:'/__recon_qa/checkout'}:{error:'unexpected plan'})
 if(p.endsWith('/me'))return json({plan:paid?'basic':'free',profile_complete:true,profile,sub_status:paid?'active':'none',stripe_customer_id:paid?'cus_localqa':null,checkout_session_id:paid?'cs_test_localqa':null,checkout_payment_status:paid?'paid':null,vod_usage:{used:reviews,limit:1,remaining:1-reviews}})
 if(p.endsWith('/vod/analyze')){if(!paid||reviews!==0||v.images?.length!==1){res.statusCode=403;return json({error:'invalid fixture usage'})}reviews++;return json({session:{headline:'One screenshot reviewed',score:70,image_count:1,detected_map:'Bank'},per_image:[{image_index:0,detected:{map:'Bank'},what_happened:'The screenshot contains a room label.',what_went_right:[],what_went_wrong:[],specific_advice:[drill]}],patterns:{},practice_plan:{this_week:[drill]},usage:{used:1,remaining:0,limit:1}})}
 if(p.endsWith('/coaching-events')){writes++; if(writes===1)return json({written:0,received:1});events=v.events;return json({written:1,received:1})}
 if(p.endsWith('/coaching-history'))return json({sessions:events.map(e=>({sessionId:e.sessionId,reviewDrill:e.report.mechanics.drill,firstTs:e.ts,maps:['Bank']}))})
 return json({})
 })}}],
 server:{host:'127.0.0.1',port:4178,strictPort:true,headers:{'Content-Security-Policy':"connect-src 'self' ws://127.0.0.1:4178; frame-src 'self'; img-src 'self' data: blob:"}}
})

