const { spawn } = require('child_process')
const fs = require('fs')
const os = require('os')
const path = require('path')
const base = 'http://localhost:3000'
const adminPassword = process.env.TEST_ADMIN_PASSWORD
const demoPassword = process.env.TEST_DEMO_PASSWORD
if (!adminPassword || !demoPassword) throw new Error('TEST_ADMIN_PASSWORD and TEST_DEMO_PASSWORD are required')
const output = path.resolve('test-output/browser')
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'crp-chrome-'))
fs.mkdirSync(output, { recursive: true })
const chrome = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', ['--headless=new','--disable-gpu','--remote-debugging-port=9223',`--user-data-dir=${profile}`,'about:blank'], { stdio: 'ignore' })
const wait = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds))
const cookiePairs = header => (header || '').split(/,(?=\s*[^;,=]+=[^;,]+)/).map(value => value.trim().split(';')[0])
async function session(username, password) {
  let response = await fetch(`${base}/api/auth/csrf`)
  const csrf = await response.json(), initial = cookiePairs(response.headers.get('set-cookie'))
  response = await fetch(`${base}/api/auth/callback/credentials`, { method:'POST', redirect:'manual', headers:{ cookie:initial.join('; '), 'content-type':'application/x-www-form-urlencoded' }, body:new URLSearchParams({ csrfToken:csrf.csrfToken, username, password, callbackUrl:base, json:'true' }) })
  if (response.status >= 400) throw new Error(`${username} authentication returned ${response.status}`)
  return [...initial, ...cookiePairs(response.headers.get('set-cookie'))].map(pair => { const index=pair.indexOf('='); return { name:pair.slice(0,index), value:pair.slice(index+1), domain:'localhost', path:'/' } })
}
async function main(){
  await wait(1500)
  const tabs=await fetch('http://127.0.0.1:9223/json').then(response=>response.json()),socket=new WebSocket(tabs[0].webSocketDebuggerUrl)
  await new Promise(resolve=>socket.onopen=resolve)
  let sequence=0;const pending=new Map(),consoleErrors=[]
  socket.onmessage=event=>{const message=JSON.parse(event.data);if(message.id&&pending.has(message.id)){pending.get(message.id)(message.result);pending.delete(message.id)}if(message.method==='Runtime.exceptionThrown')consoleErrors.push(message.params.exceptionDetails.text);if(message.method==='Log.entryAdded'&&message.params.entry.level==='error')consoleErrors.push(message.params.entry.text)}
  const send=(method,params={})=>new Promise(resolve=>{const id=++sequence;pending.set(id,resolve);socket.send(JSON.stringify({id,method,params}))})
  const evaluate=async expression=>(await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true})).result?.value
  await send('Runtime.enable');await send('Page.enable');await send('Network.enable');await send('Log.enable')
  const roles=[['admin',adminPassword,'/dashboard'],['demo.customer',demoPassword,'/customer'],['demo.driver',demoPassword,'/driver'],['demo.maintenance',demoPassword,'/maintenance/dashboard']]
  const viewports=[['desktop',1440,900],['laptop',1280,800],['tablet',768,1024],['mobile',390,844]],results=[]
  for(const [username,password,target] of roles){
    await send('Network.clearBrowserCookies')
    for(const cookie of await session(username,password)) await send('Network.setCookie',cookie)
    await send('Page.navigate',{url:base+target});await wait(1200)
    for(let attempt=0;attempt<12&&!await evaluate("Boolean(document.querySelector('h1'))");attempt++)await wait(500)
    const pathname=await evaluate('location.pathname');results.push({username,test:'login',actual:pathname,passed:pathname===target})
    for(const [name,width,height] of viewports){
      await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:name==='mobile'})
      await wait(350)
      const layout=await evaluate(`({heading:document.querySelector('h1')?.textContent||'',overflow:document.documentElement.scrollWidth>document.documentElement.clientWidth,error:document.body.innerText.includes('Application error'),login:location.pathname==='/login'})`)
      const screenshot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false})
      fs.writeFileSync(path.join(output,`${username.replace('.','-')}-${name}.png`),Buffer.from(screenshot.data,'base64'))
      results.push({username,test:name,layout,passed:Boolean(layout?.heading)&&!layout?.overflow&&!layout?.error&&!layout?.login})
    }
    await send('Emulation.clearDeviceMetricsOverride')
    await send('Network.clearBrowserCookies');await send('Page.navigate',{url:base+'/login'});await wait(500)
    results.push({username,test:'logout',actual:await evaluate('location.pathname'),passed:(await evaluate('location.pathname'))==='/login'})
  }
  console.log(JSON.stringify({passed:results.filter(item=>item.passed).length,total:results.length,results,consoleErrors,screenshots:output},null,2))
  const meaningfulErrors=consoleErrors.filter(message=>!message.includes('404'))
  if(meaningfulErrors.length||results.some(item=>!item.passed))process.exitCode=1
  socket.close()
}
main().catch(error=>{console.error(error);process.exitCode=1}).finally(()=>{chrome.kill();setTimeout(()=>{try{fs.rmSync(profile,{recursive:true,force:true})}catch{}},500)})
