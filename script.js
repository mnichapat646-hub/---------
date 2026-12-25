
'use strict';
const $=id=>document.getElementById(id), canvas=$('wheel'), ctx=canvas.getContext('2d'), C=450, R=434, TAU=2*Math.PI; let palette=['#10688e','#56c596','#14527e','#7de5d8','#138aa7','#b1f4d2','#1d4268','#39c8dc'];
const key='lucky-spin-state-v1', DEFAULT_PRIZE='Xiaomi Smart Band 10';let state={text:'',history:[],remove:false,prize:''}, storageOK=true;
try{const data=JSON.parse(localStorage.getItem(key)||'null');if(data&&typeof data.text==='string'&&Array.isArray(data.history)){state={text:data.text,history:data.history.filter(x=>x&&typeof x.name==='string'&&typeof x.time==='number'),remove:!!data.remove,prize:typeof data.prize==='string'?data.prize:''}}}catch{storageOK=false}
let names=[],angle=0,spinning=false,winner=null,noticeTimer,confettiRun=0,listing=[];
$('names').value=state.text;$('remove').checked=state.remove;$('prize').value=state.prize;
// Festival presets change decoration, wheel colors and reveal, never the selected result.
const CLASSIC_PALETTE=['#10688e','#56c596','#14527e','#7de5d8','#138aa7','#b1f4d2','#1d4268','#39c8dc'];
const THEMES={
 classic:{title:'SPIN TO WIN',primary:'#56c596',secondary:'#56c6ee',page:'#060b15',surface:'#101b2b',stage:'#0a1525',palette:CLASSIC_PALETTE,glyphs:['✦','·']},
 newyear:{title:'Happy New Year',primary:'#56c596',secondary:'#56c6ee',page:'#060b15',surface:'#101b2b',stage:'#0a1525',palette:CLASSIC_PALETTE,glyphs:['🎉','✨','🎊','🥂','🎆']},
 christmas:{title:'Merry Christmas',primary:'#56c596',secondary:'#56c6ee',page:'#060b15',surface:'#101b2b',stage:'#0a1525',palette:CLASSIC_PALETTE,glyphs:['🎄','❄️','🎅','🎁','⛄']},
 songkran:{title:'สุขสันต์วันสงกรานต์',primary:'#56c596',secondary:'#56c6ee',page:'#060b15',surface:'#101b2b',stage:'#0a1525',palette:CLASSIC_PALETTE,glyphs:['💦','🌸','💧','🌼','🫧']},
 lunar:{title:'Happy Chinese New Year',primary:'#56c596',secondary:'#56c6ee',page:'#060b15',surface:'#101b2b',stage:'#0a1525',palette:CLASSIC_PALETTE,glyphs:['🧧','🏮','🐉','🎆','✨']},
 halloween:{title:'Happy Halloween',primary:'#56c596',secondary:'#56c6ee',page:'#060b15',surface:'#101b2b',stage:'#0a1525',palette:CLASSIC_PALETTE,glyphs:['🎃','👻','🦇','🕷️','🍬']},
 valentine:{title:'Happy Valentine’s Day',primary:'#56c596',secondary:'#56c6ee',page:'#060b15',surface:'#101b2b',stage:'#0a1525',palette:CLASSIC_PALETTE,glyphs:['❤️','💖','💕','🌹','💌']}
};
const settingsKey='lucky-spin-event-settings-v2';
const DEFAULT_SETTINGS=()=>({festival:false,theme:'newyear',name:'',primary:'#10688e',secondary:'#56c596',color3:'#14527e',color4:'#7de5d8',sound:true,touch:null});
let settings=DEFAULT_SETTINGS(),activeTheme=THEMES.classic,sceneRefresh=null;
const isHex=v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v);
function rgb(hex){const n=parseInt(hex.slice(1),16);return [(n>>16)&255,(n>>8)&255,n&255]}
function toHex(values){return '#'+values.map(n=>Math.round(Math.min(255,Math.max(0,n))).toString(16).padStart(2,'0')).join('')}
function mixColor(a,b,t){const v=rgb(a),w=rgb(b);return toHex(v.map((n,i)=>n*(1-t)+w[i]*t))}
function luminance(hex){const q=rgb(hex).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4});return .2126*q[0]+.7152*q[1]+.0722*q[2]}
function lightAccent(hex){let c=hex;for(let i=0;i<6&&luminance(c)<.32;i++)c=mixColor(c,'#ffffff',.19);return c}
function textOn(hex){return luminance(hex)>.19?'#07111c':'#ffffff'}
function customTheme(){
 return {title:'SPECIAL EVENT',primary:'#56c596',secondary:'#56c6ee',page:'#060b15',surface:'#101b2b',stage:'#0a1525',palette:CLASSIC_PALETTE,glyphs:['✨','🎉','⭐','🎊','💫']};
}
try{
 const d=JSON.parse(localStorage.getItem(settingsKey)||'null');
 if(d&&typeof d==='object'){
 settings.festival=false;settings.theme=(d.theme==='custom'||Object.prototype.hasOwnProperty.call(THEMES,d.theme)&&d.theme!=='classic')?d.theme:'newyear';
 settings.name=typeof d.name==='string'?d.name.slice(0,80):'';if(isHex(d.primary))settings.primary=d.primary;if(isHex(d.secondary))settings.secondary=d.secondary;if(isHex(d.color3))settings.color3=d.color3;if(isHex(d.color4))settings.color4=d.color4;
 settings.sound=d.sound!==false;settings.touch=typeof d.touch==='boolean'?d.touch:null;
 }
}catch{}
function persistSettings(){try{localStorage.setItem(settingsKey,JSON.stringify(settings))}catch{}}
function chooseTheme(t,p,q,r,s){return t==='custom'?customTheme(p,q,r,s):(THEMES[t]||THEMES.newyear)}
function autoTouch(){return matchMedia('(pointer:coarse)').matches||((navigator.maxTouchPoints||0)>0&&matchMedia('(max-width:1100px)').matches)}
function touchEnabled(){return settings.touch===null?autoTouch():settings.touch}
function eventLabel(theme=activeTheme){return settings.name.trim()||theme.title}
function applySettings(redraw=true){
 activeTheme=THEMES.classic;
 palette=activeTheme.palette;
 const root=document.documentElement.style,t=activeTheme;
 for(const [key,val] of Object.entries({'--page':t.page,'--surface':t.surface,'--surface-2':mixColor(t.surface,t.page,.4),'--stage':t.stage,'--accent':t.primary,'--accent2':t.secondary,'--accent-rgb':rgb(t.primary).join(','),'--accent2-rgb':rgb(t.secondary).join(','),'--accent-ink':'#071119'}))root.setProperty(key,val);
 document.body.dataset.festival='false';document.body.dataset.theme='classic';
 document.body.dataset.touch=String(touchEnabled());$('touchToggle').setAttribute('aria-pressed',String(touchEnabled()));
 $('touchText').textContent=touchEnabled()?'จอสัมผัส: เปิด':'จอสัมผัส';$('soundToggle').setAttribute('aria-pressed',String(settings.sound));$('soundText').textContent=settings.sound?'เสียง: เปิด':'เสียง: ปิด';
 $('eventTitle').textContent='SPIN TO WIN';if($('festivalButtonText'))$('festivalButtonText').textContent='';
 if($('winnerEvent')){$('winnerEvent').textContent='';$('winnerEvent').hidden=true;}
 if(redraw&&!spinning)drawWheel(0);if(sceneRefresh)sceneRefresh();
 if(typeof updateFestivalDecor==='function')if(document.readyState==='loading'){document.addEventListener('DOMContentLoaded',updateFestivalDecor)}else{updateFestivalDecor();}
}
function setThemeDraft(){
 const enabled=$('festivalEnabled').checked,selected=document.querySelector('input[name="festivalTheme"]:checked');
 const theme=selected?selected.value:'newyear',t=chooseTheme(theme);
 $('festivalFields').disabled=!enabled;if($('customColors'))$('customColors').hidden=true;
 $('eventName').placeholder=t.title;
 $('previewEvent').textContent=$('eventName').value.trim()||t.title;
 $('themePreview').style.background='linear-gradient(120deg,'+t.stage+','+t.surface+')';$('themePreview').style.borderColor=t.primary;
 $('previewSwatches').replaceChildren(...[t.primary,t.secondary,t.palette[0],t.palette[5]].map(color=>{const span=document.createElement('span');span.style.background=color;return span}));
}
function openFestival(){
 if(spinning||!$('overlay').hidden||!$('confirmOverlay').hidden)return;
 $('festivalEnabled').checked=settings.festival;$('eventName').value=settings.name;if($('customPrimary'))$('customPrimary').value=settings.primary;
 const radio=document.querySelector('input[name="festivalTheme"][value="'+settings.theme+'"]');if(radio)radio.checked=true;
 setThemeDraft();$('festivalOverlay').hidden=false;document.body.classList.add('settings-open');$('festivalEnabled').focus({preventScroll:true});
}
function closeFestival(){
 $('festivalOverlay').hidden=true;document.body.classList.remove('settings-open');$('festivalOpen').focus({preventScroll:true});
}
if($('festivalOpen'))$('festivalOpen').onclick=openFestival;if($('festivalClose'))$('festivalClose').onclick=closeFestival;if($('festivalCancel'))$('festivalCancel').onclick=closeFestival;
if($('festivalOverlay'))$('festivalOverlay').onclick=e=>{if(e.target===$('festivalOverlay'))closeFestival()};
/* festival inputs removed */
if($('themeGrid'))$('themeGrid').addEventListener('change',setThemeDraft);
if($('festivalApply'))$('festivalApply').onclick=()=>{
 const selected=document.querySelector('input[name="festivalTheme"]:checked');
 settings.festival=false;settings.theme=selected?selected.value:'newyear';settings.name=$('eventName').value.trim().slice(0,80);
 settings.primary=isHex($('customPrimary').value)?$('customPrimary').value:'#56c596';settings.secondary=isHex($('customSecondary').value)?$('customSecondary').value:'#50a7ef';
 persistSettings();applySettings();closeFestival();notify(settings.festival?'เปิดธีม: '+eventLabel():'กลับสู่ธีม ThinkPOS แล้ว');
};
$('touchToggle').onclick=()=>{settings.touch=!touchEnabled();persistSettings();applySettings(false);notify(touchEnabled()?'เปิดโหมดจอสัมผัสแล้ว':'ปิดโหมดจอสัมผัสแล้ว')};
window.addEventListener('resize',()=>{if(settings.touch===null){document.body.dataset.touch=String(touchEnabled());$('touchToggle').setAttribute('aria-pressed',String(touchEnabled()));$('touchText').textContent=touchEnabled()?'จอสัมผัส: เปิด':'จอสัมผัส'}});

