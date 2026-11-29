const { spawn } = require('child_process')
const fs = require('fs')
const os = require('os')
const path = require('path')
const base = 'http://localhost:3000'
const adminPassword = process.env.TEST_ADMIN_PASSWORD
if (!adminPassword) throw new Error('TEST_ADMIN_PASSWORD is required')
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'crp-vehicle-smoke-'))
const chrome = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', ['--headless=new','--disable-gpu','--remote-debugging-port=9340',`--user-data-dir=${profile}`,'about:blank'], {stdio:'ignore'})
const wait = ms => new Promise(resolve => setTimeout(resolve, ms))
const cookies = header => (header || '').split(/,(?=\s*[^;,=]+=[^;,]+)/).map(value => value.trim().split(';')[0])
async function auth() {
  let response = await fetch(`${base}/api/auth/csrf`)
  const csrf = await response.json(), initial = cookies(response.headers.get('set-cookie'))
  response = await fetch(`${base}/api/auth/callback/credentials`, {method:'POST',redirect:'manual',headers:{cookie:initial.join('; '),'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams({csrfToken:csrf.csrfToken,username:'admin',password:adminPassword,callbackUrl:base,json:'true'})})
  if (response.status >= 400) throw new Error(`Login ${response.status}`)
  return [...initial,...cookies(response.headers.get('set-cookie'))]
}
async function main() {
  await wait(1200)
  const tab=(await fetch('http://127.0.0.1:9340/json').then(r=>r.json())).find(item=>item.type==='page')
  const socket=new WebSocket(tab.webSocketDebuggerUrl);await new Promise(resolve=>socket.onopen=resolve)
  let id=0;const pending=new Map(),failures=[],errors=[]
  socket.onmessage=event=>{const message=JSON.parse(event.data);if(message.id&&pending.has(message.id)){pending.get(message.id)(message.result);pending.delete(message.id)}if(message.method==='Network.responseReceived'&&message.params.response.status>=400)failures.push({status:message.params.response.status,url:message.params.response.url});if(message.method==='Runtime.exceptionThrown')errors.push(message.params.exceptionDetails.exception?.description||message.params.exceptionDetails.text);if(message.method==='Log.entryAdded'&&message.params.entry.level==='error')errors.push(message.params.entry.text)}
  const send=(method,params={})=>new Promise(resolve=>{const requestId=++id;pending.set(requestId,resolve);socket.send(JSON.stringify({id:requestId,method,params}))})
  const evaluate=async expression=>(await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true})).result.value
  await send('Runtime.enable');await send('Network.enable');await send('Page.enable');await send('Log.enable')
  for(const pair of await auth()){const split=pair.indexOf('=');await send('Network.setCookie',{name:pair.slice(0,split),value:pair.slice(split+1),domain:'localhost',path:'/'})}
  await send('Page.navigate',{url:`${base}/vehicles`})
  for(let attempt=0;attempt<20&&!await evaluate(`document.images.length > 0 && [...document.images].every(image => image.complete)`);attempt++)await wait(500)
  await evaluate(`(async()=>{for(const image of document.images){image.scrollIntoView({block:'center'});await new Promise(resolve=>setTimeout(resolve,120))}window.scrollTo(0,0);await new Promise(resolve=>setTimeout(resolve,300))})()`)
  const result=await evaluate(`({path:location.pathname,heading:document.querySelector('h1,h2')?.textContent||'',images:[...document.images].map(image=>({src:image.getAttribute('src'),loaded:image.naturalWidth>0,width:image.naturalWidth,height:image.naturalHeight})),overflow:document.documentElement.scrollWidth>document.documentElement.clientWidth,body:document.body.innerText.slice(0,200)})`)
  const summary={path:result.path,heading:result.heading,imageCount:result.images.length,loadedImages:result.images.filter(image=>image.loaded).length,overflow:result.overflow,failures,errors}
  console.log(JSON.stringify(summary,null,2));if(result.path!=='/vehicles'||!result.heading||!result.images.length||result.images.some(image=>!image.loaded)||result.overflow||failures.length||errors.length)process.exitCode=1
  socket.close()
}
main().catch(error=>{console.error(error);process.exitCode=1}).finally(()=>{chrome.kill();setTimeout(()=>{try{fs.rmSync(profile,{recursive:true,force:true})}catch{}},500)})
