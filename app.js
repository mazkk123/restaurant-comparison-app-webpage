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
/* saved places may be in another city: leave distance out when it means nothing */
const dist=r=>{const d=km(me||ctr,r);return view==='list'&&d>60?null:d};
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
 ctl?.abort();const c=ctl=new AbortController();busy=true;all=[];next='';lim=20;sel=null;S.food=$('food').value.trim();
 F={};sort='best';if(how!=='area'&&how!=='near'){S.where=$('where').value.trim();me=null}
 save();label=how==='near'?'near you':how==='area'?'this area':S.where;if(how!=='area')ctr=null;const url=new URLSearchParams();if(!how&&S.where)url.set('where',S.where);if(S.food)url.set('food',S.food);const m=how==='area'&&B.classList.contains('map');busy=true;if(view==='res'){B.classList.toggle('map',m);show();hist({},true,location.pathname+(url.size?'?'+url:''))}else go('res',m,location.pathname+(url.size?'?'+url:''));msg('');$('peek').innerHTML='';render();
 try{
  if(how==='near'){ctr=me;box=around(me,2)}else if(how==='area'){ctr=mid(box)}else{const g=await locate(S.where);ctr={lat:g.lat,lon:g.lon};label=g.name||S.where;box=around(ctr,5)}
  if(c!==ctl)return;fit(box);render();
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
const HEART='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.500C5 15.500 2.500 12 2.500 8.300A4.800 4.800 0 0 1 12 6.500a4.800 4.800 0 0 1 9.500 1.800C21.500 12 19 15.500 12 20.500z"/></svg>';
const heart=r=>{const on=!!recs[r.k]?.saved;return`<button class="heart" data-act="save" data-k="${r.k}" aria-pressed="${on}" aria-label="${on?'Remove from saved':'Save'}: ${esc(r.name)}">${HEART}<span>${on?'Saved':'Save'}</span></button>`};
const gphoto=(p,w)=>`https://places.googleapis.com/v1/${p.name}/media?maxWidthPx=${w}&key=${enc(gkey)}`;
const seed=r=>[...r.k].reduce((a,x)=>a+x.charCodeAt(0),0),cap=t=>t&&t[0].toUpperCase()+t.slice(1);
/* real photo with a key; otherwise a labelled typical dish */
function pic(r,w=400,n=0,big){const p=gkey&&r.photos[n];if(p)return`<div class="ph"><img loading="lazy" src="${esc(gphoto(p,w))}" alt="${esc(r.name)}">${big&&p.by?`<small>Photo: ${esc(p.by)}</small>`:''}</div>`;
 const l=dishes(r);if(!l)return`<div class="ph no" aria-hidden="true">${esc(r.name[0])}</div>`;const d=l[seed(r)%l.length];return`<div class="ph"><img loading="lazy" src="${dishImg(d)}" alt="${dishName(d)}, a typical dish">${big?`<small>Typical dish, not this restaurant's photo</small>`:''}</div>`}
const order=()=>sorted(base().filter(r=>pass(r)),sort);
const kind=r=>[cap(r.cuisine.split(',')[0]),PN[r.price||0]].filter(Boolean).join(' · ')||'Restaurant';
const spot=r=>[away(r),r.area||r.city].filter(Boolean).join(' · ');
const perks=r=>[r.open===true&&'Open now',r.open===false&&'Closed now',r.bookable&&'Takes bookings',r.delivery.status==='yes'&&'Delivers',r.outdoor&&'Outdoor seating',r.veg&&'Vegetarian options'].filter(Boolean).slice(0,3).join(' · ');
function card(r,i,pick){const c=recs[r.k]||{},q=rate(r);return`<article class="c" data-c="${r.k}">${pic(r)}<span class="num">${i+1}</span><div class="t">${pick?`<p class="why">${reason(r)}</p>`:''}
<h3><button data-act="open" data-k="${r.k}">${esc(r.name)}</button>${q?`<span class="rate">${q.toFixed(1)}</span>`:''}</h3><p>${esc(kind(r))}</p><p class="mut">${esc(spot(r))}</p>${perks(r)?`<p class="mut">${esc(perks(r))}</p>`:''}${c.deal?`<p class="deal">Deal: ${esc(c.deal)}</p>`:''}${c.been&&view==='res'?'<p class="mut">You have been here</p>':''}</div>${heart(r)}</article>`}
const here=()=>/^(near you|this area)$/.test(label);
const dealBand=()=>{const w=here()?'near me':'in '+label;return`<section class="deals"><h3>Want a deal?</h3><p>Search current offers ${esc(here()?label:'in '+label)}. Check the terms with the restaurant.</p><div class="row">${[['Set menus',`${S.food} restaurant set menu deals ${w}`],['Early evening',`${S.food} restaurant early bird menu ${w}`],['Vouchers',`${S.food} restaurant vouchers ${w}`]].map(x=>link(web(x[1]),x[0])).join('')}</div></section>`};
function show(){B.classList.toggle('res',view!=='home');$('hero').hidden=$('ideas').hidden=view!=='home';$('results').hidden=view==='home';$('pill').hidden=view!=='res';$('nav').hidden=view==='home';if(view!=='res')B.classList.remove('map');B.classList.toggle('saved',view==='list');if(view==='res')mapInit();const on=view==='list'?'shortlist':B.classList.contains('map')?'map':'list';$('nav').querySelectorAll('button').forEach(b=>b.dataset.act===on?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'))}
/* every screen is a step in the browser's history, so Back always does what people expect */
const hist=(x,rep,url)=>{try{history[rep?'replaceState':'pushState']({v:view,m:B.classList.contains('map'),...x},'',url)}catch{}};
function go(v,m,url){view=v;B.classList.toggle('map',!!m);show();hist({},false,url);if(!m)scrollTo(0,0);render()}
function head(){const n=saved().length;document.querySelectorAll('[data-n]').forEach(e=>e.textContent=n||'');$('pill').firstElementChild.textContent=`${S.food||'Restaurants'} ${here()?label:'in '+label}`;$('keybtn').textContent=gkey?'Google ratings and photos are on':'Turn on Google ratings and photos';$('gcredit').hidden=!gkey;
 $('tray').hidden=view!=='res'||!n;$('tray').firstElementChild.textContent=n===1?'1 saved. Save another to compare.':n+' saved';$('tray').lastElementChild.hidden=n<2}
const saved=()=>Object.values(recs).filter(c=>c.saved);
function render(){
 head();if(view==='home')return;const list=view==='list',b=base(),sorts=Object.keys(SORT).filter(s=>s==='best'||s==='near'&&b.some(r=>dist(r)!=null)||s==='top'&&b.some(rate)||s==='cheap'&&b.some(r=>r.price));if(!sorts.includes(sort))sort='best';
 const l=order(),n=l.length,on=Object.keys(F).filter(k=>FT[k]&&F[k]),been=F.tab==='been',nb=Object.values(recs).filter(c=>c.been).length;
 $('ttl').textContent=list?'Your places':busy&&!all.length?'Finding restaurants':`${n} ${n===1?'place':'places'} ${here()?label:'in '+label}`;
 $('ctl').innerHTML=list?`<button data-act="ltab" data-k="saved" aria-pressed="${!been}">Saved (${saved().length})</button><button data-act="ltab" data-k="been" aria-pressed="${been}">Been (${nb})</button>${n?'<button data-act="share">Share</button>':''}`:b.length?`<label>Sort by <select id="sort">${sorts.map(s=>`<option value="${s}"${s===sort?' selected':''}>${SORT[s][0]}</option>`).join('')}</select></label><button data-act="filters">Filters</button>${on.map(k=>`<button class="on" data-act="flt" data-k="${k}" aria-label="Remove filter: ${FT[k][0]}">${FT[k][0]} <b aria-hidden="true">×</b></button>`).join('')}`:'';
 const vis=list?l:l.slice(0,lim),h=vis.map((r,i)=>card(r,i,!list&&!i&&sort==='best'));if(!list&&vis.length)h.splice(Math.min(5,h.length),0,dealBand());
 $('list').innerHTML=(list&&n>1&&!been?compare(l):'')+h.join('')||(busy?'<div class="sk"></div>'.repeat(6):list?`<div class="empty"><h3>${been?'No visits yet':'Nothing saved yet'}</h3><p>${been?'Open a restaurant and tap Mark as been.':'Tap Save on two or more restaurants to compare them side by side here.'}</p><button class="go" data-act="${all.length?'list':'home'}">${all.length?'Back to results':'Find restaurants'}</button></div>`:`<div class="empty"><h3>${b.length?'Nothing matches those filters':'No restaurants found'}</h3>${b.length?'':'<p>Try another kind of food or a larger area.</p>'}<button class="go" data-act="${b.length?'clear':'home'}">${b.length?'Clear filters':'Change search'}</button></div>`);
 if(busy&&all.length)$('list').insertAdjacentHTML('beforeend','<div class="sk"></div>');
 $('foot').hidden=busy||list||!(l.length>lim||view==='res'&&gkey&&next);if(!list)pins(vis)}
/* comparison: a verdict, then only what differs, grouped, with names kept in view */
function compare(l){const R=l.slice(0,6),best=(f,d)=>{const v=R.map(f).filter(x=>x!=null);if(v.length<2||new Set(v).size<2)return null;return d>0?Math.max(...v):Math.min(...v)};
 const low=t=>t.startsWith('Google')?t:t.toLowerCase(),yn=x=>x?'Yes':null,G=[['Quality and price',[['Google rating',r=>rate(r)&&rate(r).toFixed(1)+(r.ratings[0].count?` (${r.ratings[0].count.toLocaleString()} reviews)`:''),rate,1],['Price',r=>PN[r.price||0]||null,r=>r.price,-1],['Deal you saved',r=>recs[r.k]?.deal||null]]],['Getting there',[['Distance',r=>dtxt(dist(r))||null,dist,-1],['Area',r=>r.area||r.city||null]]],['Food and drink',[['Food',r=>cap(r.cuisine)||null],['Meals',r=>r.meals.join(', ')||null],['Drinks',r=>r.drinks.join(', ')||null],['Vegetarian options',r=>yn(r.veg)]]],['Good to know',[['Open now',r=>r.open==null?null:r.open?'Yes':'No'],['Takes bookings',r=>yn(r.bookable)],['Delivers',r=>({yes:'Yes',no:'No'})[r.delivery.status]||null],['Outdoor seating',r=>yn(r.outdoor)],['Your notes',r=>recs[r.k]?.notes||null]]]];
 const same=[],none=[];let rows='';for(const[g,q]of G){let x='';for(const[t,f,v,d]of q){const a=R.map(f);if(a.every(z=>!z)){if(!/^(Deal|Your)/.test(t))none.push(low(t));continue}if(new Set(a).size===1){same.push(`${low(t)} (${a[0]})`);continue}const m=v&&best(v,d);x+=`<tr class="lab"><th colspan="${R.length}" scope="colgroup"><span>${t}</span></th></tr><tr>${R.map((r,i)=>`<td${m!=null&&v(r)===m?' class="hi"':''}>${a[i]?esc(a[i]):'<span class="mut">Not listed</span>'}${m!=null&&v&&v(r)===m?' <b>Best</b>':''}</td>`).join('')}</tr>`}if(x)rows+=`<tr class="grp"><th colspan="${R.length}" scope="colgroup"><span>${g}</span></th></tr>`+x}
 const win=(f,d)=>{const m=best(f,d);const w=m==null?[]:R.filter(r=>f(r)===m);return w.length===1?w[0]:null},W=[['Closest',win(dist,-1)],['Highest rated',win(rate,1)],['Cheapest',win(r=>r.price,-1)]].filter(x=>x[1]);
 return`<section class="cmp"><h3>Side by side</h3>${W.length?`<p class="win">${W.map(([t,r])=>`${t}: <b>${esc(r.name)}</b>`).join('<br>')}</p>`:''}<div class="scroll" tabindex="0" role="region" aria-label="Comparison table"><table style="--n:${R.length}"><thead><tr>${R.map(r=>`<th scope="col"><button data-act="open" data-k="${r.k}">${esc(r.name)}</button></th>`).join('')}</tr></thead><tbody>${rows}<tr>${R.map(r=>`<td><button class="go" data-act="book" data-k="${r.k}">Book</button></td>`).join('')}</tr></tbody></table></div>
${same.length?`<p class="sm mut">Same for all: ${esc(same.join(', '))}.</p>`:''}${none.length?`<p class="sm mut">Not published for any of these: ${esc(none.join(', '))}.</p>`:''}${l.length>6?'<p class="sm mut">Showing the first six.</p>':''}</section>`}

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
 if(!dlg.open){dlg.showModal();hist({s:1})}}
const close=()=>{if(history.state?.s)history.back();else dlg.close()};
const closeNow=()=>{dlg.close();hist({},true)};
addEventListener('popstate',e=>{const x=e.state||{v:'home'};if(dlg.open)dlg.close();const v=x.v==='res'&&!all.length&&!busy?'home':x.v||'home',m=!!x.m&&v==='res';if(v===view&&m===B.classList.contains('map'))return;const was=view;view=v;B.classList.toggle('map',m);if(v!==was)F={};show();render();if(m)setTimeout(fitPins,30);if(v!==was)scrollTo(0,0)});
dlg.addEventListener('cancel',e=>{e.preventDefault();close()});dlg.addEventListener('click',e=>{if(e.target===dlg)close()});
dlg.addEventListener('close',()=>{cur=null;mini?.remove();mini=null;B.append(T);render()});
const copyRow=(l,v,h)=>`<div class="kv"><span>${l}<br><a href="${h}:${esc(h==='tel'?v.replace(/[^\d+]/g,''):v)}">${esc(v)}</a></span><button data-act="copy" data-v="${esc(v)}">Copy</button></div>`;
const fold=(t,b,open)=>`<details class="fold"${open?' open':''}><summary>${t}</summary><div>${b}</div></details>`;
const lines=a=>`<div class="lines">${a.filter(Boolean).join('')}</div>`;
function detail(k,keep){const r=find(k);if(!r)return;cur=k;const c=recs[k]||{},n=place(r),q=r.ratings[0],bd=dlg.querySelector('.body'),y=keep?bd?.scrollTop:0,op=keep?[...dlg.querySelectorAll('.fold')].map(d=>d.open):[],many=gkey&&r.photos.length>1,tel=r.phone.replace(/[^\d+]/g,'');
 const yes=[r.open===true&&'Open now',r.open===false&&'Closed now',r.bookable&&'Takes bookings',r.delivery.status==='yes'&&'Delivers',r.takeaway&&'Takeaway',r.outdoor&&'Outdoor seating',r.veg&&'Vegetarian options',r.access&&'Step-free access',r.meals.length&&cap(r.meals.join(', ')),r.drinks.length&&cap(r.drinks.join(', '))].filter(Boolean),no=[!r.price&&'price',r.delivery.status==='unknown'&&'delivery',!r.hours&&'opening times'].filter(Boolean),v=[...r.reviews].sort((a,b)=>b.stars-a.stars);
 const rv=x=>`<blockquote><b>${x.stars} of 5</b> ${esc([x.who,x.when].filter(Boolean).join(', '))}<br>${esc(x.text)}</blockquote>`;
 sheet('Restaurant',`<div class="gal${many?' many':''}">${many?r.photos.map((p,j)=>pic(r,900,j,1)).join(''):pic(r,900,0,1)}</div>
<div><h2>${esc(r.name)}</h2><p>${esc(kind(r))}</p><p class="mut">${esc(spot(r))}</p>${q?`<p style="margin-top:6px"><span class="rate">${q.score}</span> on ${esc(q.source)}${q.count?`, ${q.count.toLocaleString()} reviews`:''}</p>`:''}${r.summary?`<p style="margin-top:8px">${esc(r.summary)}</p>`:''}</div>
<div class="quick">${link(dirUrl(r),'Directions')}${tel?`<a class="btn" href="tel:${esc(tel)}">Call</a>`:''}${link(r.website,'Website')||link(mapsUrl(r),'Google Maps')}</div>
${yes.length?`<ul class="ticks">${yes.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}${no.length?`<p class="sm mut">Not published: ${no.join(', ')}. Ask the restaurant.</p>`:''}
${r.lat!=null?'<div id="mini"></div>':''}${r.address?`<p style="margin-top:8px">${esc(r.address)}</p>`:''}
<div>${fold('Reviews',(v.length?rv(v[0])+(v.length>1?rv(v.at(-1)):''):'')+lines([link(mapsUrl(r),'Google reviews','ln'),link('https://www.tripadvisor.com/Search?q='+enc(n),'Tripadvisor','ln'),link('https://guide.michelin.com/en/search?q='+enc(r.name),'Michelin Guide','ln'),link(web(n+' restaurant review blog'),'Blog reviews','ln')]),op[0]??v.length>0)}
${fold('Photos and videos',`<div id="vids"></div>${gkey?'<button data-act="vids">Show videos here</button>':''}`+lines([link('https://www.google.com/search?udm=2&q='+enc(n+' restaurant'),'Photos of this restaurant','ln'),link('https://www.youtube.com/results?search_query='+enc(n+' restaurant'),'YouTube videos','ln'),link('https://www.tiktok.com/search?q='+enc(n),'TikTok videos','ln'),...r.social.map(x=>link(x.url,x.platform,'ln'))]),op[1])}
${fold('Deals, menu and delivery',lines([link(web(n+' offers discount set menu'),'Search current offers','ln'),link(r.menu||web(n+' menu'),'Menu','ln'),link(web(n+' delivery'),'Order delivery','ln')])+`<label class="l">Found a deal? Save it here<input id="deal" maxlength="80" placeholder="Two courses for 20 before 6.30pm" value="${esc(c.deal||'')}"></label>`,op[2])}
${fold('Opening times and contact',(r.hours?`<p style="white-space:pre-line">${esc(r.hours)}</p>`:'')+(r.phone?copyRow('Phone',r.phone,'tel'):'')+(r.email?copyRow('Email',r.email,'mailto'):'')+(r.hours||r.phone||r.email?'':'<p>Nothing published.</p>')+lines([link(appleUrl(r),'Directions in Apple Maps','ln')]),op[3])}
${fold('Your visit',`<div class="row"><button data-act="been" data-k="${k}" aria-pressed="${!!c.been}">${c.been?'Been':'Mark as been'}</button><button data-act="review" data-k="${k}">Draft a Google review</button></div><label class="l">Private notes<textarea id="note">${esc(c.notes||'')}</textarea></label>`,op[4]??!!(c.been||c.notes))}</div>`,
 heart(r)+`<button class="go" data-act="book" data-k="${k}">Book a table</button>`);
 if(y)dlg.querySelector('.body').scrollTop=y;
 if(r.lat!=null&&window.L)setTimeout(()=>{const e=$('mini');if(!e||mini)return;mini=L.map(e,{zoomControl:false,scrollWheelZoom:false,dragging:!L.Browser.mobile}).setView([r.lat,r.lon],16);tiles(mini);L.marker([r.lat,r.lon],{interactive:false,icon:L.divIcon({className:'pin on',html:'Here',iconSize:[46,26]})}).addTo(mini)},60)}
const slot=()=>`<div class="three"><label class="l">Date<input id="bdate" type="date" min="${today()}" value="${S.date}"></label><label class="l">Time<input id="btime" type="time" step="900" value="${S.time}"></label><label class="l">People<select id="bppl">${ppl(S.ppl)}</select></label></div>`;
const ppl=v=>Array.from({length:12},(_,i)=>`<option${String(i+1)===v?' selected':''}>${i+1}</option>`).join('');
const options=r=>{const n=place(r),dt=`${S.date}T${S.time}`,mail=`mailto:${r.email}?subject=${enc(`Table for ${S.ppl}, ${when()}`)}&body=${enc(`Hello,\n\nCould I book a table for ${forN()} on ${when()}?\n\nThank you`)}`;
 return`${r.reserve?link(r.reserve,'Book online','btn go'):r.website?link(r.website,"Restaurant's website",'btn go'):''}
<a class="btn${r.reserve||r.website?'':' go'}" target="_blank" rel="noopener" href="${esc(`https://www.opentable.com/s?term=${enc(n)}&dateTime=${enc(dt)}&covers=${enc(S.ppl)}`)}">OpenTable<span>with your date and party</span></a>
<a class="btn" target="_blank" rel="noopener" href="${esc(web(n+' book a table TheFork Resy SevenRooms'))}">Other booking sites<span>TheFork, Resy and more</span></a>
${r.phone?`<a class="btn" href="tel:${esc(r.phone.replace(/[^\d+]/g,''))}">Call<span>${esc(r.phone)}</span></a>`:''}${r.email?`<a class="btn" href="${esc(mail)}">Email a request<span>already written for you</span></a>`:''}`};
function book(k){const r=find(k);if(!r)return;cur=k;sheet('Book '+r.name,`<h3>1. When are you going?</h3>${slot()}<h3>2. Choose how to book</h3><div class="opt" id="opts">${options(r)}</div><p class="sm mut">Your table is only booked once the restaurant or booking site confirms it.</p>`,'',1)}
function filters(){sheet('Filters',GROUPS.map(([t,ks])=>{const u=ks.filter(k=>F[k]||base().some(FT[k][1]));return u.length?`<div><h3>${t}</h3><div class="row" style="margin-top:10px">${u.map(k=>`<button data-act="flt" data-k="${k}" aria-pressed="${!!F[k]}">${FT[k][0]} (${base().filter(FT[k][1]).length})</button>`).join('')}</div></div>`:''}).join('')+'<p class="sm mut">Only details a restaurant has published can be filtered.</p>',`<button data-act="clear">Clear</button><button class="go" data-act="close">Show ${base().filter(r=>pass(r)).length} places</button>`)}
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
async function share(){const t='My saved restaurants\n\n'+order().map(r=>`${r.name}${r.area||r.city?', '+(r.area||r.city):''}\n${mapsUrl(r)}`).join('\n\n');if(navigator.share)try{return await navigator.share({title:'Saved restaurants',text:t})}catch(e){if(e.name==='AbortError')return}copy(t)}
const copy=async t=>{try{await navigator.clipboard.writeText(t);toast('Copied')}catch{toast('Press and hold the text to copy it.')}};
const A={home(){if(view==='home')return;ctl?.abort();busy=false;go('home');$('where').focus({preventScroll:true})},near,more,area(){const b=map.getBounds();box={s:b.getSouth(),n:b.getNorth(),w:b.getWest(),e:b.getEast()};if(map.getZoom()<11)return toast('Zoom in a little to search this area.');search('area')},
 list(){if(!all.length&&!busy)return A.home();if(view==='res'&&!B.classList.contains('map'))return scrollTo(0,0);if(view!=='res'){F={};sort='best'}go('res')},map(){if(!all.length)return toast('Search for restaurants first.');if(view!=='res'){F={};sort='best'}go('res',true);setTimeout(fitPins,30)},
 shortlist(){if(view==='list')return scrollTo(0,0);F={};sort='best';msg('');go('list')},ltab(k){F={tab:k};render()},
 flt(k){F[k]=!F[k];render();if(dlg.open)filters()},clear(){F={};render();if(dlg.open)filters()},filters,share,open:k=>detail(k),book,close,review,draft,key:keySheet,vids,
 save(k){const on=!recs[k]?.saved;put(k,{saved:on});if(dlg.open||!on)toast(on?'Saved':'Removed from saved');after()},been(k){const on=!recs[k]?.been;put(k,{been:on});toast(on?'Marked as been':'No longer marked as been');after()},
 copydraft(){const v=$('ro').value;v?copy(v):toast('Make a draft first.')},delkey(){gkey='';try{localStorage.removeItem(KK)}catch{}closeNow();toast('Key removed')}};
function after(){render();if(dlg.open&&cur&&$('note'))detail(cur,true)}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b)return;const a=b.dataset.act,k=b.dataset.k;if(a==='copy')return copy(b.dataset.v);if(a==='food'){$('food').value=k;return $('where').value.trim()?search():near()}
 if(a==='play'){const f=document.createElement('iframe');f.src='https://www.youtube-nocookie.com/embed/'+b.dataset.v+'?autoplay=1';f.allow='autoplay; encrypted-media; fullscreen';f.title='Video';return b.replaceWith(f)}
 const root=b.closest('#dlg,#peek,#list,#ctl')?.id;A[a](k);if(root&&!b.isConnected)document.querySelector(`#${root} [data-act="${a}"]${k?`[data-k="${k}"]`:''}`)?.focus({preventScroll:true})});
dlg.addEventListener('change',e=>{const i=e.target.id,v=e.target.value;if(i==='note'&&cur)put(cur,{notes:v});if(i==='deal'&&cur)put(cur,{deal:v.trim()});if(i==='ro'&&cur)put(cur,{draft:v});if(['bdate','btime','bppl'].includes(i)&&v){S[{bdate:'date',btime:'time',bppl:'ppl'}[i]]=v;save();$('opts').innerHTML=options(find(cur))}});
dlg.addEventListener('submit',e=>{e.preventDefault();const v=$('gkey')?.value.trim();if(!v)return;gkey=v;try{localStorage.setItem(KK,v)}catch{}closeNow();if(view==='res'&&S.where){$('where').value=S.where;search()}toast('Key saved in this browser')});
$('form').addEventListener('submit',e=>{e.preventDefault();$('where').value.trim()?search():near()});
$('ctl').addEventListener('change',e=>{if(e.target.id==='sort'){sort=e.target.value;render();$('sort').focus()}});
$('list').addEventListener('pointerover',e=>{const c=e.target.closest('.c');if(c&&e.pointerType==='mouse')hi(c.dataset.c)});

/* ---------- start ---------- */
for(const k in recs){const r=clean(recs[k]?.r);if(r)recs[k].r=r;else delete recs[k]}
if(!S.date||S.date<today())S.date=today();
$('where').value=S.where;$('foods').innerHTML=FOOD.map(f=>`<option>${f[0]}</option>`).join('')+'<option>Halal</option>';
$('tiles').innerHTML=FOOD.slice(0,14).map(f=>`<button data-act="food" data-k="${f[0]}"><img loading="lazy" src="${dishImg(f[2].split(',')[0])}" alt=""><span>${f[0]}</span></button>`).join('');
hist({},true);render();const u=new URLSearchParams(location.search);if(u.get('where')){$('where').value=u.get('where');$('food').value=u.get('food')||'';search()}
