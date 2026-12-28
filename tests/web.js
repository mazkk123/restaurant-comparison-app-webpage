// Website mode: no Claude, all outside services mocked.
const {chromium}=require('playwright'),path=require('path'),assert=require('assert');
(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:390,height:844}});p.setDefaultTimeout(4000);
const errs=[];p.on('pageerror',e=>errs.push(e.message));let gbody,oq,fail=false,down=false;const H={'access-control-allow-origin':'*','access-control-allow-headers':'*'};
await p.route(/^https:/,r=>r.abort());
await p.route(/nominatim/,r=>r.fulfill({headers:H,json:r.request().url().includes('extratags')?(r.request().url().includes('exclude')?[]:[{place_id:1,osm_type:'node',osm_id:900,type:'restaurant',name:'Backup Bistro',extratags:{cuisine:'italian'}},{place_id:2,osm_type:'node',osm_id:901,type:'restaurant',name:'Sushi Bar',extratags:{cuisine:'japanese'}}]):[{lat:'1',lon:'2',name:'Testville'}]}));
await p.route(/overpass/,r=>{if(down)return r.abort();oq=new URLSearchParams(r.request().postData()).get('data');r.fulfill({headers:H,json:{elements:Array.from({length:30},(_,i)=>({type:'node',id:i+1,tags:{name:'Osm '+i,cuisine:'italian',phone:'+1 555 0100',delivery:i%2?'yes':'no'}}))}})});
await p.route(/places\.googleapis/,r=>{if(r.request().method()==='OPTIONS')return r.fulfill({headers:H});if(fail)return r.fulfill({status:403,headers:H,json:{}});gbody=r.request().postDataJSON();r.fulfill({headers:H,json:{places:[{id:'ab_1',displayName:{text:'Goo One'},rating:4.6,userRatingCount:900,priceLevel:'PRICE_LEVEL_MODERATE',servesDinner:true,servesWine:true,delivery:true,websiteUri:'https://example.com'},{id:'ab_2',displayName:{text:'Goo Two'},rating:3.8,userRatingCount:20,delivery:false}]}})});
await p.goto(require('url').pathToFileURL(path.join(__dirname,'..','index.html')).href);
const n=()=>p.locator('article').count();
await p.fill('#region','Testville');await p.fill('#cuisine','Italian');await p.click('#search');await p.waitForSelector('article');
assert.equal(await n(),20);assert(oq.includes('"italian"'));await p.click('#more');await p.waitForFunction(()=>document.querySelectorAll('article').length===30);
await p.click('article [data-act=been] >> nth=0');await p.check('#hideBeen');assert.equal(await n(),29);await p.uncheck('#hideBeen');
await p.click('article h3 button >> nth=0');if(process.env.SHOT)await p.screenshot({path:process.env.SHOT+'1.png'});assert.equal(await p.locator('#dlg a:has-text("Tripadvisor")').count(),1);await p.click('[data-act=close]');
down=true;await p.click('#search');await p.waitForSelector('text=Backup Bistro');assert.equal(await n(),1);
await p.click('#ksum');await p.fill('#gkey','test');await p.click('#kset');await p.click('#search');await p.waitForSelector('text=Goo One');
assert.equal(await n(),2);assert(gbody.textQuery.includes('Italian restaurants in Testville'));assert.equal(await p.locator('.score').first().innerText(),'92');
assert(!(await p.evaluate(()=>localStorage.tablefinder1)).includes('"test"'));
await p.click('article [data-act=been] >> nth=0');await p.reload();await p.click('[data-tab=been]');assert.equal(await n(),2);
await p.click('[data-tab=reviews]');await p.selectOption('#rPlace',{index:1});await p.fill('#rNotes','lovely pasta');await p.click('#rGo');assert((await p.inputValue('#rOut')).includes('Lovely pasta.'));
await p.click('[data-tab=find]');fail=true;await p.click('#search');await p.waitForSelector('text=did not accept the key');assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),390);
if(process.env.SHOT){await p.evaluate(()=>scrollTo(0,0));await p.screenshot({path:process.env.SHOT+'2.png'})}
assert.deepEqual(errs,[]);console.log('web ok');await b.close()})().catch(e=>{console.error(e);process.exit(1)});