// Play the two prerecorded sound effects; AudioContext is unlocked by a real tap/click.
const audioData=window.LUCKY_AUDIO||{};
let audioCtx=null,audioBuffers={},audioReady=null,audioResume=Promise.resolve(),activeAudioSource=null,activeHtmlAudio=null,audioEpoch=0;
function audioBytes(uri){const b=atob(uri.slice(uri.indexOf(',')+1)),v=new Uint8Array(b.length);for(let i=0;i<b.length;i++)v[i]=b.charCodeAt(i);return v.buffer}
function unlockAudio(){
 if(!settings.sound)return;
 const Ctor=window.AudioContext||window.webkitAudioContext;
 if(!Ctor)return;
 try{
  if(!audioCtx){
   audioCtx=new Ctor();
   const decode=kind=>new Promise((resolve,reject)=>{
    if(!audioData[kind])return reject(new Error('No sound effect'));
    try{const result=audioCtx.decodeAudioData(audioBytes(audioData[kind]),resolve,reject);if(result&&typeof result.then==='function')result.then(resolve,reject)}catch(e){reject(e)}
   }).then(buffer=>{audioBuffers[kind]=buffer}).catch(()=>{});
   audioReady=Promise.all(['spin','winner'].map(decode));
  }
  if(audioCtx.state==='suspended'||audioCtx.state==='interrupted')audioResume=audioCtx.resume().catch(()=>{});
 }catch{}
}
function stopAudio(){
 audioEpoch++;
 if(activeAudioSource){try{activeAudioSource.stop()}catch{}activeAudioSource=null}
 if(activeHtmlAudio){activeHtmlAudio.pause();activeHtmlAudio=null}
}
function startHtmlAudio(kind,epoch){
 if(!settings.sound||epoch!==audioEpoch||!audioData[kind])return;
 try{const el=new Audio(audioData[kind]);activeHtmlAudio=el;el.volume=.88;el.play().catch(()=>{})}catch{}
}
function playEffect(kind){
 stopAudio();if(!settings.sound||!audioData[kind])return;
 const epoch=audioEpoch,began=performance.now();
 const start=()=>{
  if(epoch!==audioEpoch||!settings.sound)return;
  const buffer=audioBuffers[kind];
  if(!buffer||!audioCtx||audioCtx.state!=='running'){startHtmlAudio(kind,epoch);return}
  try{const src=audioCtx.createBufferSource(),gain=audioCtx.createGain();src.buffer=buffer;gain.gain.value=.88;src.connect(gain);gain.connect(audioCtx.destination);activeAudioSource=src;
   const offset=kind==='spin'?Math.min((performance.now()-began)/1000,buffer.duration):0;if(offset<buffer.duration)src.start(0,offset)
  }catch{startHtmlAudio(kind,epoch)}
 };
 if(audioCtx&&audioReady)Promise.all([audioReady,audioResume]).then(start).catch(()=>startHtmlAudio(kind,epoch));else startHtmlAudio(kind,epoch);
}
$('soundToggle').onclick=()=>{settings.sound=!settings.sound;if(settings.sound)unlockAudio();else stopAudio();persistSettings();applySettings(false);notify(settings.sound?'เปิดเสียงเอฟเฟกต์แล้ว':'ปิดเสียงเอฟเฟกต์แล้ว')};

