'use strict';
const KEY='hana-counter-draft-v2';
const LEGACY_KEY='hana-counter-draft-v1';
const APP_VERSION='0.4.3';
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
// Juggler groups use the same counter controls but per-normal-game rates.
MACHINES.myJuggler={name:'マイジャグラー',family:'juggler',groups:[
 {title:'通常時',note:'自分で回したゲーム数で計算',single:true,gameRate:true,items:[{key:'grape',label:'ぶどう',color:'#c5a1f4',decimals:2}]},
 {title:'単独ボーナス',note:'自分の遊技G数を分母',gameRate:true,items:[{key:'singleBig',label:'単独BIG',color:'#fa8392'},{key:'singleReg',label:'単独REG',color:'#7baaff'}]},
 {title:'チェリー重複ボーナス',note:'自分の遊技G数を分母',gameRate:true,items:[{key:'cherryBig',label:'チェリー重複BIG',color:'#fa8392'},{key:'cherryReg',label:'チェリー重複REG',color:'#7baaff'}]}
]};
// Other Juggler models share the counter definitions, never their saved counts.
for(const [id,name] of Object.entries({
 imJuggler:'アイムジャグラー',
 funkyJuggler:'ファンキージャグラー',
 misterJuggler:'ミスタージャグラー',
 ultraMiracleJuggler:'ウルトラミラクルジャグラー'
}))MACHINES[id]={name,family:'juggler',groups:MACHINES.myJuggler.groups};
// Missing drafts are permitted only for machines introduced after a backup was made.
const introducedVersions={myJuggler:'0.4.0',imJuggler:'0.4.1',funkyJuggler:'0.4.1',misterJuggler:'0.4.1',ultraMiracleJuggler:'0.4.1'};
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
function tile(item,group){const {key,label,color,rainbow}=item;const style=rainbow?'#b6a1ee':color||'var(--accent)';let out='<div class="count-tile'+(state.mode==='number'?' number-view':'')+'" style="--lamp:'+style+'"><div class="tile-label">'+(group.lamps?'<i class="'+(rainbow?'rainbow':'')+'"></i>':'')+label+'</div>';out+=state.mode==='number'?numInput(key,group.title+' '+label):tapButton(key,group.title+' '+label);if(group.lamps||group.single||group.gameRate||key==='bigWatermelon')out+='<div class="stat" data-stat="'+key+'">—</div>';out+='</div>';return out}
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
function render(){document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===state.mode)));renderGame();const menu=$('machine-select');if(menu)menu.value=state.machine;const resetName=$('reset-machine-name');if(resetName)resetName.textContent=activeMachine().name;$('count-section').innerHTML=activeMachine().groups.filter(g=>state.showBell||!g.items.some(i=>i.key==='bell')).map(g=>'<section class="panel '+(g.single?'single':'')+'"><div class="section-title"><h2>'+g.title+'</h2><span class="section-note"'+(g.bonusDenom?' data-lamp-denom="'+g.bonusDenom+'"':'')+'>'+g.note+'</span></div><div class="tile-grid '+(g.lamps?'lamps':'')+'" style="--cols:'+g.items.length+'">'+g.items.map(i=>tile(i,g)).join('')+'</div>'+(g.bonusDenom?'<p class="warning" data-lamp-warning="'+g.bonusDenom+'" hidden></p>':'')+(g.retro?'<p class="subnote" id="retro-stat">発生割合 —</p>':'')+'</section>').join('')+(activeMachine().family==='juggler'?'<p id="bonus-breakdown-warning" class="warning" hidden></p><p class="subnote juggler-note">ボーナス内訳は上のBIG・REG回数と別に入力してください。</p>':'');$('vibration').checked=state.vibration;$('show-bell').checked=state.showBell;refresh()}
function refresh(){
 const g=n('nowG')-n('startG'),b=n('nowBig')-n('startBig'),r=n('nowReg')-n('startReg'),valid=g>=0&&b>=0&&r>=0;
 $('game-warning').hidden=valid;
 $('played').innerHTML=valid?g.toLocaleString('ja-JP')+' <small>G</small>':'—';
 $('bonus-total').textContent=valid?'BIG '+b+' / REG '+r:'BIG — / REG —';
 $('big-rate').textContent=valid?rate(g,b):'—';$('reg-rate').textContent=valid?rate(g,r):'—';$('combined-rate').textContent=valid?rate(g,b+r):'—';
 const bigWatermelonTrials=b*activeMachine().bigWatermelonGames;
 const bigWatermelonStat=document.querySelector('[data-stat="bigWatermelon"]');
 if(bigWatermelonStat&&activeMachine().bigWatermelonGames)bigWatermelonStat.textContent='確率 '+(n('bigWatermelon')>bigWatermelonTrials||bigWatermelonTrials<=0?'—':rate(bigWatermelonTrials,n('bigWatermelon')));
 const bellStat=document.querySelector('[data-stat="bell"]');if(bellStat)bellStat.textContent='ベル確率 '+(g>=0?rate(g,n('bell'),2):'—');
 for(const group of activeMachine().groups.filter(group=>group.gameRate)){
  for(const item of group.items){
   const stat=document.querySelector('[data-stat="'+item.key+'"]');
   if(stat)stat.textContent='確率 '+(g>=0?rate(g,n(item.key),item.decimals??1):'—');
  }
 }
 if(activeMachine().family==='juggler'){
  const warning=$('bonus-breakdown-warning');
  warning.hidden=!valid||(n('singleBig')+n('cherryBig')<=b&&n('singleReg')+n('cherryReg')<=r);
  warning.textContent='ボーナス内訳の合計が自分のBIG・REG回数を超えています。遊技データを確認してください。';
 }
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
 const retro=$('retro-stat');if(retro&&activeMachine().groups.some(group=>group.retro)){const trials=n('retroTrials'),hits=n('retroHits');retro.textContent=hits>trials?'発生回数が条件回数を超えています。':'発生割合 '+percent(hits,trials);retro.classList.toggle('invalid',hits>trials)}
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
// History and backup use a separate storage key, so updating old versions
// or resetting a draft cannot remove saved records.
const ARCHIVE_KEY='hana-counter-archive-v1';
const DAY=86400000, INTERVAL=14*DAY, MAX_RECORDS=10000;
const emptyArchive=()=>({schema:1,records:[],firstUse:Date.now(),lastBackup:0,snoozeUntil:0});
const settingsValues=['','1','2','3','4','5','6','V'];
const isObject=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const validNumber=x=>Number.isInteger(x)&&x>=0&&x<=999999;
const validTime=x=>Number.isSafeInteger(x)&&x>=0&&x<=Date.now()+DAY;
const validCounts=(id,c)=>isObject(c)&&machineKeys(id).every(k=>validNumber(c[k]));
const validGame=c=>c.nowG>=c.startG&&c.nowBig>=c.startBig&&c.nowReg>=c.startReg;
const cleanText=(v,max)=>typeof v==='string'?v.trim().slice(0,max):'';
const validRecord=r=>isObject(r)&&typeof r.id==='string'&&r.id.length>0&&r.id.length<=100&&knownMachine(r.machine)&&validCounts(r.machine,r.counts)&&validGame(r.counts)&&typeof r.showBell==='boolean'&&['store','seat','note'].every(k=>typeof r[k]==='string'&&r[k].length<=(k==='note'?2000:k==='seat'?30:100))&&settingsValues.includes(r.estimated)&&settingsValues.includes(r.confirmed);
const cleanRecord=r=>({id:r.id,machine:r.machine,counts:defaults(r.machine,r.counts),showBell:r.showBell,store:r.store,seat:r.seat,note:r.note,estimated:r.estimated,confirmed:r.confirmed});
function normalizeArchive(a){
 if(!isObject(a)||a.schema!==1||!Array.isArray(a.records)||a.records.length>MAX_RECORDS||!a.records.every(validRecord)||new Set(a.records.map(r=>r.id)).size!==a.records.length||!validTime(a.firstUse)||!validTime(a.lastBackup)||!validTime(a.snoozeUntil))throw Error('invalid archive');
 return {schema:1,records:a.records.map(cleanRecord),firstUse:a.firstUse,lastBackup:a.lastBackup,snoozeUntil:a.snoozeUntil};
}
let archive=emptyArchive(),archiveBlocked=false,recordEditing=null,detailId=null,recordFromHistory=false,pendingDownload=false;
try{const s=localStorage.getItem(ARCHIVE_KEY);if(s!==null)archive=normalizeArchive(JSON.parse(s));else localStorage.setItem(ARCHIVE_KEY,JSON.stringify(archive))}catch(e){archiveBlocked=true}
function writeArchive(next){
 if(archiveBlocked)return false;
 try{localStorage.setItem(ARCHIVE_KEY,JSON.stringify(next));archive=next;updateArchiveUI();return true}catch(e){return false}
}
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const totals=c=>({g:c.nowG-c.startG,b:c.nowBig-c.startBig,r:c.nowReg-c.startReg});
const numLocale=v=>v.toLocaleString('ja-JP');
const settingOptions=(machine)=>settingsValues.filter(v=>MACHINES[machine]?.family!=='juggler'||v!=='V').map(v=>'<option value="'+v+'">'+(v||'未入力')+'</option>').join('');
function statsMarkup(c){
 const {g,b,r}=totals(c);
 return '<div class="record-stats">'+[['遊技G',numLocale(g)],['BIG',b],['REG',r],['合成',rate(g,b+r)]].map(([label,value],i)=>'<div><span>'+label+'</span><strong'+(i===3?' class="accent"':'')+'>'+esc(value)+'</strong></div>').join('')+'</div>';
}
function backupLabel(){return archive.lastBackup?'前回：'+new Date(archive.lastBackup).toLocaleDateString('ja-JP'):'未実施'}
function updateArchiveUI(){
 $('history-count').textContent=archiveBlocked?'読み込みエラー':archive.records.length+'件';
 $('backup-status').textContent=archiveBlocked?'保存データの読み込みエラー':backupLabel();
 $('backup-info').textContent=archiveBlocked?'保存データを読み込めません。正常なバックアップファイルから復元してください。':backupLabel()+' ／ 保存履歴 '+archive.records.length+'件';
 $('download-backup').disabled=archiveBlocked;
 $('history-open').disabled=archiveBlocked;$('record-open-bottom').disabled=archiveBlocked;
 if(archiveBlocked)$('record-feedback').textContent='保存履歴を読み込めません。設定からバックアップを復元してください。';
}
function editCountMarkup(id,c){
 const groups=[{title:'遊技データ',items:gameKeys.map((key,i)=>({key,label:['打ち始めG','打ち始めBIG','打ち始めREG','現在G','現在BIG','現在REG'][i]}))},...MACHINES[id].groups];
 return groups.map(g=>'<div class="edit-group"><h3>'+g.title+'</h3><div class="edit-count-grid">'+g.items.map(i=>'<label>'+i.label+'<input type="number" inputmode="numeric" min="0" max="999999" step="1" required data-edit-key="'+i.key+'" value="'+c[i.key]+'"></label>').join('')+'</div></div>').join('');
}
function openRecord(record=null){
 recordEditing=record?cleanRecord(record):null;recordFromHistory=!!record;
 const draft=recordEditing||{machine:state.machine,counts:defaults(state.machine,state.counts),showBell:state.showBell,store:'',seat:'',estimated:'',confirmed:'',note:''};
 $('record-title').textContent=record?'実戦データを編集':'実戦データを保存';
 $('record-machine').textContent=MACHINES[draft.machine].name;
 $('record-preview').innerHTML=statsMarkup(draft.counts);
 for(const k of ['estimated','confirmed'])$('record-'+k).innerHTML=settingOptions(draft.machine);
 for(const k of ['estimated','confirmed','note'])$('record-'+k).value=draft[k];
 $('record-count-edit').hidden=!record;
 $('record-count-edit').innerHTML=record?editCountMarkup(record.machine,record.counts):'';
 $('record-save-hint').hidden=!!record;$('record-error').textContent='';
 $('record-dialog').showModal();
}
function saveRecord(e){
 e.preventDefault();
 const record=recordEditing?cleanRecord(recordEditing):{id:globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2),machine:state.machine,counts:defaults(state.machine,state.counts),showBell:state.showBell,store:'',seat:''};
 if(recordEditing)for(const input of $('record-count-edit').querySelectorAll('[data-edit-key]'))record.counts[input.dataset.editKey]=sanitize(input.value);
 record.note=cleanText($('record-note').value,2000);
 for(const key of ['estimated','confirmed'])record[key]=$('record-'+key).value;
 if(!validRecord(record)){$('record-error').textContent='現在のG数・BIG・REGは打ち始め以上にしてください。';return}
 if(!recordEditing&&archive.records.length>=MAX_RECORDS){$('record-error').textContent='保存件数の上限に達しました。バックアップを取ってから不要な履歴を整理してください。';return}
 const records=recordEditing?archive.records.map(r=>r.id===record.id?record:r):[record,...archive.records];
 if(!writeArchive({...archive,records})){$('record-error').textContent='保存できませんでした。端末の空き容量をご確認ください。';return}
 $('record-dialog').close();
 if(recordEditing){detailId=record.id;showDetail(record.id)}else{
  $('record-feedback').textContent='実戦データを保存しました（'+records.length+'件）。カウントは保持されています。';
  $('announcement').textContent='実戦データを保存しました';
 }
}
function filteredRecords(){
 const machine=$('history-machine').value;
 return archive.records.filter(r=>!machine||r.machine===machine);
}
function renderHistory(){
 const records=filteredRecords();
 $('history-summary').textContent=records.length+'件 / 全'+archive.records.length+'件';
 $('history-list').innerHTML=records.length?records.map(r=>'<button class="history-card" type="button" data-record-id="'+esc(r.id)+'"><div class="history-head"><strong>'+MACHINES[r.machine].name+'</strong><span>'+esc(r.confirmed?'確定 '+r.confirmed:r.estimated?'推定 '+r.estimated:'')+'</span></div>'+statsMarkup(r.counts)+'</button>').join(''):'<p class="fine-print">該当する保存データはありません。</p>';
 $('export-csv').disabled=!records.length;
}
function openHistory(){renderHistory();$('history-dialog').showModal()}
function detailGroups(r){
 const {g,b,r:reg}=totals(r.counts),c=r.counts,m=MACHINES[r.machine];
 const rows=(label,amount,stat='')=>'<div class="detail-row"><span>'+esc(label)+'</span><strong>'+esc(amount)+'</strong><span>'+esc(stat)+'</span></div>';
 let html='<div class="detail-group"><h3>遊技データ</h3>'+rows('BIG確率',b+'回',rate(g,b))+rows('REG確率',reg+'回',rate(g,reg))+rows('打ち始めG',numLocale(c.startG))+rows('現在G',numLocale(c.nowG))+rows('打ち始めBIG / REG',c.startBig+' / '+c.startReg)+rows('現在BIG / REG',c.nowBig+' / '+c.nowReg)+'</div>';
 for(const group of m.groups){
  const denom=group.bonusDenom==='BIG'?b:group.bonusDenom==='REG'?reg:group.items.reduce((sum,i)=>sum+c[i.key],0);
  html+='<div class="detail-group"><h3>'+group.title+(group===bellGroup&&!r.showBell?'（保存時非表示）':'')+'</h3>';
  for(const i of group.items){
   const amount=c[i.key];let stat='';
   if(i.key==='bell')stat=r.showBell?rate(g,amount,2):'—';
   else if(i.key==='bigWatermelon')stat=amount>b*m.bigWatermelonGames?'—':rate(b*m.bigWatermelonGames,amount);
   else if(group.gameRate)stat=rate(g,amount,i.decimals??1);
   else if(group.lamps)stat=percent(amount,denom);
   else if(i.key==='retroHits')stat=amount>c.retroTrials?'—':percent(amount,c.retroTrials);
   html+=rows(i.label,amount+'回',stat);
  }
  html+='</div>';
 }
 return html;
}
function showDetail(id){
 const r=archive.records.find(x=>x.id===id);if(!r){openHistory();return}
 detailId=id;
 $('detail-content').innerHTML='<p class="record-machine">'+MACHINES[r.machine].name+'</p><div class="record-detail-meta">'+'推定設定：'+esc(r.estimated||'—')+'　確定設定：'+esc(r.confirmed||'—')+(r.note?'\n備考：'+esc(r.note):'')+'</div>'+statsMarkup(r.counts)+detailGroups(r);
 $('detail-dialog').showModal();
}
function closeDetail(){ $('detail-dialog').close();openHistory() }
function deleteDetail(){
 if(!confirm('この実戦データを削除しますか？'))return;
 if(!writeArchive({...archive,records:archive.records.filter(r=>r.id!==detailId)})){alert('削除できませんでした。');return}
 closeDetail();
}
function downloadFile(name,text,type){
 const url=URL.createObjectURL(new Blob([text],{type})),a=document.createElement('a');
 a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
}
function exportCSV(){
 const keys=[...new Set(Object.keys(MACHINES).flatMap(machineKeys))];
 const labels={startG:'打ち始めG',startBig:'打ち始めBIG',startReg:'打ち始めREG',nowG:'現在G',nowBig:'現在BIG',nowReg:'現在REG',bell:'ベル',bigWatermelon:'BIGスイカ',regWatermelon:'REGスイカ',retroTrials:'レトロ条件回数',retroHits:'レトロ発生回数',grape:'ぶどう',singleBig:'単独BIG',singleReg:'単独REG',cherryBig:'チェリー重複BIG',cherryReg:'チェリー重複REG'};
 for(const p of ['side','big','reg'])for(const [color,v] of Object.entries(colors))labels[p+color]=({side:'サイドランプ',big:'BIGランプ',reg:'REGランプ'}[p])+v.label;
 const quote=v=>{let s=String(v??'');if(/^[\s]*[=+\-@]/.test(s)||/^[\t\r\n]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'};
 const header=['機種','推定設定','確定設定','備考','遊技G','自分のBIG','自分のREG','BIG確率','REG確率','合成確率','ベル表示','ベル確率','BIGスイカ確率','ぶどう確率','単独BIG確率','単独REG確率','チェリー重複BIG確率','チェリー重複REG確率',...keys.map(k=>labels[k]||k)];
 const lines=filteredRecords().map(r=>{const {g,b,r:reg}=totals(r.counts),c=r.counts;return [MACHINES[r.machine].name,r.estimated,r.confirmed,r.note,g,b,reg,rate(g,b),rate(g,reg),Object.hasOwn(c,'bell')?(r.showBell?'ON':'OFF'):'',Object.hasOwn(c,'bell')?(r.showBell?rate(g,c.bell,2):'—'):'',Object.hasOwn(c,'bigWatermelon')?(c.bigWatermelon>b*MACHINES[r.machine].bigWatermelonGames?'—':rate(b*MACHINES[r.machine].bigWatermelonGames,c.bigWatermelon)):'',...['grape','singleBig','singleReg','cherryBig','cherryReg'].map(k=>Object.hasOwn(c,k)?rate(g,c[k],k==='grape'?2:1):''),...keys.map(k=>c[k]??'')]});
 downloadFile('COUNTER_LOG_history.csv','\uFEFF'+[header,...lines].map(row=>row.map(quote).join(',')).join('\r\n'),'text/csv;charset=utf-8');
}
function normalizeDraft(d,backupVersion=null){
 const mayBeMissing=id=>Boolean(introducedVersions[id]&&isVersion(backupVersion)&&compareVersion(backupVersion,introducedVersions[id])<0&&!Object.hasOwn(d.drafts,id));
 if(!isObject(d)||!knownMachine(d.machine)||!isObject(d.drafts)||!['counter','number'].includes(d.mode)||typeof d.vibration!=='boolean'||typeof d.showBell!=='boolean'||!Object.keys(MACHINES).every(id=>validCounts(id,d.drafts[id])||mayBeMissing(id)))throw Error('invalid draft');
 return {machine:d.machine,drafts:Object.fromEntries(Object.keys(MACHINES).map(id=>[id,defaults(id,d.drafts[id])])),mode:d.mode,vibration:d.vibration,showBell:d.showBell};
}
function openBackup(){
 pendingDownload=false;$('backup-confirm-box').hidden=true;$('backup-message').textContent='';updateArchiveUI();$('backup-dialog').showModal();
}
function downloadBackup(){
 if(archiveBlocked)return;
 try{
  const payload={format:'HANA_COUNTER_BACKUP',schema:1,appVersion:APP_VERSION,archive:{...archive,lastBackup:Date.now(),snoozeUntil:0},draft:normalizeDraft(state)};
  downloadFile('COUNTER_LOG_backup_'+new Date().toLocaleDateString('sv-SE')+'.json',JSON.stringify(payload,null,2),'application/json');
  pendingDownload=true;$('backup-confirm-box').hidden=false;$('backup-message').textContent='ファイルの保存操作を開始しました。';
 }catch(e){$('backup-message').textContent='バックアップファイルを作成できませんでした。'}
}
function confirmBackup(){
 if(!pendingDownload)return;
 if(writeArchive({...archive,lastBackup:Date.now(),snoozeUntil:0})){
  pendingDownload=false;$('backup-confirm-box').hidden=true;$('backup-message').textContent='バックアップ確認完了。次回は14日後です。';
 }else $('backup-message').textContent='バックアップ日時を保存できませんでした。';
}
async function restoreBackup(file){
 if(!file)return;
 try{
  if(file.size>20*1024*1024)throw Error('file size');
  const p=JSON.parse(await file.text());
  if(!isObject(p)||p.format!=='HANA_COUNTER_BACKUP'||p.schema!==1)throw Error('invalid format');
  const next=normalizeArchive(p.archive),draft=normalizeDraft(p.draft,p.appVersion);
  if(!confirm('現在の履歴・カウント・設定を、ファイル内の履歴 '+next.records.length+'件と入力データに置き換えます。復元しますか？'))return;
  const oldDraft=localStorage.getItem(KEY),oldArchive=localStorage.getItem(ARCHIVE_KEY);
  try{
   localStorage.setItem(KEY,JSON.stringify(draft));
   localStorage.setItem(ARCHIVE_KEY,JSON.stringify(next));
  }catch(e){
   try{if(oldDraft===null)localStorage.removeItem(KEY);else localStorage.setItem(KEY,oldDraft);if(oldArchive===null)localStorage.removeItem(ARCHIVE_KEY);else localStorage.setItem(ARCHIVE_KEY,oldArchive)}catch(rollback){$('backup-message').textContent='復元を中止しましたが、元の状態への復帰に失敗しました。バックアップファイルを保管してください。';return}
   throw Error('storage');
  }
  Object.assign(state,draft);archive=next;archiveBlocked=false;pendingDownload=false;$('backup-confirm-box').hidden=true;direction=1;render();updateArchiveUI();
  $('backup-message').textContent='復元しました（履歴 '+archive.records.length+'件）。';
  $('record-feedback').textContent='バックアップから復元しました。';
 }catch(e){$('backup-message').textContent='復元できませんでした。COUNTER LOG（旧HANA COUNTER）の正常なバックアップファイルと空き容量を確認してください。'}
}
function backupDue(now=Date.now()){return !archiveBlocked&&now-(archive.lastBackup||archive.firstUse)>=INTERVAL&&now>=archive.snoozeUntil}
function snoozeBackup(){const tomorrow=new Date();tomorrow.setHours(24,0,0,0);writeArchive({...archive,snoozeUntil:tomorrow.getTime()})}
function checkReminder(){
 if(backupDue()&&!document.hidden&&!document.querySelector('dialog[open]'))$('backup-reminder').showModal();
}
function setupHistory(){
 for(const id of ['record-estimated','record-confirmed'])$(id).innerHTML=settingOptions();
 $('history-machine').innerHTML='<option value="">全機種</option>'+Object.entries(MACHINES).map(([k,v])=>'<option value="'+k+'">'+v.name+'</option>').join('');
 $('record-open-bottom').addEventListener('click',()=>openRecord());
 $('record-form').addEventListener('submit',saveRecord);
 $('record-dialog').addEventListener('close',()=>{if(recordFromHistory&&!$('detail-dialog').open&&!$('history-dialog').open&&detailId)showDetail(detailId);recordFromHistory=false});
 $('history-open').addEventListener('click',()=>{$('settings-dialog').close();openHistory()});$('history-machine').addEventListener('change',renderHistory);
 $('history-settings-back').addEventListener('click',()=>{$('history-dialog').close();$('settings-dialog').showModal()});
 $('history-list').addEventListener('click',e=>{const id=e.target.closest('[data-record-id]')?.dataset.recordId;if(id){$('history-dialog').close();showDetail(id)}});
 $('detail-back').addEventListener('click',closeDetail);$('edit-record').addEventListener('click',()=>{const r=archive.records.find(x=>x.id===detailId);if(r){$('detail-dialog').close();openRecord(r)}});
 $('delete-record').addEventListener('click',deleteDetail);$('export-csv').addEventListener('click',exportCSV);
 $('backup-open').addEventListener('click',()=>{$('settings-dialog').close();openBackup()});
 $('download-backup').addEventListener('click',downloadBackup);$('confirm-backup').addEventListener('click',confirmBackup);
 $('restore-pick').addEventListener('click',()=>$('restore-file').click());$('restore-file').addEventListener('change',e=>{const f=e.target.files?.[0];e.target.value='';restoreBackup(f)});
 $('reminder-later').addEventListener('click',()=>{snoozeBackup();$('backup-reminder').close()});
 $('reminder-now').addEventListener('click',()=>{$('backup-reminder').close();openBackup()});
 $('backup-reminder').addEventListener('cancel',()=>snoozeBackup());
 $('backup-dialog').addEventListener('close',()=>{if(backupDue())snoozeBackup()});
 document.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>$(b.dataset.close).close()));
 // On reopen/return to foreground, including installed PWA.
 document.addEventListener('visibilitychange',checkReminder);window.addEventListener('focus',checkReminder);
 setInterval(checkReminder,60000);updateArchiveUI();checkReminder();
}

render();save();setupVersion();setupHistory();
if(location.protocol!=='file:'&&typeof history!=='undefined'){const clean=new URL(location.href);if(clean.searchParams.has('_hana_upgrade')){clean.searchParams.delete('_hana_upgrade');history.replaceState(null,'',clean.href)}}
if('serviceWorker' in navigator&&location.protocol!=='file:')window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(()=>{}));
