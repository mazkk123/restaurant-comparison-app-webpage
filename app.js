'use strict';
const $=i=>document.getElementById(i),B=document.body,dlg=$('dlg');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const arr=x=>Array.isArray(x)?x.filter(v=>v!=null):[];
const str=(x,n=400)=>typeof x==='string'||typeof x==='number'?String(x).trim().slice(0,n):'';
const safe=u=>{try{const x=new URL(u);return x.protocol==='https:'?x.href:''}catch{return''}};
const enc=encodeURIComponent;
const link=(u,t,c='btn')=>safe(u)?`<a class="${c}" href="${esc(safe(u))}" target="_blank" rel="noopener">${esc(t)}</a>`:'';
const web=q=>'https://www.google.com/search?q='+enc(q);
const store={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}}};
const RK='tablefinder1r',KK='tablefinder1key',SK='tablefinder2';

/* ---------- dish photos: typical dishes, never presented as the restaurant ---------- */
const FOOD=[['Italian','italian|pasta|risotto','carbonara,risotto,lasagna,tiramisu,pizza'],['Pizza','pizza','pizza'],['Japanese','japanese|sushi|ramen','sushi,ramen,tempura,sashimi'],['Indian','indian|curry|pakistani|bangladeshi|nepal','butter-chicken,biryani,tandoori-chicken,samosa'],['Chinese','chinese|dim_sum|noodle|dumpling|cantonese|asian','dim-sum,peking-duck,mapo-tofu'],['Thai','thai','pad-thai,green-curry,tom-yum'],['Mexican','mexican|tex-mex|burrito|taco|latin','taco,burrito,guacamole'],['Burgers','burger|american|diner|grill|chicken','hamburger,french-fries'],['Korean','korean','bibimbap,korean-fried-chicken,bulgogi'],['Turkish','turkish|kebab','kebab,lahmacun'],['Lebanese','lebanese|middle_eastern|arab|syrian|persian|falafel|moroccan','hummus,falafel,tabbouleh'],['Greek','greek|mediterranean','souvlaki,moussaka'],['Spanish','spanish|tapas|portuguese','paella,patatas-bravas'],['French','french|bistro|crepe','steak-frites,coq-au-vin,croissant'],['Steak','steak|barbecue|bbq|argentin','steak,steak-frites'],['British','british|english|pub|roast|regional','sunday-roast,full-breakfast,fish-and-chips'],['Seafood','fish|seafood','fish-and-chips'],['Vietnamese','vietnam','pho'],['Vegan','vegan|vegetarian|salad|healthy','salad,falafel,hummus'],['Cafe','coffee|cafe|breakfast|brunch|bakery|cake|dessert|sandwich','coffee,croissant,cheesecake,full-breakfast']];
const foodOf=s=>{s=str(s).toLowerCase().replace(/ /g,'_');return s&&FOOD.find(f=>new RegExp(f[1]).test(s)||f[0].toLowerCase()===s)};
const dishes=r=>(foodOf(r.cuisine)||foodOf(r.name))?.[2].split(',')||null;
const dishImg=d=>`img/dishes/${d}.jpg`,dishName=d=>d[0].toUpperCase()+d.slice(1).replace(/-/g,' ');