function save(){state.text=$('names').value;state.remove=$('remove').checked;state.prize=$('prize').value;try{localStorage.setItem(key,JSON.stringify(state));storageOK=true}catch{storageOK=false;document.querySelector('.footnote').textContent='ทุกบรรทัดมีโอกาสเท่ากัน • ไม่สามารถบันทึกลงเบราว์เซอร์ได้ โปรดดาวน์โหลดผลไว้'}}
function notify(msg){$('notice').textContent=msg;$('notice').hidden=false;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('notice').hidden=true,3200)}
function parse(str){return str.split(/\r?\n/).map(x=>x.trim()).filter(Boolean)}
function fitLabel(text,max){if(ctx.measureText(text).width<=max)return text;let chars=Array.from(text),lo=0,hi=chars.length;while(lo<hi){let mid=Math.ceil((lo+hi)/2);if(ctx.measureText(chars.slice(0,mid).join('')+'…').width<=max)lo=mid;else hi=mid-1}return chars.slice(0,lo).join('')+'…'}
function drawWheel(rotation=0){
  const entries=names.length?names:Array.from({length:8},()=>''), n=entries.length, step=TAU/n;
  ctx.clearRect(0,0,900,900);ctx.save();ctx.translate(C,C);ctx.rotate(rotation-Math.PI/2);
  for(let i=0;i<n;i++){const a=i*step,b=a+step;ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,R,a,b);ctx.closePath();ctx.fillStyle=palette[i%palette.length];ctx.fill();if(n<=200){ctx.strokeStyle='#d4fcff63';ctx.lineWidth=n>70?.8:2;ctx.stroke()}
    if(n<=75&&entries[i]){let size=Math.min(40,Math.max(12,(TAU*(R-160)/n)*.73));ctx.save();ctx.rotate(a+step/2);ctx.font='700 '+size+'px "Noto Sans Thai", "Noto Sans", Tahoma, sans-serif';ctx.textAlign='right';ctx.textBaseline='middle';ctx.fillStyle=settings.festival?textOn(palette[i%palette.length]):([1,3,5,7].includes(i%8)?'#082e42':'#ffffff');let label=fitLabel(entries[i],R-188);ctx.fillText(label,R-22,0);ctx.restore()}
    else if(!names.length){ctx.save();ctx.rotate(a+step/2);ctx.font='700 42px "Noto Sans Thai", "Noto Sans", Tahoma, sans-serif';ctx.fillStyle='#ffffff5f';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('✦',R-115,0);ctx.restore()}
  }
  ctx.restore();const edge=ctx.createLinearGradient(0,0,900,900);if(settings.festival){edge.addColorStop(0,'#f4fcff');edge.addColorStop(.32,activeTheme.secondary);edge.addColorStop(.7,activeTheme.primary);edge.addColorStop(1,mixColor(activeTheme.secondary,'#152438',.36));}else{edge.addColorStop(0,'#ddffff');edge.addColorStop(.35,'#2294bd');edge.addColorStop(.7,'#b6ffde');edge.addColorStop(1,'#0e719b');}ctx.beginPath();ctx.arc(C,C,R-1,0,TAU);ctx.strokeStyle=edge;ctx.lineWidth=22;ctx.stroke();ctx.beginPath();ctx.arc(C,C,R-16,0,TAU);ctx.strokeStyle=settings.festival?'rgba(240,250,255,.65)':'#c7ffffa0';ctx.lineWidth=2;ctx.stroke();
  for(let i=0;i<40;i++){const a=i*TAU/40;ctx.beginPath();ctx.arc(C+Math.cos(a)*(R+1),C+Math.sin(a)*(R+1),3.5,0,TAU);ctx.fillStyle=settings.festival?'#f4fcff':'#dbffff';ctx.fill()}
}
function update(){
  names=parse($('names').value);angle=0;canvas.style.transform='rotate(0rad)';$('count').textContent=names.length.toLocaleString('th-TH')+' รายชื่อ';
  const dup=names.length-new Set(names).size;$('dup').hidden=!dup;$('dup').textContent=dup?'มีรายชื่อซ้ำ '+dup+' รายการ — แต่ละบรรทัดนับเป็นหนึ่งสิทธิ์':'';
  $('spin').disabled=!names.length||spinning;$('hub').disabled=!names.length||spinning;canvas.setAttribute('aria-disabled',String(!names.length||spinning));$('liveLabel').textContent='สถานะ';$('liveName').textContent=names.length?'พร้อมลุ้น · '+names.length.toLocaleString('th-TH')+' รายชื่อ':'รอรายชื่อผู้ร่วมลุ้น';$('progress').style.width='0%';$('stage').classList.toggle('ready',names.length>0);$('hint').textContent=names.length>75?'มีรายชื่อ '+names.length.toLocaleString('th-TH')+' รายการ • วงล้อซ่อนชื่อเพื่อให้อ่านผลได้ชัดเจน':'';drawWheel(angle);save();
}
function randomInt(n){const limit=4294967296-(4294967296%n),a=new Uint32Array(1);do{crypto.getRandomValues(a)}while(a[0]>=limit);return a[0]%n}
function renderHistory(){const h=$('history');h.replaceChildren();$('historyCount').textContent=state.history.length+' รอบ';$('reset').disabled=spinning||!state.history.length;$('export').disabled=!state.history.length;
 if(!state.history.length){const el=document.createElement('div');el.className='empty';el.textContent='ยังไม่มีผู้โชคดี';h.append(el);return}
 const frag=document.createDocumentFragment();for(let i=state.history.length-1;i>=Math.max(0,state.history.length-300);i--){const rec=state.history[i],row=document.createElement('div');row.className='history-item';const rank=document.createElement('span');rank.className='rank';rank.textContent=i+1;const nm=document.createElement('strong');nm.textContent=rec.name;const tm=document.createElement('time');tm.textContent=new Date(rec.time).toLocaleTimeString('th-TH',{hour:'2-digit',minute:'2-digit'});const info=document.createElement('div');info.className='result-info';info.append(nm);if(rec.prize){const pr=document.createElement('small');pr.textContent=rec.prize;info.append(pr)}row.append(rank,info,tm);frag.append(row)}h.append(frag);
 if(state.history.length>300){const p=document.createElement('p');p.className='label';p.textContent='แสดง 300 รอบล่าสุด ดาวน์โหลดผลเพื่อดูทั้งหมด';h.append(p)}
}
function lock(on){spinning=on;if(on){window.scrollTo({top:0,left:0,behavior:'auto'});$('stage').scrollTop=0;document.body.classList.add('spinning-mode');requestAnimationFrame(()=>$('stage').scrollTop=0);}$('resetAll').disabled=on;for(const id of ['names','import','shuffle','sample','clear','remove','file','prize','touchToggle','soundToggle'])if($(id))$(id).disabled=on;$('spin').disabled=on||!names.length;$('hub').disabled=on||!names.length;canvas.setAttribute('aria-disabled',String(on||!names.length));$('stage').classList.toggle('spinning',on);$('reset').disabled=on||!state.history.length;}
function spin(){
 if(spinning||!names.length||!$('overlay').hidden||!$('confirmOverlay').hidden||(!$('festivalOverlay')||!$('festivalOverlay').hidden?false:false))return;
 unlockAudio();
 lock(true);listing=names.slice();const idx=randomInt(listing.length),step=TAU/listing.length;const target=-(idx+.5)*step;const start=angle,end=start+((target-start)%TAU+TAU)%TAU+TAU*8;const duration=6500;playEffect('spin');const t0=performance.now();$('spinText').textContent='กำลังลุ้นรางวัล…';$('hint').textContent='วงล้อกำลังหมุน รอลุ้นผู้โชคดี!';$('liveLabel').textContent='กำลังลุ้น';
 function frame(t){const p=Math.min(1,(t-t0)/duration);const ease=p*p*p*(p*(p*6-15)+10);angle=start+(end-start)*ease;canvas.style.transform='rotate('+angle+'rad)';const selected=Math.floor((((-angle%TAU)+TAU)%TAU)/step)%listing.length;$('liveName').textContent=listing[selected];$('progress').style.width=(p*100)+'%';if(p<1)requestAnimationFrame(frame);else finish(idx)}
 requestAnimationFrame(frame);
}
function finish(idx){winner={name:listing[idx],index:idx,removed:false};const prize=$('prize').value.trim()||DEFAULT_PRIZE;state.history.push({name:winner.name,time:Date.now(),prize});const auto=$('remove').checked;
 if(auto){const remain=listing.slice();remain.splice(idx,1);$('names').value=remain.join('\n');winner.removed=true;names=remain;save();$('count').textContent=names.length.toLocaleString('th-TH')+' รายชื่อ'}
 save();lock(false);renderHistory();$('spinText').textContent='หมุน ลุ้นรางวัล!';$('hint').textContent='ได้ผู้โชคดีแล้ว!';$('liveLabel').textContent='ผู้โชคดี';$('liveName').textContent=winner.name;$('winnerPrize').textContent='รับรางวัล: '+prize;const featured=/smart\s*band\s*10/i.test(prize);$('productStage').hidden=!featured;$('genericTrophy').hidden=featured;$('winnerModal').classList.toggle('no-product',!featured);$('winnerName').textContent=winner.name;$('winnerSub').textContent='ผู้โชคดีรอบที่ '+state.history.length+(auto?' • นำชื่อออกจากวงล้อแล้ว':'');$('manualRemove').hidden=auto;$('again').textContent=names.length?'หมุนรอบถัดไป':'เสร็จสิ้น';$('overlay').hidden=false;$('again').focus({preventScroll:true});playEffect('winner');celebrate();
}
function closeWinner(){if($('overlay').hidden)return;stopAudio();$('overlay').hidden=true;document.body.classList.remove('spinning-mode');confettiRun++;$('confetti').hidden=true;update();$('spin').focus()}
function removeWinner(){if(!winner||winner.removed)return;let list=parse($('names').value);let i=winner.index;if(list[i]!==winner.name)i=list.indexOf(winner.name);if(i>=0){list.splice(i,1);$('names').value=list.join('\n');winner.removed=true;update();notify('นำชื่อผู้ชนะออกแล้ว')}closeWinner()}
function celebrate(){if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;const cv=$('confetti'),c=cv.getContext('2d'),run=++confettiRun;cv.width=innerWidth;cv.height=innerHeight;cv.hidden=false;const pieces=Array.from({length:110},()=>({x:Math.random()*cv.width,y:-Math.random()*cv.height*.6,vy:2+Math.random()*5,vx:(Math.random()-.5)*3,r:Math.random()*7+3,a:Math.random()*6,spin:(Math.random()-.5)*.23,color:palette[Math.floor(Math.random()*palette.length)]}));const start=performance.now();function f(t){if(run!==confettiRun)return;c.clearRect(0,0,cv.width,cv.height);for(const p of pieces){p.x+=p.vx;p.y+=p.vy;p.a+=p.spin;c.save();c.translate(p.x,p.y);c.rotate(p.a);c.fillStyle=p.color;c.fillRect(-p.r,-p.r/2,p.r*2,p.r);c.restore()}if(t-start<4200)requestAnimationFrame(f);else cv.hidden=true}requestAnimationFrame(f)}
$('names').addEventListener('input',update);$('prize').addEventListener('input',save);$('hub').onclick=spin;$('remove').addEventListener('change',save);$('spin').onclick=spin;canvas.addEventListener('click',spin);canvas.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();spin()}});let confirmAction=null,confirmOrigin=null;
function askConfirm(title,detail,yesLabel,action,origin){if(spinning||!$('overlay').hidden||(!$('festivalOverlay')||!$('festivalOverlay').hidden?false:false))return;confirmAction=action;confirmOrigin=origin||document.activeElement;$('confirmTitle').textContent=title;$('confirmDetail').textContent=detail;$('confirmYes').textContent=yesLabel;$('confirmOverlay').hidden=false;$('confirmNo').focus()}
function dismissConfirm(){if($('confirmOverlay').hidden)return;$('confirmOverlay').hidden=true;confirmAction=null;const target=confirmOrigin;confirmOrigin=null;if(target&&typeof target.focus==='function')target.focus()}
$('confirmNo').onclick=dismissConfirm;$('confirmClose').onclick=dismissConfirm;$('confirmOverlay').onclick=e=>{if(e.target===$('confirmOverlay'))dismissConfirm()};$('confirmYes').onclick=()=>{const action=confirmAction;dismissConfirm();if(action)action()};
function completeReset(){if(spinning)return;stopAudio();settings=DEFAULT_SETTINGS();persistSettings();applySettings(false);document.body.classList.remove('spinning-mode');state={text:'',history:[],remove:false,prize:''};winner=null;listing=[];angle=0;confettiRun++;$('confetti').hidden=true;$('overlay').hidden=true;$('names').value='';$('prize').value='';$('remove').checked=false;$('file').value='';try{localStorage.removeItem(key)}catch(e){}update();renderHistory();notify('ล้างระบบเรียบร้อย พร้อมเริ่มกิจกรรมใหม่')}
$('resetAll').onclick=()=>askConfirm('ล้างระบบทั้งหมด?', 'จะลบรายชื่อ '+names.length.toLocaleString('th-TH')+' รายการ ผลผู้โชคดี '+state.history.length.toLocaleString('th-TH')+' รอบ ชื่อรางวัล และคืนค่าการตั้งค่าเริ่มต้นบนเบราว์เซอร์นี้', 'ล้างทั้งหมด',completeReset,$('resetAll'));
function loadSample(){$('names').value=['คุณเอ','คุณบี','คุณซี','คุณดี','คุณอี','คุณเอฟ','คุณจี','คุณเอช'].join('\n');update();notify('เพิ่มรายชื่อตัวอย่างแล้ว')}
$('sample').onclick=()=>{if(names.length)askConfirm('แทนที่รายชื่อ?', 'รายชื่อปัจจุบันจะถูกแทนที่ด้วยรายชื่อตัวอย่าง ผลผู้โชคดีเดิมจะยังอยู่', 'ใช้ตัวอย่าง',loadSample,$('sample'));else loadSample()};
$('clear').onclick=()=>{if(names.length)askConfirm('ล้างรายชื่อทั้งหมด?', 'จะลบรายชื่อผู้ร่วมจับฉลาก '+names.length.toLocaleString('th-TH')+' รายการ แต่เก็บผลผู้โชคดีและชื่อรางวัลไว้', 'ล้างรายชื่อ',()=>{$('names').value='';update();notify('ล้างรายชื่อแล้ว')},$('clear'));else notify('ยังไม่มีรายชื่อให้ล้าง')};
$('shuffle').onclick=()=>{const arr=names.slice();for(let i=arr.length-1;i>0;i--){const j=randomInt(i+1);[arr[i],arr[j]]=[arr[j],arr[i]]}$('names').value=arr.join('\n');update();if(arr.length)notify('สลับรายชื่อแล้ว')};
$('import').onclick=()=>$('file').click();$('file').addEventListener('change',async e=>{const file=e.target.files[0];if(!file)return;try{const data=(await file.text()).replace(/^\uFEFF/,'');if(spinning)return;const list=data.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);$('names').value=[...names,...list].join('\n');update();notify('นำเข้า '+list.length+' รายชื่อแล้ว')}catch{notify('ไม่สามารถอ่านไฟล์ได้')}e.target.value=''});
$('reset').onclick=()=>{if(!spinning&&state.history.length)askConfirm('ล้างผลผู้โชคดี?', 'จะลบผลการจับฉลาก '+state.history.length+' รอบ โดยเก็บรายชื่อและรางวัลปัจจุบันไว้', 'ล้างผล',()=>{state.history=[];save();renderHistory();notify('ล้างผลการจับฉลากแล้ว')},$('reset'))};
$('export').onclick=()=>{const csv='\uFEFF'+['รอบ,ชื่อผู้โชคดี,รางวัล,วันเวลา',...state.history.map((item,i)=>{let n=item.name;if(/^[=+\-@]/.test(n))n="'"+n;let pr=String(item.prize||'');if(/^[=+\-@]/.test(pr))pr="'"+pr;return (i+1)+',"'+n.replaceAll('"','""')+'","'+pr.replaceAll('"','""')+'","'+new Date(item.time).toLocaleString('th-TH')+'"'})].join('\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));a.download='lucky-spin-results.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
$('close').onclick=closeWinner;$('again').onclick=()=>{closeWinner();if(names.length)spin()};$('manualRemove').onclick=removeWinner;$('present').onclick=async()=>{const active=document.body.classList.toggle('presentation');$('presentText').textContent=active?'ออกจากเต็มจอ':'โหมดเต็มจอ';try{if(active&&!document.fullscreenElement)await document.documentElement.requestFullscreen();else if(!active&&document.fullscreenElement)await document.exitFullscreen()}catch{}};document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement){document.body.classList.remove('presentation');$('presentText').textContent='โหมดเต็มจอ'}});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&(!$('festivalOverlay')||!$('festivalOverlay').hidden?false:false))closeFestival();else if(e.key==='Escape'&&!$('confirmOverlay').hidden)dismissConfirm();else if(e.key==='Escape'&&!$('overlay').hidden)closeWinner();else if(e.key==='Escape'&&document.body.classList.contains('presentation')){document.body.classList.remove('presentation');$('presentText').textContent='โหมดเต็มจอ'}else if(e.code==='Space'&&e.target===document.body&&$('overlay').hidden&&$('confirmOverlay').hidden&&$('festivalOverlay').hidden){e.preventDefault();spin()}});
// Continuous low-contrast ribbon waves, digital grid and floating light particles.
function startTechScene(){
 const cv=$('techScene');if(!cv||typeof cv.getBoundingClientRect!=='function')return;const c=cv.getContext('2d',{alpha:true});if(!c)return;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let w=0,h=0,ratio=1,last=0,initialTime=performance.now();
 const particles=Array.from({length:65},(_,i)=>({x:((i*73.137+11)%100)/100,y:((i*37.61+5)%100)/100,size:.6+(i%5)*.29,speed:10+(i%7)*4,phase:i*.89}));
 function resize(){const r=cv.getBoundingClientRect();ratio=Math.min(window.devicePixelRatio||1,1.25);w=Math.max(1,r.width);h=Math.max(1,r.height);const pw=Math.round(w*ratio),ph=Math.round(h*ratio);if(cv.width!==pw||cv.height!==ph){cv.width=pw;cv.height=ph}}
 resize();window.addEventListener('resize',resize,{passive:true});
 function draw(t){
  c.setTransform(ratio,0,0,ratio,0,0);c.clearRect(0,0,w,h);
  const time=(t-initialTime)/1000;const themed=settings.festival,ac=themed?rgb(activeTheme.primary).join(','):'91,246,206',ac2=themed?rgb(activeTheme.secondary).join(','):'73,215,255';const horizon=h*.72,vanish=w*.5;
  // Perspective floor
  const floor=c.createLinearGradient(0,horizon,0,h);floor.addColorStop(0,themed?'rgba('+ac2+',0)':'rgba(24,197,232,0)');floor.addColorStop(.5,themed?'rgba('+ac2+',.095)':'rgba(20,145,187,.095)');floor.addColorStop(1,themed?'rgba('+ac2+',.02)':'rgba(16,141,176,.02)');c.fillStyle=floor;c.fillRect(0,horizon,w,h-horizon);
  c.strokeStyle=themed?'rgba('+ac2+',.14)':'rgba(95,222,244,.14)';c.lineWidth=.65;c.beginPath();
  for(let i=-13;i<=13;i++){c.moveTo(vanish+i*9,horizon);c.lineTo(vanish+i*w/7,h)}
  for(let j=1;j<=15;j++){let p=Math.pow(j/15,2.4),y=horizon+(h-horizon)*p;c.moveTo(0,y);c.lineTo(w,y)}c.stroke();
  // Smooth luminous strands. Each path is coherent across time, not randomly regenerated.
  for(let ribbon=0;ribbon<2;ribbon++){
   const base=ribbon===0?h*.19:h*.78,amp=Math.min(w*.075,h*.11),phase=time*(ribbon===0?.52:-.4)+ribbon*2.1;
   for(let k=0;k<24;k++){
    const offset=(k-11.5)/11.5;const opacity=.022+(1-Math.abs(offset))*.027;
    c.beginPath();c.strokeStyle=ribbon===0?'rgba('+ac2+','+opacity+')':'rgba('+ac+','+opacity+')';c.lineWidth=1;
    for(let x=-10;x<w+14;x+=Math.max(5,w/120)){let u=x/w,osc=Math.sin(u*7.6+phase),morph=Math.cos(u*5.4-phase*.65);let y=base+osc*amp+offset*amp*.58*Math.sin(u*4.8-phase*.5)+morph*amp*.24;if(x===-10)c.moveTo(x,y);else c.lineTo(x,y)}c.stroke()
   }
   c.beginPath();c.strokeStyle=ribbon===0?(themed?'rgba('+ac2+',.29)':'rgba(111,225,255,.29)'):(themed?'rgba('+ac+',.27)':'rgba(103,245,210,.27)');c.lineWidth=1.25;
   for(let x=-10;x<w+14;x+=Math.max(5,w/120)){const u=x/w,y=base+Math.sin(u*7.6+phase)*amp+Math.cos(u*5.4-phase*.65)*amp*.24;if(x===-10)c.moveTo(x,y);else c.lineTo(x,y)}c.stroke();
  }
  const gl=c.createRadialGradient(w/2,horizon,0,w/2,horizon,Math.min(w*.24,h*.35));gl.addColorStop(0,themed?'rgba('+ac2+',.16)':'rgba(88,226,247,.16)');gl.addColorStop(1,themed?'rgba('+ac2+',0)':'rgba(88,226,247,0)');c.fillStyle=gl;c.fillRect(0,0,w,h);
  for(const p of particles){let x=(p.x*w+Math.sin(time*.15+p.phase)*14+w)%w,y=((p.y*h-time*p.speed*.14)%h+h)%h;let a=.2+.23*(Math.sin(time*.7+p.phase)+1)/2;c.fillStyle=themed?'rgba('+ac+','+a+')':'rgba(155,245,255,'+a+')';c.beginPath();c.arc(x,y,p.size,0,TAU);c.fill()}

 }
 function animate(t){if(!document.hidden){draw(t)}requestAnimationFrame(animate)}
 sceneRefresh=()=>{if(reduced)draw(initialTime)};
 if(reduced){draw(initialTime);window.addEventListener('resize',()=>draw(initialTime))}else requestAnimationFrame(animate);
}

