'use strict';
const KEY='hana-counter-draft-v2';
const LEGACY_KEY='hana-counter-draft-v1';
const APP_VERSION='0.2.3';
const colors={
 Blue:{label:'青',color:'#7baaff'},Yellow:{label:'黄',color:'#f1d16d'},Green:{label:'緑',color:'#74dca0'},
 Red:{label:'赤',color:'#fa8392'},Purple:{label:'紫',color:'#c5a1f4'},Rainbow:{label:'虹',color:'#b6a1ee',rainbow:true}
};
const fiveColors=['Blue','Yellow','Green','Red','Rainbow'];
const lampItems=(prefix,palette)=>palette.map(c=>({key:prefix+c,...colors[c]}));
const bellGroup={title:'通常時',note:'自分で回したゲーム数で計算',single:true,items:[{key:'bell',label:'ベル',color:'#f2cc6c'}]};
const MACHINES={
 newKing:{name:'ニューキングハナハナV',bigWatermelonGames:14,groups:[
  bellGroup,
  {title:'ボーナス中のスイカ',note:'BIG前半 14G/回',items:[{key:'bigWatermelon',label:'BIG前半スイカ',color:'#74dca0'},{key:'regWatermelon',label:'REGスイカ',color:'#74dca0'}]},
  {title:'BIG後半 サイドランプ',note:'色別出現割合',lamps:true,items:lampItems('side',fiveColors)},
  {title:'BIG ハイビスカスランプ',note:'BIG回数を分母',lamps:true,bonusDenom:'BIG',items:lampItems('big',['Blue','Yellow','Green','Purple','Rainbow'])},
  {title:'REG ハイビスカスランプ',note:'REG回数を分母',lamps:true,bonusDenom:'REG',items:lampItems('reg',['Blue','Yellow','Green','Purple'])},
  {title:'レトロサウンド',note:'発生回数 / 条件回数',items:[{key:'retroTrials',label:'発生条件回数'},{key:'retroHits',label:'発生回数'}],retro:true}
 ]},
 king:{name:'キングハナハナ',bigWatermelonGames:20,groups:[
  bellGroup,
  {title:'ボーナス中のスイカ',note:'BIG中 20G/回',single:true,items:[{key:'bigWatermelon',label:'BIG中スイカ',color:'#74dca0'}]},
  {title:'REG サイドランプ',note:'色別出現割合',lamps:true,items:lampItems('side',fiveColors)},
  {title:'BIG フェザーランプ',note:'BIG回数を分母',lamps:true,bonusDenom:'BIG',items:lampItems('big',fiveColors)},
  {title:'REG フェザーランプ',note:'REG回数を分母',lamps:true,bonusDenom:'REG',items:lampItems('reg',fiveColors)},
  {title:'レトロサウンド',note:'発生回数 / 条件回数',items:[{key:'retroTrials',label:'発生条件回数'},{key:'retroHits',label:'発生回数'}],retro:true}
 ]}
};
// Dragon uses the same counter definitions as King, with its own stored draft.
MACHINES.dragon={name:'ドラゴンハナハナ～閃光～',bigWatermelonGames:20,groups:MACHINES.king.groups};
const gameKeys=['startG','startBig','startReg','nowG','nowBig','nowReg'];
const machineKeys=id=>[...gameKeys,...MACHINES[id].groups.flatMap(g=>g.items.map(i=>i.key))];
const sanitize=v=>Math.min(999999,Math.max(0,Math.floor(Number(v)||0)));
const defaults=(id,source={})=>Object.fromEntries(machineKeys(id).map(k=>[k,sanitize(source?.[k])]));
const knownMachine=id=>Object.hasOwn(MACHINES,id);
let state={machine:'newKing',drafts:Object.fromEntries(Object.keys(MACHINES).map(id=>[id,defaults(id)])),mode:'counter',vibration:true,showBell:true};
const activeMachine=()=>MACHINES[state.machine];
Object.defineProperty(state,'counts',{get(){return this.drafts[this.machine]},set(value){this.drafts[this.machine]=value}});
let direction=1;
// Import the old single-machine draft once, without deleting its original storage entry.
try{
 const saved=JSON.parse(localStorage.getItem(KEY)||'null');
 const old=saved?null:JSON.parse(localStorage.getItem(LEGACY_KEY)||'null');
 const prefs=saved||old;
 if(prefs){state.mode=prefs.mode==='number'?'number':'counter';state.vibration=prefs.vibration!==false;state.showBell=prefs.showBell!==false}
 if(saved){for(const id of Object.keys(MACHINES))state.drafts[id]=defaults(id,saved.drafts?.[id]);if(knownMachine(saved.machine))state.machine=saved.machine}
 else if(old)state.drafts.newKing=defaults('newKing',old.counts)
}catch(e){}
const $=id=>document.getElementById(id);
function save(){try{localStorage.setItem(KEY,JSON.stringify(state));$('save-indicator').textContent='端末内に一時保存';return true}catch(e){$('save-indicator').textContent='一時保存できません';return false}}
function vibrate(){try{if(state.vibration&&navigator.vibrate)navigator.vibrate(20)}catch(e){}}
function n(k){return state.counts[k]}
function rate(g,c,d=1){return g>0&&c>0?'1/'+(g/c).toFixed(d):'—'}
function percent(count,total){return total>0?(100*count/total).toFixed(1)+'%':'—'}
function numInput(key,label){return '<input class="num" type="number" inputmode="numeric" min="0" max="999999" step="1" data-num="'+key+'" aria-label="'+label+'" value="'+n(key)+'">'}
function tapButton(key,label,css='increment'){
 return '<button type="button" class="'+css+'" data-tap-key="'+key+'" data-tap-label="'+label+'" aria-label="'+label+'を1'+(direction===1?'増やす':'減らす')+'"><span class="n" data-value="'+key+'">'+n(key)+'</span></button>'
}
function renderGame(){
 let out='<div></div><div class="col-head">ゲーム数</div><div class="col-head">BIG</div><div class="col-head">REG</div>';
 for(const [idx,label] of ['打ち始め','現在'].entries()){
  out+='<div class="row-head">'+label+'</div>';
  for(let j=0;j<3;j++){
   const key=gameKeys[idx*3+j],name=label+' '+['ゲーム数','BIG','REG'][j];
   out+='<div>'+(state.mode==='counter'&&j!==0?tapButton(key,name,'game-tap'):numInput(key,name))+'</div>'
  }
 }
 $('game-fields').innerHTML=out;
}
function tile(item,group){const {key,label,color,rainbow}=item;const style=rainbow?'#b6a1ee':color||'var(--accent)';let out='<div class="count-tile'+(state.mode==='number'?' number-view':'')+'" style="--lamp:'+style+'"><div class="tile-label">'+(group.lamps?'<i class="'+(rainbow?'rainbow':'')+'"></i>':'')+label+'</div>';out+=state.mode==='number'?numInput(key,group.title+' '+label):tapButton(key,group.title+' '+label);if(group.lamps||group.single||key==='bigWatermelon')out+='<div class="stat" data-stat="'+key+'">—</div>';out+='</div>';return out}
function refreshDirection(){
 $('tap-actions').hidden=state.mode!=='counter';
 $('game-note').textContent=state.mode==='counter'?'G数は直接入力・BIG/REGはタップ':'台の表示数値を入力';
 document.querySelectorAll('[data-direction]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.direction)===direction)));
 document.querySelectorAll('[data-tap-key]').forEach(b=>{
  b.classList.toggle('subtracting',direction===-1);
  b.setAttribute('aria-label',b.dataset.tapLabel+'を1'+(direction===1?'増やす':'減らす'));
  b.disabled=direction===-1?n(b.dataset.tapKey)<=0:n(b.dataset.tapKey)>=999999;
 });
}
function render(){document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===state.mode)));renderGame();const menu=$('machine-select');if(menu)menu.value=state.machine;const resetName=$('reset-machine-name');if(resetName)resetName.textContent=activeMachine().name;$('count-section').innerHTML=activeMachine().groups.filter(g=>state.showBell||!g.items.some(i=>i.key==='bell')).map(g=>'<section class="panel '+(g.single?'single':'')+'"><div class="section-title"><h2>'+g.title+'</h2><span class="section-note"'+(g.bonusDenom?' data-lamp-denom="'+g.bonusDenom+'"':'')+'>'+g.note+'</span></div><div class="tile-grid '+(g.lamps?'lamps':'')+'" style="--cols:'+g.items.length+'">'+g.items.map(i=>tile(i,g)).join('')+'</div>'+(g.bonusDenom?'<p class="warning" data-lamp-warning="'+g.bonusDenom+'" hidden></p>':'')+(g.retro?'<p class="subnote" id="retro-stat">発生割合 —</p>':'')+'</section>').join('');$('vibration').checked=state.vibration;$('show-bell').checked=state.showBell;refresh()}
function refresh(){
 const g=n('nowG')-n('startG'),b=n('nowBig')-n('startBig'),r=n('nowReg')-n('startReg'),valid=g>=0&&b>=0&&r>=0;
 $('game-warning').hidden=valid;
 $('played').innerHTML=valid?g.toLocaleString('ja-JP')+' <small>G</small>':'—';
 $('bonus-total').textContent=valid?'BIG '+b+' / REG '+r:'BIG — / REG —';
 $('big-rate').textContent=valid?rate(g,b):'—';$('reg-rate').textContent=valid?rate(g,r):'—';$('combined-rate').textContent=valid?rate(g,b+r):'—';
 const bigWatermelonTrials=b*activeMachine().bigWatermelonGames;
 const bigWatermelonStat=document.querySelector('[data-stat="bigWatermelon"]');
 bigWatermelonStat.textContent='確率 '+(n('bigWatermelon')>bigWatermelonTrials||bigWatermelonTrials<=0?'—':rate(bigWatermelonTrials,n('bigWatermelon')));
 const bellStat=document.querySelector('[data-stat="bell"]');if(bellStat)bellStat.textContent='ベル確率 '+(g>=0?rate(g,n('bell'),2):'—');
 for(const group of activeMachine().groups.filter(g=>g.lamps)){
  const total=group.items.reduce((s,i)=>s+n(i.key),0);
  // Post-bonus hibiscus rates are conditional on the corresponding bonus count during the session.
  const denom=group.bonusDenom==='BIG'?b:group.bonusDenom==='REG'?r:total;
  for(const i of group.items)document.querySelector('[data-stat="'+i.key+'"]').textContent=percent(n(i.key),denom);
  if(group.bonusDenom){
   const note=document.querySelector('[data-lamp-denom="'+group.bonusDenom+'"]');
   note.textContent=group.bonusDenom+' '+(denom>=0?denom:'—')+'回を分母';
   const warning=document.querySelector('[data-lamp-warning="'+group.bonusDenom+'"]');
   warning.hidden=denom>=0&&total<=denom;
   warning.textContent=denom<0?'現在のボーナス回数を確認してください。':'ランプ回数の合計が'+group.bonusDenom+'回数を超えています。';
  }
 }
 const retro=$('retro-stat');if(retro){const trials=n('retroTrials'),hits=n('retroHits');retro.textContent=hits>trials?'発生回数が条件回数を超えています。':'発生割合 '+percent(hits,trials);retro.classList.toggle('invalid',hits>trials)}
 refreshDirection();
}
function update(key,v,fromStep=false){if(!machineKeys(state.machine).includes(key))return;const value=sanitize(v);if(n(key)===value)return;state.counts[key]=value;if(fromStep){vibrate();const input=document.querySelector('[data-num="'+key+'"]');if(input)input.value=String(value);const el=document.querySelector('[data-value="'+key+'"]');if(el)el.textContent=String(value);$('announcement').textContent=value+' 回'}refresh();save()}
function handleCounterTap(btn){if(btn?.dataset.tapKey&&!btn.disabled&&state.mode==='counter'){update(btn.dataset.tapKey,n(btn.dataset.tapKey)+direction,true);return true}return false}
$('game-fields').addEventListener('click',e=>{const btn=e.target.closest('button[data-tap-key]');if(btn){e.stopPropagation();handleCounterTap(btn)}});
document.addEventListener('click',e=>{const btn=e.target.closest('button');if(!btn)return;if(btn.dataset.mode){if(state.mode!==btn.dataset.mode){state.mode=btn.dataset.mode;render();save()}return}if(btn.dataset.direction){direction=Number(btn.dataset.direction)===-1?-1:1;refreshDirection();return}handleCounterTap(btn)});
document.addEventListener('input',e=>{if(e.target.matches('[data-num]')){const input=e.target;if(input.value==='')update(input.dataset.num,0);else if(Number.isFinite(Number(input.value))){const v=sanitize(input.value);if(String(v)!==input.value)input.value=String(v);update(input.dataset.num,v)}}});
document.addEventListener('change',e=>{if(e.target.matches('[data-num]'))e.target.value=String(n(e.target.dataset.num));if(e.target.id==='vibration'){state.vibration=e.target.checked;save()}if(e.target.id==='show-bell'){state.showBell=e.target.checked;render();save()}});
function switchMachine(id){
 if(!knownMachine(id)||id===state.machine)return;
 state.machine=id;direction=1;render();save();
}
$('machine-select')?.addEventListener('change',e=>switchMachine(e.target.value));
$('settings-open').addEventListener('click',()=>$('settings-dialog').showModal());
$('reset-open').addEventListener('click',()=>$('reset-dialog').showModal());
$('reset-dialog').addEventListener('close',()=>{if($('reset-dialog').returnValue==='confirm'){state.counts=defaults(state.machine);direction=1;render();save()}$('reset-dialog').returnValue=''});
// The published version is checked from the network, not the offline cache.
let publishedVersion=null,updateBusy=false;
function isVersion(v){return typeof v==='string'&&/^\d+\.\d+\.\d+$/.test(v)}
function compareVersion(a,b){const x=a.split('.').map(Number),y=b.split('.').map(Number);for(let i=0;i<3;i++){if(x[i]!==y[i])return x[i]>y[i]?1:-1}return 0}
function canUpdate(){return publishedVersion!==null&&compareVersion(publishedVersion,APP_VERSION)>0}
function updateControls(){ $('check-update').disabled=updateBusy;$('apply-update').disabled=updateBusy||!canUpdate(); }
async function freshFetch(path){
 const url=new URL(path,location.href);url.searchParams.set('_hana_check',String(Date.now()));
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);
 try{const res=await fetch(url.href,{cache:'no-store',signal:controller.signal});if(!res.ok)throw new Error('HTTP '+res.status);return await res.text()}finally{clearTimeout(timer)}
}
async function readPublishedVersion(){
 const data=JSON.parse(await freshFetch('./version.json'));
 if(!isVersion(data.version))throw new Error('Invalid version');
 return data.version;
}
async function checkVersion(){
 if(updateBusy)return;
 updateBusy=true;publishedVersion=null;updateControls();
 $('latest-version').textContent='確認中';$('version-status').textContent='公開中のバージョンを確認しています…';
 try{
  if(location.protocol==='file:')throw new Error('Local file');
  publishedVersion=await readPublishedVersion();
  $('latest-version').textContent='v'+publishedVersion;
  const cmp=compareVersion(publishedVersion,APP_VERSION);
  $('version-status').textContent=cmp>0?'新しいバージョンがあります。':cmp===0?'現在、最新バージョンです。':'現在のアプリは公開版より新しいバージョンです。';
 }catch(e){$('latest-version').textContent='確認できません';$('version-status').textContent=location.protocol==='file:'?'公開URLから開いて確認してください。':'更新を確認できませんでした。通信状況を確認して、もう一度お試しください。'}
 finally{updateBusy=false;updateControls()}
}
async function applyVersion(){
 if(updateBusy||!canUpdate())return;
 updateBusy=true;updateControls();$('version-status').textContent='最新版を準備しています…';
 try{
  const latest=await readPublishedVersion();
  if(compareVersion(latest,APP_VERSION)<=0){publishedVersion=latest;$('latest-version').textContent='v'+latest;$('version-status').textContent='新しいバージョンはありません。';return}
  const html=await freshFetch('./index.html');
  if(!html.includes('data-app-version="'+latest+'"'))throw new Error('Deployment not ready');
  if(!save()){$('version-status').textContent='入力データを保存できないため更新を中止しました。';return}
  if('serviceWorker' in navigator){const reg=await navigator.serviceWorker.getRegistration();if(reg)await reg.update()}
  $('version-status').textContent='読み込み直しています…';
  const url=new URL(location.href);url.searchParams.set('_hana_upgrade',String(Date.now()));
  location.replace(url.href);
 }catch(e){$('version-status').textContent='更新を完了できませんでした。公開処理の完了や通信状況を確認して再度お試しください。'}
 finally{updateBusy=false;updateControls()}
}
function setupVersion(){
 const open=$('version-open');if(!open)return;
 for(const id of ['footer-version','settings-version','current-version'])$(id).textContent='v'+APP_VERSION;
 open.addEventListener('click',()=>{$('settings-dialog').close();$('version-dialog').showModal();checkVersion()});
 $('version-back').addEventListener('click',()=>{$('version-dialog').close();$('settings-dialog').showModal()});
 $('check-update').addEventListener('click',checkVersion);
 $('apply-update').addEventListener('click',applyVersion);
}
render();save();setupVersion();
if(location.protocol!=='file:'&&typeof history!=='undefined'){const clean=new URL(location.href);if(clean.searchParams.has('_hana_upgrade')){clean.searchParams.delete('_hana_upgrade');history.replaceState(null,'',clean.href)}}
if('serviceWorker' in navigator&&location.protocol!=='file:')window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(()=>{}));
