'use strict';
const KEY='hana-counter-draft-v1';
const groups=[
 {title:'通常時',note:'自分で回したゲーム数で計算',single:true,items:[{key:'bell',label:'ベル',color:'#f2cc6c'}]},
 {title:'ボーナス中のスイカ',note:'回数を記録',items:[{key:'bigWatermelon',label:'BIG前半スイカ',color:'#74dca0'},{key:'regWatermelon',label:'REGスイカ',color:'#74dca0'}]},
 {title:'BIG後半 サイドランプ',note:'色別出現割合',lamps:true,items:[{key:'sideBlue',label:'青',color:'#7baaff'},{key:'sideYellow',label:'黄',color:'#f1d16d'},{key:'sideGreen',label:'緑',color:'#74dca0'},{key:'sideRed',label:'赤',color:'#fa8392'},{key:'sideRainbow',label:'虹',color:'#b6a1ee',rainbow:true}]},
 {title:'BIG ハイビスカスランプ',note:'色別出現割合',lamps:true,items:[{key:'bigBlue',label:'青',color:'#7baaff'},{key:'bigYellow',label:'黄',color:'#f1d16d'},{key:'bigGreen',label:'緑',color:'#74dca0'},{key:'bigPurple',label:'紫',color:'#c5a1f4'},{key:'bigRainbow',label:'虹',color:'#b6a1ee',rainbow:true}]},
 {title:'REG ハイビスカスランプ',note:'色別出現割合',lamps:true,items:[{key:'regBlue',label:'青',color:'#7baaff'},{key:'regYellow',label:'黄',color:'#f1d16d'},{key:'regGreen',label:'緑',color:'#74dca0'},{key:'regPurple',label:'紫',color:'#c5a1f4'}]},
 {title:'レトロサウンド',note:'発生回数 / 条件回数',items:[{key:'retroTrials',label:'発生条件回数'},{key:'retroHits',label:'発生回数'}],retro:true}
];
const gameKeys=['startG','startBig','startReg','nowG','nowBig','nowReg'];
const keys=[...gameKeys,...groups.flatMap(g=>g.items.map(i=>i.key))];
const defaults=()=>Object.fromEntries(keys.map(k=>[k,0]));
const sanitize=v=>Math.min(999999,Math.max(0,Math.floor(Number(v)||0)));
let state={counts:defaults(),mode:'counter',vibration:true,showBell:true};
let direction=1;
try{const saved=JSON.parse(localStorage.getItem(KEY)||'null');if(saved){for(const k of keys)state.counts[k]=sanitize(saved.counts?.[k]);state.mode=saved.mode==='number'?'number':'counter';state.vibration=saved.vibration!==false;state.showBell=saved.showBell!==false}}catch(e){}
const $=id=>document.getElementById(id);
function save(){try{localStorage.setItem(KEY,JSON.stringify(state));$('save-indicator').textContent='端末内に一時保存'}catch(e){$('save-indicator').textContent='一時保存できません'}}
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
   out+='<div>'+(idx===1&&state.mode==='counter'?tapButton(key,name,'game-tap'):numInput(key,name))+'</div>'
  }
 }
 $('game-fields').innerHTML=out;
}
function tile(item,group){const {key,label,color,rainbow}=item;const style=rainbow?'#b6a1ee':color||'var(--accent)';let out='<div class="count-tile'+(state.mode==='number'?' number-view':'')+'" style="--lamp:'+style+'"><div class="tile-label">'+(group.lamps?'<i class="'+(rainbow?'rainbow':'')+'"></i>':'')+label+'</div>';out+=state.mode==='number'?numInput(key,group.title+' '+label):tapButton(key,group.title+' '+label);if(group.lamps||group.single)out+='<div class="stat" data-stat="'+key+'">—</div>';out+='</div>';return out}
function refreshDirection(){
 $('tap-actions').hidden=state.mode!=='counter';
 $('game-note').textContent=state.mode==='counter'?'打ち始めは直接入力':'台の表示数値を入力';
 document.querySelectorAll('[data-direction]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.direction)===direction)));
 document.querySelectorAll('[data-tap-key]').forEach(b=>{
  b.classList.toggle('subtracting',direction===-1);
  b.setAttribute('aria-label',b.dataset.tapLabel+'を1'+(direction===1?'増やす':'減らす'));
  b.disabled=direction===-1?n(b.dataset.tapKey)<=0:n(b.dataset.tapKey)>=999999;
 });
}
function render(){document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===state.mode)));renderGame();$('count-section').innerHTML=groups.filter(g=>state.showBell||!g.items.some(i=>i.key==='bell')).map(g=>'<section class="panel '+(g.single?'single':'')+'"><div class="section-title"><h2>'+g.title+'</h2><span class="section-note">'+g.note+'</span></div><div class="tile-grid '+(g.lamps?'lamps':'')+'" style="--cols:'+g.items.length+'">'+g.items.map(i=>tile(i,g)).join('')+'</div>'+(g.retro?'<p class="subnote" id="retro-stat">発生割合 —</p>':'')+'</section>').join('');$('vibration').checked=state.vibration;$('show-bell').checked=state.showBell;refresh()}
function refresh(){
 const g=n('nowG')-n('startG'),b=n('nowBig')-n('startBig'),r=n('nowReg')-n('startReg'),valid=g>=0&&b>=0&&r>=0;
 $('game-warning').hidden=valid;
 $('played').innerHTML=valid?g.toLocaleString('ja-JP')+' <small>G</small>':'—';
 $('bonus-total').textContent=valid?'BIG '+b+' / REG '+r:'BIG — / REG —';
 $('big-rate').textContent=valid?rate(g,b):'—';$('reg-rate').textContent=valid?rate(g,r):'—';$('combined-rate').textContent=valid?rate(g,b+r):'—';
 const bellStat=document.querySelector('[data-stat="bell"]');if(bellStat)bellStat.textContent='ベル確率 '+(g>=0?rate(g,n('bell'),2):'—');
 for(const group of groups.filter(g=>g.lamps)){const total=group.items.reduce((s,i)=>s+n(i.key),0);for(const i of group.items)document.querySelector('[data-stat="'+i.key+'"]').textContent=percent(n(i.key),total)}
 const trials=n('retroTrials'),hits=n('retroHits'),retro=$('retro-stat');retro.textContent=hits>trials?'発生回数が条件回数を超えています。':'発生割合 '+percent(hits,trials);retro.classList.toggle('invalid',hits>trials);
 refreshDirection();
}
function update(key,v,fromStep=false){if(!keys.includes(key))return;const value=sanitize(v);if(n(key)===value)return;state.counts[key]=value;if(fromStep){vibrate();const input=document.querySelector('[data-num="'+key+'"]');if(input)input.value=String(value);const el=document.querySelector('[data-value="'+key+'"]');if(el)el.textContent=value;$('announcement').textContent=value+' 回'}refresh();save()}
document.addEventListener('click',e=>{const btn=e.target.closest('button');if(!btn)return;if(btn.dataset.mode){if(state.mode!==btn.dataset.mode){state.mode=btn.dataset.mode;render();save()}return}if(btn.dataset.direction){direction=Number(btn.dataset.direction)===-1?-1:1;refreshDirection();return}if(btn.dataset.tapKey&&!btn.disabled&&state.mode==='counter'){update(btn.dataset.tapKey,n(btn.dataset.tapKey)+direction,true)}});
document.addEventListener('input',e=>{if(e.target.matches('[data-num]')){const input=e.target;if(input.value==='')update(input.dataset.num,0);else if(Number.isFinite(Number(input.value))){const v=sanitize(input.value);if(String(v)!==input.value)input.value=String(v);update(input.dataset.num,v)}}});
document.addEventListener('change',e=>{if(e.target.matches('[data-num]'))e.target.value=String(n(e.target.dataset.num));if(e.target.id==='vibration'){state.vibration=e.target.checked;save()}if(e.target.id==='show-bell'){state.showBell=e.target.checked;render();save()}});
$('settings-open').addEventListener('click',()=>$('settings-dialog').showModal());
$('reset-open').addEventListener('click',()=>$('reset-dialog').showModal());
$('reset-dialog').addEventListener('close',()=>{if($('reset-dialog').returnValue==='confirm'){state.counts=defaults();direction=1;render();save()}$('reset-dialog').returnValue=''});
render();save();
if('serviceWorker' in navigator&&location.protocol!=='file:')window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