// Keep keyboard focus inside the visible modal; native buttons remain touch-friendly.
document.addEventListener('keydown',e=>{
 if(e.key!=='Tab')return;
 const modal=['confirmOverlay','overlay'].map($).find(el=>el&&!el.hidden);
 if(!modal)return;
 const controls=Array.from(modal.querySelectorAll('button,input,textarea,select,[tabindex="0"]')).filter(el=>!el.matches(':disabled')&&el.getClientRects().length>0);
 if(!controls.length)return;
 const first=controls[0],last=controls[controls.length-1];
 if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
 else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
});

applySettings(false);update();renderHistory();startTechScene();if(document.fonts)document.fonts.ready.then(()=>{if(!spinning&&$('overlay').hidden)drawWheel(0)});


// Dedicated DOM falling festival emojis (always visible above background, smooth GPU animation)
function updateFestivalDecor(){
 const layer=$('festivalDecor');
 if(layer)layer.innerHTML='';return;
 const glyphs=(activeTheme&&activeTheme.glyphs&&activeTheme.glyphs.length)?activeTheme.glyphs:['✨','🎉','⭐','🎊','💫'];
 const count=28;
 for(let i=0;i<count;i++){
  const el=document.createElement('span');
  el.className='fest-emoji';
  el.textContent=glyphs[i%glyphs.length];
  const left=(i*(100/count)+((i*17)%5)-2);
  const size=18+(i%4)*6;
  const dur=7+(i%6)*1.8;
  const delay=-((i*0.9)%dur);
  const sway=(i%2===0?1:-1)*(14+(i%4)*9);
  const alpha=(0.72+(i%3)*0.12).toFixed(2);
  el.style.left=Math.max(1,Math.min(97,left))+'%';
  el.style.fontSize=size+'px';
  el.style.animationDuration=dur+'s';
  el.style.animationDelay=delay+'s';
  el.style.setProperty('--sway',sway+'px');
  el.style.setProperty('--eo',alpha);
  layer.appendChild(el);
 }
}
if(document.readyState==='loading'){document.addEventListener('DOMContentLoaded',updateFestivalDecor)}else{updateFestivalDecor();}