/* ---------- state ---------- */
let recs=store.get(RK,{}),gkey=(()=>{try{return localStorage.getItem(KK)||''}catch{return''}})();
let S={where:'',food:'',date:'',time:'19:00',ppl:'2',...store.get(SK,{})};
let all=[],view='home',sort='best',lim=20,F={},ctr=null,me=null,box=null,label='',next='',ctl=null,busy=false,sel=null,cur=null,gq=null;
const today=()=>{const d=new Date();return`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const T=$('toast');const toast=t=>{T.textContent=t;(dlg.open?dlg:B).append(T);T.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>{T.hidden=true},3200)};

/* ---------- a restaurant ---------- */
const num=x=>x==null||x===''||isNaN(+x)?null:+x;
function clean(o){const name=str(o?.name,120);if(!name||!/^[\w-]{1,200}$/.test(o.k||''))return null;const d=o.delivery||{};
 return{k:o.k,name,cuisine:str(o.cuisine,80),city:str(o.city,80),area:str(o.area,80),address:str(o.address),lat:num(o.lat),lon:num(o.lon),price:[1,2,3,4].includes(+o.price)?+o.price:null,
 meals:arr(o.meals).map(x=>str(x,20)),drinks:arr(o.drinks).map(x=>str(x,20)),summary:str(o.summary,700),phone:str(o.phone,40),email:str(o.email,120),website:safe(o.website),menu:safe(o.menu),reserve:safe(o.reserve),hours:str(o.hours,700),open:typeof o.open==='boolean'?o.open:null,
 ratings:arr(o.ratings).map(x=>({source:str(x.source,40),score:num(x.score),outOf:num(x.outOf)||5,count:num(x.count),url:safe(x.url)})).filter(x=>x.source&&x.score>0&&x.score<=x.outOf),
 reviews:arr(o.reviews).map(x=>({stars:num(x.stars),text:str(x.text,900),who:str(x.who,80),when:str(x.when,40),url:safe(x.url)})).filter(x=>x.text),
 photos:arr(o.photos).map(x=>({name:/^places\/[\w-]+\/photos\/[\w-]+$/.test(x.name)?x.name:'',by:str(x.by,80)})).filter(x=>x.name).slice(0,8),
 delivery:{status:['yes','no'].includes(d.status)?d.status:'unknown'},outdoor:!!o.outdoor,veg:!!o.veg,takeaway:!!o.takeaway,bookable:!!o.bookable,access:!!o.access,social:arr(o.social).map(x=>({platform:str(x.platform,40),url:safe(x.url)})).filter(x=>x.url)}}
const rate=r=>r.ratings.length?r.ratings.reduce((a,x)=>a+x.score/x.outOf*5,0)/r.ratings.length:null;
const km=(a,b)=>{if(!a||!b||a.lat==null||b.lat==null)return null;const p=Math.PI/180,x=Math.sin((b.lat-a.lat)*p/2)**2+Math.cos(a.lat*p)*Math.cos(b.lat*p)*Math.sin((b.lon-a.lon)*p/2)**2;return 12742*Math.asin(Math.sqrt(x))};
const dist=r=>km(me||(view==='list'?null:ctr),r);
const dtxt=d=>d==null?'':d<1?Math.max(50,Math.round(d*20)*50)+' m':d.toFixed(1)+' km';
const away=r=>{const d=dist(r);return d==null?'':dtxt(d)+(me?d<3?`, about ${Math.max(1,Math.round(d*1.3/.08))} min walk`:' away':' from centre')};
const info=r=>[r.website,r.phone,r.hours,r.cuisine,r.address].filter(Boolean).length;
const score=r=>{const d=dist(r),q=rate(r),n=r.ratings[0]?.count||0;return(q?(q-3)*30*Math.min(1,.5+Math.log10(n+1)/6):0)+(d==null?0:25/(1+d))+info(r)*3+(r.open===false?-8:0)};
const PN=['','Budget','Moderate','Expensive','Fine dining'];
const find=k=>all.find(r=>r.k===k)||recs[k]?.r;
const mapsUrl=r=>r.ratings.find(x=>x.source==='Google')?.url||'https://www.google.com/maps/search/?api=1&query='+enc([r.name,r.address||r.city||(r.lat!=null?`${r.lat},${r.lon}`:'')].filter(Boolean).join(', '));
const dest=r=>r.k.startsWith('g-')||r.lat==null?[r.name,r.address||r.city].filter(Boolean).join(', '):`${r.lat},${r.lon}`;
const dirUrl=r=>'https://www.google.com/maps/dir/?api=1&destination='+enc(dest(r));
const appleUrl=r=>'https://maps.apple.com/?daddr='+enc(dest(r));
const place=r=>`${r.name} ${r.city||label.replace(/^(near you|this area)$/,'')}`.trim();
const when=()=>{const d=new Date((S.date||today())+'T'+(S.time||'19:00'));return isNaN(d)?'':d.toLocaleDateString([],{weekday:'short',day:'numeric',month:'short'})+', '+d.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})};
const forN=()=>S.ppl==='1'?'1 person':S.ppl+' people';

/* ---------- data sources ---------- */
async function get(u,o={},ms=20000){const c=ctl;let late=false;const h=new AbortController(),t=setTimeout(()=>{late=true;h.abort()},ms),stop=()=>h.abort();c.signal.addEventListener('abort',stop);
 try{const x=await fetch(u,{...o,signal:h.signal});if(!x.ok)throw{status:x.status,say:[429,504].includes(x.status)?'The restaurant service is busy. Wait a minute, then try again.':'The restaurant service returned an error. Try again later.'};return await x.json()}
 catch(e){if(c.signal.aborted)throw{gone:true};if(e.say)throw e;throw{say:late?'That took too long. Try again.':'The restaurant service could not be reached. Check your connection and try again.'}}
 finally{clearTimeout(t);c.signal.removeEventListener('abort',stop)}}
const NOM='https://nominatim.openstreetmap.org/search?format=jsonv2&';let nomAt=0;
const nom=async q=>{const w=nomAt+1100-Date.now();nomAt=Math.max(Date.now(),nomAt+1100);if(w>0)await new Promise(r=>setTimeout(r,w));if(ctl.signal.aborted)throw{gone:true};return arr(await get(NOM+q))};
const around=(p,k)=>{const a=k/111,o=a/Math.max(.2,Math.cos(p.lat*Math.PI/180));return{s:p.lat-a,n:p.lat+a,w:p.lon-o,e:p.lon+o}};
const mid=b=>({lat:(b.s+b.n)/2,lon:(b.w+b.e)/2});
async function locate(q){const l=await nom('limit=5&dedupe=0&q='+enc(q));/* a boundary's middle can be far from the real centre, so prefer the city's own point */
 const g=l.find(x=>x.osm_type==='node'&&x.category==='place'&&x.name===l[0].name)||l[0];if(!g)throw{say:`We couldn't find "${q}". Check the spelling or add the country.`};return{lat:+g.lat,lon:+g.lon,name:str(g.name||g.display_name).split(',')[0]}}
function fromTags(type,id,t,lat,lon,city){const yes=v=>!!v&&v!=='no',https=u=>str(u,500).replace(/^http:/,'https:');
 return clean({k:`o-${type}-${id}`,name:t.name,cuisine:str(t.cuisine).replace(/_/g,' ').split(';').slice(0,3).map(x=>x.trim()).filter(Boolean).join(', '),city:t['addr:city']||city,area:t['addr:suburb'],address:[[t['addr:housenumber'],t['addr:street']].filter(Boolean).join(' '),t['addr:city'],t['addr:postcode']].filter(Boolean).join(', '),lat,lon,
 phone:str(t.phone||t['contact:phone']).split(';')[0],email:t.email||t['contact:email'],website:https(t.website||t['contact:website']),menu:https(t['website:menu']),hours:str(t.opening_hours,700),
 drinks:[['wine','drink:wine'],['cocktails','cocktails'],['beer','drink:beer'],['beer','microbrewery'],['coffee','drink:coffee']].filter(x=>yes(t[x[1]])).map(x=>x[0]),
 delivery:{status:yes(t.delivery)?'yes':t.delivery==='no'?'no':'unknown'},outdoor:yes(t.outdoor_seating),veg:yes(t['diet:vegetarian'])||yes(t['diet:vegan']),takeaway:yes(t.takeaway),bookable:/^(yes|recommended|required)$/.test(t.reservation),access:t.wheelchair==='yes',
 social:[['Instagram','contact:instagram'],['Facebook','contact:facebook']].map(([p,k])=>({platform:p,url:https(t[k])}))})}
async function osm(food,b,city){
 const c=food.toLowerCase().replace(/[^\p{L}\p{N} ]/gu,'').trim(),fam=FOOD.find(f=>f[0].toLowerCase()===c),pat=fam?fam[1]:c.replace(/ +/g,'_'),diet=['vegan','vegetarian','halal','kosher'].includes(c),kind=c?'restaurant|cafe|fast_food':'restaurant';
 const down=Date.now()<store.get(SK+'down',0);
 if(!down)try{const q=`[out:json][timeout:15][bbox:${b.s},${b.w},${b.n},${b.e}];nwr["amenity"~"^(${kind})$"]["name"]${diet?`["diet:${c}"~"yes|only"]`:c?`["cuisine"~"${pat}",i]`:''};out tags center 500;`;
  const d=await get('https://overpass-api.de/api/interpreter',{method:'POST',body:new URLSearchParams({data:q})},9000);
  const m=mid(b);return arr(d.elements).map(x=>fromTags(x.type,x.id,x.tags||{},x.lat??x.center?.lat,x.lon??x.center?.lon,city)).filter(Boolean).sort((x,y)=>km(m,x)-km(m,y)).slice(0,150)}
 catch(e){if(e.gone)throw e;store.set(SK+'down',Date.now()+6e5)}
 const out=[],ids=[],re=c&&new RegExp(pat.replace(/_/g,'[_ ]'),'i');
 for(let i=0;i<4&&out.length<30;i++){
  const v=i?b:around(mid(b),(b.n-b.s)*111/8);let d;try{d=await nom(`limit=40&extratags=1&addressdetails=1&bounded=1&viewbox=${v.w},${v.n},${v.e},${v.s}&q=${enc(c==='cafe'?'cafe':'restaurant')}${ids.length?'&exclude_place_ids='+ids.join():''}`)}catch(e){if(e.gone||!out.length)throw e;break}
  if(!d.length&&i)break;
  for(const x of d){ids.push(+x.place_id);const t=x.extratags||{},a=x.address||{};if(!x.name||!new RegExp(`^(${kind})$`).test(x.type))continue;
   if(re&&!(diet?/^(yes|only)$/.test(t['diet:'+c]):re.test(t.cuisine||'')||re.test(x.name)))continue;
   const r=fromTags(x.osm_type,x.osm_id,{...t,name:x.name,'addr:housenumber':a.house_number,'addr:street':a.road,'addr:postcode':a.postcode,'addr:city':a.city||a.town||a.village,'addr:suburb':a.suburb||a.neighbourhood},x.lat,x.lon,city);if(r)out.push(r)}
  if(out.length){all=uniq(out);render()}}
 return out}
const GF='id displayName formattedAddress addressComponents location rating userRatingCount priceLevel primaryTypeDisplayName internationalPhoneNumber websiteUri googleMapsUri regularOpeningHours.weekdayDescriptions currentOpeningHours.openNow delivery takeout reservable outdoorSeating servesVegetarianFood servesBreakfast servesBrunch servesLunch servesDinner servesBeer servesWine servesCocktails servesCoffee editorialSummary businessStatus photos reviews'.split(' ').map(x=>'places.'+x).join()+',nextPageToken';
async function google(body){let d;
 try{d=await get('https://places.googleapis.com/v1/places:searchText',{method:'POST',headers:{'Content-Type':'application/json','X-Goog-Api-Key':gkey,'X-Goog-FieldMask':GF},body:JSON.stringify(body)})}catch(e){if([400,401,403].includes(e.status))e.say='Google did not accept your key. Check that Places API (New) and billing are on, and that the key allows this website.';throw e}
 next=str(d.nextPageToken,5000);
 return arr(d.places).filter(x=>x.businessStatus!=='CLOSED_PERMANENTLY').map(x=>{const c=t=>arr(x.addressComponents).find(a=>a.types?.includes(t))?.longText||'',on=o=>Object.keys(o).filter(k=>x[k]).map(k=>o[k]);
 return clean({k:'g-'+str(x.id).replace(/[^\w-]/g,''),name:x.displayName?.text,cuisine:str(x.primaryTypeDisplayName?.text).replace(/ restaurant$/i,''),city:c('postal_town')||c('locality'),area:c('neighborhood')||c('sublocality'),address:x.formattedAddress,lat:x.location?.latitude,lon:x.location?.longitude,
 price:{PRICE_LEVEL_INEXPENSIVE:1,PRICE_LEVEL_MODERATE:2,PRICE_LEVEL_EXPENSIVE:3,PRICE_LEVEL_VERY_EXPENSIVE:4}[x.priceLevel],summary:x.editorialSummary?.text,phone:x.internationalPhoneNumber,website:x.websiteUri,hours:arr(x.regularOpeningHours?.weekdayDescriptions).join('\n'),open:x.currentOpeningHours?.openNow,
 meals:on({servesBreakfast:'breakfast',servesBrunch:'brunch',servesLunch:'lunch',servesDinner:'dinner'}),drinks:on({servesWine:'wine',servesCocktails:'cocktails',servesBeer:'beer',servesCoffee:'coffee'}),
 ratings:x.rating?[{source:'Google',score:x.rating,outOf:5,count:x.userRatingCount,url:x.googleMapsUri}]:[],reviews:arr(x.reviews).map(v=>({stars:v.rating,text:v.text?.text,who:v.authorAttribution?.displayName,when:v.relativePublishTimeDescription,url:v.googleMapsUri})),
 photos:arr(x.photos).map(p=>({name:p.name,by:p.authorAttributions?.[0]?.displayName})),delivery:{status:x.delivery===true?'yes':x.delivery===false?'no':'unknown'},takeaway:x.takeout,bookable:x.reservable,outdoor:x.outdoorSeating,veg:x.servesVegetarianFood})}).filter(Boolean)}
const uniq=l=>[...new Map(l.map(r=>[r.k,r])).values()];

/* ---------- searching ---------- */
function msg(t){$('msg').hidden=!t;$('msg').textContent=t||''}
async function search(how){
 ctl?.abort();const c=ctl=new AbortController();busy=true;all=[];next='';lim=20;sel=null;F={};sort='best';view='res';S.food=$('food').value.trim();
 if(how!=='area'&&how!=='near'){S.where=$('where').value.trim();me=null}
 save();label=how==='near'?'near you':how==='area'?'this area':S.where;if(how!=='area')ctr=null;show();msg('');$('peek').innerHTML='';render();
 try{
  if(how==='near'){ctr=me;box=around(me,2)}else if(how==='area'){ctr=mid(box)}else{const g=await locate(S.where);ctr={lat:g.lat,lon:g.lon};label=g.name||S.where;box=around(ctr,5)}
  if(c!==ctl)return;fit(box);render();
  const url=new URLSearchParams();if(!how&&S.where)url.set('where',S.where);if(S.food)url.set('food',S.food);try{history.replaceState(null,'',location.pathname+(url.size?'?'+url:''))}catch{}
  let got;if(gkey){gq={textQuery:`${S.food} restaurants`.trim(),pageSize:20,locationRestriction:{rectangle:{low:{latitude:box.s,longitude:box.w},high:{latitude:box.n,longitude:box.e}}}};got=await google(gq)}else got=await osm(S.food,box,how?'':label);
  if(c!==ctl)return;all=uniq(got);busy=false;render();fitPins();
 }catch(e){if(e.gone||c!==ctl)return;busy=false;render();msg(e.say||'The search was interrupted. Try again.')}}
async function more(){lim+=20;if(gkey&&next&&view==='res'&&lim>all.length){const b=$('more');b.disabled=true;try{all=uniq([...all,...await google({...gq,pageToken:next})])}catch(e){if(!e.gone)toast(e.say||'More places could not be loaded.')}b.disabled=false}render()}
function near(){if(!navigator.geolocation)return toast('This browser cannot share your location. Type an area instead.');const b=$('near');b.disabled=true;b.textContent='Finding you';const done=()=>{b.disabled=false;b.textContent='Near me'};
 navigator.geolocation.getCurrentPosition(p=>{done();me={lat:p.coords.latitude,lon:p.coords.longitude};$('where').value='';search('near')},e=>{done();toast(e.code===1?'Location is turned off for this site. Type an area instead.':"Your location couldn't be found. Type an area instead.");$('where').focus()},{timeout:12000,maximumAge:120000})}

/* ---------- filtering and sorting ---------- */
const FT={open:['Open now',r=>r.open===true],delivery:['Delivers',r=>r.delivery.status==='yes'],bookable:['Takes bookings',r=>r.bookable],outdoor:['Outdoor seating',r=>r.outdoor],veg:['Vegetarian options',r=>r.veg],takeaway:['Takeaway',r=>r.takeaway],deal:['Has a deal I saved',r=>!!recs[r.k]?.deal],unbeen:["Places I haven't been",r=>!recs[r.k]?.been],
 dinner:['Dinner',r=>r.meals.includes('dinner')],lunch:['Lunch',r=>r.meals.includes('lunch')],brunch:['Brunch',r=>r.meals.includes('brunch')],breakfast:['Breakfast',r=>r.meals.includes('breakfast')],
 wine:['Wine',r=>r.drinks.includes('wine')],cocktails:['Cocktails',r=>r.drinks.includes('cocktails')],beer:['Beer',r=>r.drinks.includes('beer')],coffee:['Coffee',r=>r.drinks.includes('coffee')],
 p1:['Budget',r=>r.price===1],p2:['Moderate',r=>r.price===2],p3:['Expensive',r=>r.price===3],p4:['Fine dining',r=>r.price===4],r40:['4.0 or more',r=>rate(r)>=4],r45:['4.5 or more',r=>rate(r)>=4.5],d1:['Within 1 km',r=>dist(r)!=null&&dist(r)<=1],d3:['Within 3 km',r=>dist(r)!=null&&dist(r)<=3]};
const GROUPS=[['Good to know',['open','delivery','bookable','takeaway','outdoor','veg','unbeen','deal']],['Distance',['d1','d3'],1],['Google rating',['r40','r45'],1],['Price',['p1','p2','p3','p4'],1],['Meal',['dinner','lunch','brunch','breakfast'],1],['Drinks',['wine','cocktails','beer','coffee']]];
const base=()=>view==='list'?Object.values(recs).filter(c=>F.tab==='been'?c.been:c.saved).map(c=>find(c.r.k)||c.r):all;
/* price, meal, rating and distance are "any of"; the rest must all match */
const pass=(r,f=F)=>GROUPS.every(([,ks,any])=>{const on=ks.filter(k=>f[k]);return!on.length||(any?on.some(k=>FT[k][1](r)):on.every(k=>FT[k][1](r)))});
const SORT={best:['Best match',(a,b)=>score(b)-score(a),r=>r.name],near:['Nearest',(a,b)=>dist(a)-dist(b),r=>dtxt(dist(r))],top:['Top rated',(a,b)=>(rate(b)||0)-(rate(a)||0),r=>rate(r)?.toFixed(1)],cheap:['Cheapest',(a,b)=>(a.price||9)-(b.price||9)||score(b)-score(a),r=>PN[r.price]]};
const sorted=(l,s)=>[...l].sort(SORT[s][1]);
const reason=r=>{const p=[];if(rate(r)>=4.3)p.push('highly rated');const d=dist(r);if(d!=null&&d<1)p.push(me?'close to you':'central');if(r.bookable)p.push('takes bookings');if(r.delivery.status==='yes')p.push('delivers');if(r.website&&r.phone)p.push('easy to contact');return p.length?'Our pick: '+p.slice(0,3).join(', '):'Our pick'};

/* ---------- drawing ---------- */
const HEART='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5C5 15.5 2.5 12 2.5 8.300A4.800 4.800 0 0 1 12 6.500a4.800 4.800 0 0 1 9.500 1.800C21.500 12 19 15.500 12 20.500z"/></svg>';
const heart=r=>{const on=!!recs[r.k]?.saved;return`<button class="heart" data-act="save" data-k="${r.k}" aria-pressed="${on}" aria-label="${on?'Remove from':'Add to'} shortlist: ${esc(r.name)}">${HEART}</button>`};
const gphoto=(p,w)=>`https://places.googleapis.com/v1/${p.name}/media?maxWidthPx=${w}&key=${enc(gkey)}`;
function pic(r,i,w=560,n){if(gkey&&r.photos[n||0]){const p=r.photos[n||0];return`<div class="ph"><img loading="lazy" src="${esc(gphoto(p,w))}" alt="${esc(r.name)}">${p.by?`<small>Photo: ${esc(p.by)}</small>`:''}</div>`}
 const l=dishes(r);if(!l)return`<div class="ph" style="display:grid;place-content:center;background:var(--butter)"><h3 style="padding:0 20px;text-align:center">${esc(r.name)}</h3></div>`;
 const d=l[(i||0)%l.length];return`<div class="ph"><img loading="lazy" src="${dishImg(d)}" alt="${dishName(d)}, a typical dish"><small>Typical dish: ${dishName(d).toLowerCase()}</small></div>`}
const order=()=>sorted(base().filter(r=>pass(r)),sort);
function card(r,i,pick){const c=recs[r.k]||{},q=rate(r);return`<article class="c" data-c="${r.k}">${pic(r,[...r.k].reduce((a,x)=>a+x.charCodeAt(0),0))}${heart(r)}<span class="num">${i+1}</span>
<h3><button data-act="open" data-k="${r.k}">${esc(r.name)}</button>${q?`<span class="rate">${q.toFixed(1)}</span>`:''}</h3>
${pick?`<p class="why">${reason(r)}</p>`:''}<p class="sm mut">${esc([r.cuisine&&r.cuisine[0].toUpperCase()+r.cuisine.slice(1),r.area||r.city,PN[r.price||0]].filter(Boolean).join(' · '))}</p><p class="sm">${esc(away(r))}</p>
<div class="tags">${r.open===true?'<span class="y">Open now</span>':r.open===false?'<span>Closed now</span>':''}${c.deal?`<span class="y">Deal: ${esc(c.deal)}</span>`:''}${r.delivery.status==='yes'?'<span>Delivers</span>':''}${r.bookable?'<span>Takes bookings</span>':''}${c.been?'<span>Been</span>':''}</div>
<div class="acts"><button class="go" data-act="book" data-k="${r.k}">Book</button>${link(dirUrl(r),'Directions')}</div></article>`}
const dealBand=()=>{const w=label==='near you'||label==='this area'?'near me':'in '+label;return`<section class="deals"><h3>Eat for less ${esc(label==='near you'||label==='this area'?label:'in '+label)}</h3><p class="sm">These open a search for current offers. Check the terms with the restaurant before you go.</p><div class="row">${[['Set menus',`${S.food} restaurant set menu deals ${w}`],['Early evening offers',`${S.food} restaurant early bird menu ${w}`],['Vouchers',`${S.food} restaurant vouchers ${w}`],['Student discounts',`restaurant student discount ${w}`],['Kids eat free',`kids eat free ${w}`]].map(x=>link(web(x[1]),x[0])).join('')}</div></section>`};
function show(){B.classList.toggle('res',view!=='home');$('hero').hidden=$('ideas').hidden=view!=='home';$('results').hidden=view==='home';$('pill').hidden=view!=='res';if(view==='home'||view==='list')B.classList.remove('map');$('toggle').textContent=B.classList.contains('map')?'List':'Map';if(view!=='home')mapInit();scrollTo(0,0)}
function head(){const n=Object.values(recs).filter(c=>c.saved).length;$('listbtn').lastElementChild.textContent=n||'';$('pill').firstElementChild.textContent=`${S.food||'Restaurants'} ${/^(near you|this area)$/.test(label)?label:'in '+label}`;$('pill').lastElementChild.textContent=`${when()}, ${forN()}`;$('keybtn').textContent=gkey?'Google ratings and photos are on':'Turn on Google ratings and photos';$('gcredit').hidden=!gkey}
function render(){
 head();if(view==='home')return;const list=view==='list',b=base();
 const tabs=list?[]:Object.keys(SORT).filter(s=>s==='best'||s==='near'&&b.some(r=>dist(r)!=null)||s==='top'&&b.some(rate)||s==='cheap'&&b.some(r=>r.price));if(!tabs.includes(sort))sort='best';
 const l=order(),n=l.length;
 $('ttl').textContent=list?'Your shortlist':busy&&!all.length?'Finding restaurants':`${n} ${n===1?'place':'places'} ${/^(near you|this area)$/.test(label)?label:'in '+label}`;
 $('tabs').hidden=tabs.length<2||!b.length;$('tabs').innerHTML=tabs.map(s=>`<button data-act="sort" data-k="${s}" aria-pressed="${s===sort}">${SORT[s][0]}<span>${esc(l.length?SORT[s][2](sorted(l,s)[0])||'':'')}</span></button>`).join('');
 const nf=Object.keys(F).filter(k=>FT[k]&&F[k]).length;
 if(list){const sv=Object.values(recs);$('chips').innerHTML=`<button data-act="ltab" data-k="saved" aria-pressed="${F.tab!=='been'}">To try (${sv.filter(c=>c.saved).length})</button><button data-act="ltab" data-k="been" aria-pressed="${F.tab==='been'}">Been (${sv.filter(c=>c.been).length})</button>${n>1?'<button data-act="compare">Compare</button>':''}${n?'<button data-act="share">Share list</button>':''}`}
 else $('chips').innerHTML=b.length?`<button data-act="filters">Filters${nf?` (${nf})`:''}</button>`+['open','delivery','bookable','outdoor','veg','unbeen'].filter(k=>F[k]||b.some(FT[k][1])&&!b.every(FT[k][1])).map(k=>`<button data-act="flt" data-k="${k}" aria-pressed="${!!F[k]}">${FT[k][0]}</button>`).join(''):'';
 const vis=l.slice(0,lim),h=vis.map((r,i)=>card(r,i,!list&&!i&&sort==='best'));if(!list&&vis.length)h.splice(Math.min(4,h.length),0,dealBand());
 $('list').innerHTML=h.join('')||(busy?'<div class="sk"></div>'.repeat(6):list?`<div class="empty"><h3>${F.tab==='been'?'No visits yet':'Nothing on your shortlist yet'}</h3><p>${F.tab==='been'?'Open a restaurant and tap Mark as been.':'Tap the heart on any restaurant to keep it here, then compare your favourites.'}</p><button class="go" data-act="home">Find restaurants</button></div>`:`<div class="empty"><h3>${b.length?'Nothing matches those filters':'No restaurants found'}</h3><p>${b.length?'':'Try another kind of food, or move the map and search that area.'}</p><button data-act="${b.length?'clear':'edit'}">${b.length?'Clear filters':'Change search'}</button></div>`);
 if(busy&&all.length)$('list').insertAdjacentHTML('beforeend','<div class="sk"></div>');
 $('foot').hidden=busy||!(l.length>lim||view==='res'&&gkey&&next);pins(vis)}

/* ---------- map ---------- */
let map=null,pl=null,marks={},auto=false;
const tiles=m=>L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(m);
function mapInit(){if(!map){if(!window.L)return;map=L.map('map',{zoomControl:false}).setView([51.5,-.12],12);L.control.zoom({position:'topright'}).addTo(map);tiles(map);pl=L.layerGroup().addTo(map);map.on('moveend',()=>{if(!auto&&view==='res'&&!busy)$('area').hidden=false;auto=false});map.on('click',()=>pickPin(null));$('map').addEventListener('pointerdown',()=>{auto=false},true)}setTimeout(()=>map.invalidateSize({pan:false}),0)}
const mv=f=>{if(!map)return;auto=true;map.invalidateSize({pan:false});auto=true;f();$('area').hidden=true};
const fit=b=>mv(()=>map.fitBounds([[b.s,b.w],[b.n,b.e]],{animate:false}));
const fitPins=()=>{const p=order().slice(0,lim).filter(r=>r.lat!=null);if(p.length)mv(()=>map.fitBounds(p.map(r=>[r.lat,r.lon]),{padding:[45,45],maxZoom:16,animate:false}))};
function pins(l){if(!map)return;pl.clearLayers();marks={};l.forEach((r,i)=>{if(r.lat==null)return;const m=marks[r.k]=L.marker([r.lat,r.lon],{title:r.name,alt:`${i+1}. ${r.name}`,icon:L.divIcon({className:'pin'+(sel===r.k?' on':''),html:String(i+1),iconSize:[30,26]})}).addTo(pl);m.on('click',e=>{L.DomEvent.stopPropagation(e);pickPin(r.k)})});if(me)L.marker([me.lat,me.lon],{interactive:false,icon:L.divIcon({className:'me',iconSize:[18,18]})}).addTo(pl)}
function hi(k){Object.entries(marks).forEach(([x,m])=>m.getElement()?.classList.toggle('on',x===k||x===sel))}
function pickPin(k){sel=k;hi(k);const l=order(),i=l.findIndex(r=>r.k===k);$('peek').innerHTML=i<0?'':card(l[i],i)}

/* ---------- sheets ---------- */
let mini=null;
function sheet(title,body,foot='',small){mini?.remove();mini=null;dlg.className=small?'small':'';dlg.innerHTML=`<div class="bar"><span>${esc(title)}</span><button data-act="close">Close</button></div><div class="body">${body}</div>${foot?`<div class="stick">${foot}</div>`:''}`;if(!T.hidden)dlg.append(T);
 if(!dlg.open){dlg.showModal();try{history.pushState({s:1},'')}catch{}}}
const close=()=>{if(history.state?.s)history.back();else dlg.close()};
addEventListener('popstate',()=>{if(dlg.open)dlg.close()});
dlg.addEventListener('cancel',e=>{e.preventDefault();close()});dlg.addEventListener('click',e=>{if(e.target===dlg)close()});
dlg.addEventListener('close',()=>{cur=null;mini?.remove();mini=null;B.append(T);render()});
const copyRow=(l,v,h)=>`<div class="kv"><span>${l}<br><a href="${h}:${esc(h==='tel'?v.replace(/[^\d+]/g,''):v)}">${esc(v)}</a></span><button data-act="copy" data-v="${esc(v)}">Copy</button></div>`;
function detail(k,keepTop){const r=find(k);if(!r)return;cur=k;const c=recs[k]||{},q=r.ratings,i=[...k].reduce((a,x)=>a+x.charCodeAt(0),0),n=place(r),y=keepTop?dlg.querySelector('.body')?.scrollTop:0,many=gkey&&r.photos.length>1;
 const lo=[...q].sort((a,b)=>a.score/a.outOf-b.score/b.outOf),fact=[['Price',PN[r.price||0]],['Distance',away(r)],['Now',r.open===true?'Open':r.open===false?'Closed':''],['Delivery',{yes:'Available',no:'Not available',unknown:'Not confirmed'}[r.delivery.status]],['Outdoor seating',r.outdoor&&'Yes'],['Vegetarian',r.veg&&'Options'],['Step-free access',r.access&&'Yes'],['Meals',r.meals.join(', ')],['Drinks',r.drinks.join(', ')]].filter(x=>x[1]);
 sheet(r.name,`<div class="gal${many?' many':''}">${many?r.photos.map((p,j)=>pic(r,i,900,j)).join(''):pic(r,i,900)}</div>
<div><h2>${esc(r.name)}</h2><p class="mut">${esc([r.cuisine&&r.cuisine[0].toUpperCase()+r.cuisine.slice(1),r.address||r.area||r.city].filter(Boolean).join(' · '))}</p>${r.summary?`<p style="margin-top:8px">${esc(r.summary)}</p>`:''}</div>
<div class="facts">${fact.map(x=>`<div><span class="sm mut">${x[0]}</span><b>${esc(x[1])}</b></div>`).join('')}</div>
<div class="sec"><h3>Find it</h3>${r.lat!=null?'<div id="mini"></div>':''}<p>${esc(r.address||'')}</p><div class="row">${link(dirUrl(r),'Directions in Google Maps')}${link(appleUrl(r),'Apple Maps')}</div></div>
<div class="sec"><h3>Ratings and reviews</h3>${q.length?q.map(x=>`<p><span class="rate">${x.score}</span> of ${x.outOf} on ${esc(x.source)}${x.count?`, ${x.count.toLocaleString()} reviews`:''}</p>`).join('')+(lo.length>1?`<p class="sm">Lowest ${esc(lo[0].source)}, highest ${esc(lo.at(-1).source)}</p>`:''):`<p>${gkey?'No Google rating yet.':'Turn on Google ratings to see scores here, or check these sites.'}</p>`}
${r.reviews.length?(()=>{const s=[...r.reviews].sort((a,b)=>b.stars-a.stars),x=[['Highest review shown',s[0]],['Lowest review shown',s.at(-1)]].slice(0,s.length>1?2:1);return x.map(([t,v])=>`<div class="facts" style="display:block"><div><span class="sm mut">${t}: ${v.stars} of 5, ${esc(v.who)}, ${esc(v.when)}</span><p>${esc(v.text)}</p></div></div>`).join('')})():''}
<div class="row">${link(mapsUrl(r),'Google reviews')}${link('https://www.tripadvisor.com/Search?q='+enc(n),'Tripadvisor')}${link('https://guide.michelin.com/en/search?q='+enc(r.name),'Michelin Guide')}${link(web(n+' restaurant review blog'),'Blog reviews')}</div></div>
<div class="sec"><h3>Photos and videos</h3><div id="vids"></div><div class="row">${gkey?'<button data-act="vids">Show videos here</button>':''}${link('https://www.google.com/search?udm=2&q='+enc(n+' restaurant'),'Photos')}${link('https://www.youtube.com/results?search_query='+enc(n+' restaurant'),'YouTube')}${link('https://www.tiktok.com/search?q='+enc(n),'TikTok')}${r.social.map(x=>link(x.url,x.platform)).join('')||link(web(n+' instagram'),'Instagram')}</div></div>
<div class="sec"><h3>Deals and delivery</h3><div class="row">${link(web(n+' offers discount set menu'),'Current offers')}${link(web(n+' voucher code'),'Vouchers')}${link(web(n+' delivery'),'Order delivery')}${link(r.menu,'Menu')}</div><label class="l">Found a deal? Save it here<input id="deal" maxlength="80" placeholder="Two courses for 20 before 6.30pm" value="${esc(c.deal||'')}"></label></div>
<div class="sec"><h3>Contact</h3>${r.phone?copyRow('Phone',r.phone,'tel'):''}${r.email?copyRow('Email',r.email,'mailto'):''}${r.phone||r.email?'':'<p>No phone or email listed.</p>'}${r.hours?`<p style="white-space:pre-line">${esc(r.hours)}</p>`:''}<div class="row">${link(r.website,'Website')||link(web(n),'Search the web')}</div></div>
<div class="sec"><h3>Your visit</h3><div class="row"><button data-act="been" data-k="${k}" aria-pressed="${!!c.been}">${c.been?'Been':'Mark as been'}</button><button data-act="review" data-k="${k}">Draft a Google review</button></div><label class="l">Private notes<textarea id="note">${esc(c.notes||'')}</textarea></label></div>`,
 heart(r)+`<button class="go" data-act="book" data-k="${k}">Book for ${S.ppl}, ${esc(when())}</button>`);
 if(y)dlg.querySelector('.body').scrollTop=y;
 if(r.lat!=null&&window.L)setTimeout(()=>{const e=$('mini');if(!e||mini)return;mini=L.map(e,{zoomControl:false,scrollWheelZoom:false,dragging:!L.Browser.mobile}).setView([r.lat,r.lon],16);tiles(mini);L.marker([r.lat,r.lon],{interactive:false,icon:L.divIcon({className:'pin on',html:'Here',iconSize:[46,26]})}).addTo(mini)},60)}
const slot=()=>`<div class="three"><label class="l">Date<input id="bdate" type="date" min="${today()}" value="${S.date}"></label><label class="l">Time<input id="btime" type="time" step="900" value="${S.time}"></label><label class="l">People<select id="bppl">${ppl(S.ppl)}</select></label></div>`;
const ppl=v=>Array.from({length:12},(_,i)=>`<option${String(i+1)===v?' selected':''}>${i+1}</option>`).join('');
const options=r=>{const n=place(r),dt=`${S.date}T${S.time}`,mail=`mailto:${r.email}?subject=${enc(`Table for ${S.ppl}, ${when()}`)}&body=${enc(`Hello,\n\nCould I book a table for ${forN()} on ${when()}?\n\nThank you`)}`;
 return`${r.reserve?link(r.reserve,'Book online','btn go'):r.website?link(r.website,"Restaurant's website",'btn go'):''}
<a class="btn${r.reserve||r.website?'':' go'}" target="_blank" rel="noopener" href="${esc(`https://www.opentable.com/s?term=${enc(n)}&dateTime=${enc(dt)}&covers=${enc(S.ppl)}`)}">OpenTable<span>with your date and party</span></a>
<a class="btn" target="_blank" rel="noopener" href="${esc(web(n+' book a table TheFork Resy SevenRooms'))}">Other booking sites<span>TheFork, Resy and more</span></a>
${r.phone?`<a class="btn" href="tel:${esc(r.phone.replace(/[^\d+]/g,''))}">Call<span>${esc(r.phone)}</span></a>`:''}${r.email?`<a class="btn" href="${esc(mail)}">Email a request<span>already written for you</span></a>`:''}`};
function book(k){const r=find(k);if(!r)return;cur=k;sheet('Book '+r.name,`${slot()}<div class="opt" id="opts">${options(r)}</div><p class="sm mut">Your table is only booked once the restaurant or booking site confirms it.</p>`,`<button data-act="open" data-k="${k}">See details</button>`,1)}
function filters(){sheet('Filters',GROUPS.map(([t,ks])=>{const u=ks.filter(k=>F[k]||base().some(FT[k][1]));return u.length?`<div><h3>${t}</h3><div class="row" style="margin-top:10px">${u.map(k=>`<button data-act="flt" data-k="${k}" aria-pressed="${!!F[k]}">${FT[k][0]} (${base().filter(FT[k][1]).length})</button>`).join('')}</div></div>`:''}).join('')+'<p class="sm mut">Only details a restaurant has published can be filtered.</p>',`<button data-act="clear">Clear</button><button class="go" data-act="close">Show ${base().filter(r=>pass(r)).length} places</button>`)}
function compare(){const R=order().slice(0,4),no='Not listed',best=(f,d=1)=>{const v=R.map(f).filter(x=>x!=null);if(new Set(v).size<2)return()=>'';const m=d>0?Math.max(...v):Math.min(...v);return r=>f(r)===m?' class="hi"':''};
 const rows=[['Rating',r=>rate(r)?rate(r).toFixed(1)+(r.ratings[0].count?` (${r.ratings[0].count})`:''):no,best(rate)],['Price',r=>PN[r.price||0]||no,best(r=>r.price,-1)],['Distance',r=>dtxt(dist(r))||no,best(dist,-1)],['Food',r=>r.cuisine||no],['Meals',r=>r.meals.join(', ')||no],['Drinks',r=>r.drinks.join(', ')||no],['Delivery',r=>({yes:'Yes',no:'No',unknown:no})[r.delivery.status]],['Deal',r=>recs[r.k]?.deal||'None saved'],['Your notes',r=>recs[r.k]?.notes||'']];
 sheet('Compare',`<p class="sm mut">The best in each row is in red.${order().length>4?' Showing the first four.':''}</p><div class="scroll"><table><tr><td></td>${R.map(r=>`<th scope="col">${esc(r.name)}</th>`).join('')}</tr>${rows.map(([t,f,b])=>`<tr><td>${t}</td>${R.map(r=>`<td${b?b(r):''}>${esc(f(r))}</td>`).join('')}</tr>`).join('')}<tr><td></td>${R.map(r=>`<td><button class="go" data-act="book" data-k="${r.k}">Book</button></td>`).join('')}</tr></table></div>`)}
function review(k){const r=find(k),c=recs[k]||{};if(!r)return;cur=k;sheet('Review '+r.name,`<label class="l">Your rating<select id="rs">${[5,4,3,2,1].map(n=>`<option value="${n}">${n} star${n>1?'s':''}</option>`).join('')}</select></label><label class="l">What happened: food, service, atmosphere<textarea id="rn">${esc(c.notes||'')}</textarea></label><button data-act="draft">Make a draft</button><label class="l">Your review, edit it as you like<textarea id="ro" style="min-height:150px">${esc(c.draft||'')}</textarea></label><p class="sm mut">Copy it, open Google Maps, then tap Write a review and paste.</p>`,`<button class="go" data-act="copydraft">Copy review</button>${link(mapsUrl(r),'Open Google Maps')}`)}
function draft(){const r=find(cur),n=$('rn').value.trim().replace(/\s+/g,' '),s=+$('rs').value;if(!n)return toast('Add a few words about your visit first.');
 $('ro').value=`${[,'I had a poor experience at','My visit was disappointing at','My visit was mixed at','I had a good visit to','I had an excellent visit to'][s]} ${r.name}. ${n[0].toUpperCase()+n.slice(1)}${/[.!?]$/.test(n)?'':'.'} ${s>3?'I would go back.':s===3?'I might give it another try.':'I would not rush back.'}`;put(cur,{draft:$('ro').value,notes:n})}
function keySheet(){sheet('Google ratings and photos',`<p>Free results have no ratings or restaurant photos. With your own Google key you also see ratings, reviews, prices, opening times and real photos.</p><form id="kf"><label class="l">Google Places key<input id="gkey" type="password" autocomplete="off"></label><div class="row" style="margin-top:10px"><button class="go">Use key</button>${gkey?'<button type="button" data-act="delkey">Remove key</button>':''}</div></form><p class="sm mut">The key stays in this browser. In Google Cloud, limit it to this website, to Places API (New) and, for videos, YouTube Data API v3. Google charges after its free monthly allowance, and photos count separately, so set daily limits.</p>`,'',1)}
async function vids(){const r=find(cur),k=cur,b=dlg.querySelector('[data-act=vids]');b.disabled=true;
 try{const x=await fetch('https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&videoEmbeddable=true&safeSearch=strict&maxResults=3&q='+enc(place(r)+' restaurant')+'&key='+enc(gkey));if(!x.ok)throw 0;const d=await x.json(),v=arr(d.items).filter(i=>/^[\w-]{6,20}$/.test(i.id?.videoId));if(cur!==k||!$('vids'))return;
 $('vids').innerHTML=v.length?v.map(i=>`<button class="vid" data-act="play" data-v="${i.id.videoId}" style="margin-bottom:8px"><img src="https://i.ytimg.com/vi/${i.id.videoId}/hqdefault.jpg" alt=""><span>${esc(new DOMParser().parseFromString(str(i.snippet?.title,150),'text/html').body.textContent)}</span></button>`).join('')+'<p class="sm mut">YouTube search results. They may show a different place with a similar name.</p>':'<p>No videos found.</p>';b.hidden=true}
 catch{b.disabled=false;toast('Videos need YouTube Data API v3 turned on for your key. Use the YouTube link instead.')}}

/* ---------- shortlist ---------- */
const save=()=>store.set(SK,S);
function put(k,ch){const r=find(k);if(!r)return;const c={saved:false,been:false,notes:'',...recs[k],...ch,r,at:Date.now()};recs[k]=c;if(!c.saved&&!c.been&&!c.notes&&!c.deal&&!c.draft)delete recs[k];if(!store.set(RK,recs))toast("This browser couldn't save that.")}
async function share(){const t='My restaurant shortlist\n\n'+order().map(r=>`${r.name}${r.area||r.city?', '+(r.area||r.city):''}\n${mapsUrl(r)}`).join('\n\n');if(navigator.share)try{return await navigator.share({title:'Restaurant shortlist',text:t})}catch(e){if(e.name==='AbortError')return}copy(t)}
const copy=async t=>{try{await navigator.clipboard.writeText(t);toast('Copied')}catch{toast('Press and hold the text to copy it.')}};
const A={home(){view='home';ctl?.abort();busy=false;show();render()},edit(){view='home';show();render();$('where').focus()},near,more,area(){const b=map.getBounds();box={s:b.getSouth(),n:b.getNorth(),w:b.getWest(),e:b.getEast()};if(map.getZoom()<11)return toast('Zoom in a little to search this area.');search('area')},
 toggle(){B.classList.toggle('map');$('toggle').textContent=B.classList.contains('map')?'List':'Map';mapInit();if(B.classList.contains('map'))setTimeout(fitPins,30)},
 shortlist(){view='list';F={};lim=100;sort='best';msg('');$('peek').innerHTML='';$('area').hidden=true;show();render();fitPins()},ltab(k){F={tab:k};render();fitPins()},
 sort(k){sort=k;render()},flt(k){F[k]=!F[k];render();if(dlg.open)filters()},clear(){F={};render();if(dlg.open)filters()},filters,compare,share,open:k=>detail(k),book,close,review,draft,key:keySheet,vids,
 save(k){const on=!recs[k]?.saved;put(k,{saved:on});toast(on?'Added to your shortlist':'Removed from your shortlist');after()},been(k){const on=!recs[k]?.been;put(k,{been:on});toast(on?'Marked as been':'No longer marked as been');after()},
 copydraft(){const v=$('ro').value;v?copy(v):toast('Make a draft first.')},delkey(){gkey='';try{localStorage.removeItem(KK)}catch{}close();toast('Key removed')}};
function after(){render();if(dlg.open&&cur&&$('note'))detail(cur,true)}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b)return;const a=b.dataset.act,k=b.dataset.k;if(a==='copy')return copy(b.dataset.v);if(a==='food'){$('food').value=k;return $('where').value.trim()?search():near()}
 if(a==='play'){const f=document.createElement('iframe');f.src='https://www.youtube-nocookie.com/embed/'+b.dataset.v+'?autoplay=1';f.allow='autoplay; encrypted-media; fullscreen';f.title='Video';return b.replaceWith(f)}
 const root=b.closest('#dlg,#peek,#list,#chips,#tabs')?.id;A[a](k);if(root&&!b.isConnected)document.querySelector(`#${root} [data-act="${a}"]${k?`[data-k="${k}"]`:''}`)?.focus({preventScroll:true})});
dlg.addEventListener('change',e=>{const i=e.target.id,v=e.target.value;if(i==='note'&&cur)put(cur,{notes:v});if(i==='deal'&&cur)put(cur,{deal:v.trim()});if(i==='ro'&&cur)put(cur,{draft:v});if(['bdate','btime','bppl'].includes(i)&&v){S[{bdate:'date',btime:'time',bppl:'ppl'}[i]]=v;$(i.slice(1)).value=v;save();head();$('opts').innerHTML=options(find(cur))}});
dlg.addEventListener('submit',e=>{e.preventDefault();const v=$('gkey')?.value.trim();if(!v)return;gkey=v;try{localStorage.setItem(KK,v)}catch{}close();if(view==='res'&&S.where){$('where').value=S.where;search()}toast('Key saved in this browser')});
$('form').addEventListener('submit',e=>{e.preventDefault();$('where').value.trim()?search():near()});
['date','time','ppl'].forEach(i=>$(i).addEventListener('change',()=>{S[i]=$(i).value||{date:today(),time:'19:00'}[i];save()}));
$('list').addEventListener('pointerover',e=>{const c=e.target.closest('.c');if(c&&e.pointerType==='mouse')hi(c.dataset.c)});

/* ---------- start ---------- */
for(const k in recs){const r=clean(recs[k]?.r);if(r)recs[k].r=r;else delete recs[k]}
if(!S.date||S.date<today())S.date=today();
$('ppl').innerHTML=ppl(S.ppl);$('date').min=today();$('date').value=S.date;$('time').value=S.time;$('where').value=S.where;$('foods').innerHTML=FOOD.map(f=>`<option>${f[0]}</option>`).join('')+'<option>Halal</option>';
$('tiles').innerHTML=FOOD.slice(0,14).map(f=>`<button data-act="food" data-k="${f[0]}"><img loading="lazy" src="${dishImg(f[2].split(',')[0])}" alt=""><span>${f[0]}</span></button>`).join('');
if(history.state?.s)try{history.replaceState(null,'')}catch{}
render();const u=new URLSearchParams(location.search);if(u.get('where')){$('where').value=u.get('where');$('food').value=u.get('food')||'';search()}