// Render minimal 5-winner board beside the wheel
function updateSpinWinnersBoard(){
 const list=$('swbList'),count=$('swbCount');
 if(!list||!count)return;
 const items=(state&&Array.isArray(state.history)?state.history:[]).slice(0,5);
 count.textContent=items.length+'/5';
 list.innerHTML='';
 for(let i=0;i<5;i++){
  const li=document.createElement('li');
  const num=document.createElement('span');
  num.className='swb-num';
  num.textContent=String(i+1);
  const name=document.createElement('span');
  name.className='swb-name';
  if(items[i]){
   li.className='swb-item';
   name.textContent=items[i].name;
  }else{
   li.className='swb-item is-empty';
   name.textContent='รอผู้โชคดี...';
  }
  li.appendChild(num);
  li.appendChild(name);
  list.appendChild(li);
 }
}
if(typeof renderHistory==='function'){
 const _origRenderHistory=renderHistory;
 renderHistory=function(){_origRenderHistory();updateSpinWinnersBoard();};
}
updateSpinWinnersBoard();


// User Update v15: Standalone Emoji Festival Mode (no color theme changes)
(function(){
 const FEST_SETS = {
  off: { label: 'อิโมจิ: ปิด', icons: [] },
  newyear: { label: 'อิโมจิ: ปีใหม่', icons: ['🎉','🎊','🥂','✨','⭐'] },
  christmas: { label: 'อิโมจิ: คริสต์มาส', icons: ['🎄','❄️','🎅','🎁','⛄'] },
  songkran: { label: 'อิโมจิ: สงกรานต์', icons: ['💦','💧','🫧','🌸','☀️'] },
  lunar: { label: 'อิโมจิ: ตรุษจีน', icons: ['🧧','🏮','🍊','🐉','✨'] },
  halloween: { label: 'อิโมจิ: ฮาโลวีน', icons: ['🎃','👻','🦇','🕸️','🍬'] },
  valentine: { label: 'อิโมจิ: วาเลนไทน์', icons: ['❤️','💖','💕','🌹','💘'] },
  party: { label: 'อิโมจิ: ปาร์ตี้', icons: ['✨','🎉','🎈','⭐','🥳'] }
 };
 const STORE_KEY = 'thinkpos_emoji_fest_v15';
 let current = 'off';
 try { const saved = localStorage.getItem(STORE_KEY); if (saved && FEST_SETS[saved]) current = saved; } catch(e){}

 function renderRain(mode){
  const layer = document.getElementById('emojiRainLayer');
  const label = document.getElementById('emojiFestLabel');
  const info = FEST_SETS[mode] || FEST_SETS.off;
  if (label) label.textContent = info.label;
  document.querySelectorAll('#efGrid .ef-opt').forEach(btn => {
   btn.classList.toggle('is-active', btn.dataset.fest === mode);
  });
  if (!layer) return;
  layer.innerHTML = '';
  if (mode === 'off' || !info.icons.length) return;
  const count = 26;
  for (let i = 0; i < count; i++) {
   const s = document.createElement('span');
   s.className = 'ef-drop';
   s.textContent = info.icons[i % info.icons.length];
   const left = (i * (100 / count) + ((i * 13) % 5) - 2);
   const size = 18 + (i % 4) * 6;
   const dur = 6.5 + (i % 6) * 1.6;
   const delay = -((i * 0.85) % dur);
   const sway = (i % 2 === 0 ? 1 : -1) * (14 + (i % 4) * 8);
   const alpha = (0.76 + (i % 3) * 0.1).toFixed(2);
   s.style.left = Math.max(1, Math.min(97, left)) + '%';
   s.style.fontSize = size + 'px';
   s.style.animationDuration = dur + 's';
   s.style.animationDelay = delay + 's';
   s.style.setProperty('--sway', sway + 'px');
   s.style.setProperty('--eo', alpha);
   layer.appendChild(s);
  }
 }

 function init(){
  const btn = document.getElementById('emojiFestBtn');
  const modal = document.getElementById('emojiFestModal');
  const close = document.getElementById('efClose');
  const grid = document.getElementById('efGrid');
  if (btn && modal) {
   btn.addEventListener('click', () => { modal.hidden = false; });
  }
  if (close && modal) {
   close.addEventListener('click', () => { modal.hidden = true; });
  }
  if (modal) {
   modal.addEventListener('click', e => { if (e.target === modal) modal.hidden = true; });
  }
  if (grid && modal) {
   grid.addEventListener('click', e => {
    const opt = e.target.closest('.ef-opt');
    if (!opt) return;
    current = opt.dataset.fest || 'off';
    try { localStorage.setItem(STORE_KEY, current); } catch(err){}
    renderRain(current);
    modal.hidden = true;
   });
  }
  renderRain(current);
 }

 if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
 } else {
  init();
 }
})();
