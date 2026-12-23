const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const store={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{v===null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){}}};
const d6=()=>{const a=new Uint8Array(1);do{crypto.getRandomValues(a)}while(a[0]>=252);return a[0]%6+1};
const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
const PIPS={1:[4],2:[2,6],3:[2,4,6],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]};
const die=(v,cls='')=>`<span class="die ${cls}" role="img" aria-label="${v||'кубик'}">${[0,1,2,3,4,5,6,7,8].map(i=>`<i${v&&PIPS[v].includes(i)?' class="on"':''}></i>`).join('')}</span>`;
const int=(el,min,max)=>Math.min(max,Math.max(min,Math.round(+el.value)||0));

/* ---------- сложность и бросок ---------- */
const DIFF=['','Обычный человек','Человек с развитой физической подготовкой или развитым образованием','Специалист в этой области','Эксперт в этой области','Мастер в этой области','Сверхчеловек','Развитый сверхчеловек','Полубог','Сущность, близкая к божественной','Бог'];
$('#dtable').innerHTML=DIFF.slice(1).map((t,i)=>`<button type="button" class="drow" data-diff="${i+1}"><b>${i+1}</b><span>${i+1}d6<small>макс. ${(i+1)*6}</small></span><span>${t}</span></button>`).join('');

const dIn=$('#d-in'), sIn=$('#s-in');
const diff=()=>int(dIn,1,20), skill=()=>int(sIn,0,120);
let attempt=0, sixes=0, spin=null, growT=Math.min(6,Math.max(1,+store.get('sofo-grow')||6));

function chance(n,thr){
  let p=[1];
  for(let i=0;i<n;i++){const q=Array(p.length+6).fill(0);p.forEach((v,s)=>{for(let f=1;f<=6;f++)q[s+f]+=v/6});p=q}
  return p.reduce((a,v,s)=>s>thr?a+v:a,0);
}
const pct=p=>p>=1-1e-9?'100%':p<=1e-12?'0%':p<.01?'<1%':p>.99?'>99%':Math.round(p*100)+'%';

function odds(){
  const n=diff(), k=skill(), thr=6*n-k;
  const p=[0,1,2].map(i=>chance(n+i,6*(n+i)-k));
  $('#dname').textContent=DIFF[n]||'За пределами таблицы';
  $('#thr').textContent=thr;
  $('#p1').textContent=pct(p[0]);
  $('#p3').textContent=pct(1-(1-p[0])*(1-p[1])*(1-p[2]));
  $('#hint').textContent=`${6*n} − ${k} = ${thr}. `+(k===0?'При навыке 0 порог равен максимуму кубов, выбросить больше нельзя.':thr<n?'Порог ниже минимума на кубах, успех гарантирован.':`Нужно выбросить ${thr+1} или больше.`);
  $('#rollBtn').textContent=`Бросить ${n}d6`;
  $$('.drow').forEach(r=>r.setAttribute('aria-pressed',+r.dataset.diff===n));
}
function drawGrow(){
  $('#gt').value=growT+'+';
  const b=$('#growBtn');
  b.hidden=sixes<1;
  b.textContent=`Перекинуть шестёрку (нужно ${growT}+)`+(sixes>1?`, ещё ${sixes}`:'');
}
function resetCheck(){
  clearInterval(spin);spin=null;attempt=0;sixes=0;
  $('#tray').classList.remove('rolling');
  $('#tray').innerHTML=Array(diff()).fill(die(0,'blank')).join('');
  $('#verdict').textContent='';$('#growMsg').textContent='';
  $('#retryBtn').hidden=true;
  store.set('sofo-d',diff());store.set('sofo-s',skill());
  odds();drawGrow();
}
function roll(){
  if(spin)return;
  const n=diff()+attempt, tray=$('#tray'), vals=Array.from({length:n},d6);
  $('#verdict').textContent='';$('#retryBtn').hidden=true;
  const finish=()=>{
    clearInterval(spin);spin=null;tray.classList.remove('rolling');
    const thr=6*n-skill(), sum=vals.reduce((a,b)=>a+b,0), ok=sum>thr;
    tray.innerHTML=vals.map(v=>die(v,v===6?'six':'')).join('');
    let text=ok?`<b class="ok">Успех</b>${sum} выше порога ${thr}`:`<b class="bad">Провал</b>${sum} не выше порога ${thr}`;
    if(!ok&&attempt<2){const r=$('#retryBtn');r.hidden=false;r.textContent=`Повторить со сложностью ${n+1}`;text+=`. Повторов осталось: ${2-attempt}`}
    else if(!ok)text+='. Повторы закончились';
    $('#verdict').innerHTML=text;
    sixes+=vals.filter(v=>v===6).length;drawGrow();
  };
  if(still){finish();return}
  tray.classList.add('rolling');
  let t=0;
  spin=setInterval(()=>{tray.innerHTML=vals.map(()=>die(d6())).join('');if(++t>7)finish()},70);
}
$('#rollBtn').onclick=()=>{if(spin)return;attempt=0;roll()};
$('#retryBtn').onclick=()=>{if(spin)return;attempt++;roll()};
$$('[data-step]').forEach(b=>b.onclick=()=>{const el=$('#'+b.dataset.step);el.value=Math.min(+el.max,Math.max(+el.min,(+el.value||0)+ +b.dataset.by));resetCheck()});
[dIn,sIn].forEach(el=>el.onchange=()=>{el.value=int(el,+el.min,+el.max);resetCheck()});
$$('.drow').forEach(r=>r.onclick=()=>{dIn.value=r.dataset.diff;resetCheck();$('#roller').scrollIntoView({behavior:'smooth'})});
const setGrow=v=>{growT=Math.min(6,Math.max(1,v));store.set('sofo-grow',growT);drawGrow()};
$('#gDown').onclick=()=>setGrow(growT-1);
$('#gUp').onclick=()=>setGrow(growT+1);
$('#growBtn').onclick=()=>{
  if(sixes<1||spin)return;
  const r=d6();sixes--;let msg;
  if(r>=growT){sIn.value=Math.min(120,skill()+1);store.set('sofo-s',skill());setGrow(6);odds();msg=`<span><b class="ok">Навык вырос до ${skill()}!</b></span>`}
  else{setGrow(growT-1);msg=`<span>Пока не растёт. В следующий раз нужно ${growT}+.</span>`}
  $('#growMsg').innerHTML=die(r,r===6?'sm six':'sm')+msg;
};

/* ---------- калькуляторы ---------- */
function passive(){const v=int($('#pv'),0,999),n=Math.floor(v/7);$('#po').textContent=`Пассивных умений: ${n}. Следующее при ${7*(n+1)}.`}
function chain(){
  const s=int($('#c0'),0,999),a=int($('#c1'),0,999),b=int($('#c2'),0,999);
  const b1=Math.floor(s/4),t1=a+b1,b2=Math.floor(t1/4);
  $('#o0').textContent=`Бонус вниз: +${b1}`;
  $('#o1').innerHTML=`<i class="w">${a}</i> <i class="g">+${b1}</i> = ${t1}`;
  $('#o2').innerHTML=`<i class="w">${b}</i> <i class="g">+${b2}</i> = ${b+b2}`;
  $('#b1').textContent='+'+b1;$('#b2').textContent='+'+b2;
}
$('#pv').oninput=passive;
['#c0','#c1','#c2'].forEach(i=>$(i).oninput=chain);

/* ---------- примеры стартовых бросков ---------- */
const ex=(title,dice,drop,text,res)=>`<div class="card ex3"><span class="label">${title}</span><div class="dice">${dice.map((v,i)=>die(v,drop.includes(i)?'sm drop':'sm')).join('')}</div><span>${text}</span><strong>${res}</strong></div>`;
$('#examples').innerHTML=
  ex('Ситуация 1',[1,3,4],[0,2],'Выпало 1, 3, 4. Убираете 1 и 4.',3)+
  ex('Ситуация 2',[2,4,6],[0,2],'Выпало 2, 4, 4. Перебрасываете одну четвёрку, выпало 6. Убираете 2 и 6.',4)+
  ex('Ситуация 3',[5,5,5],[],'Выпало 5, 5, 5. Три одинаковых.',5);

/* ---------- расы ---------- */
const STATS=[['str','Сила','к силе'],['dex','Ловкость','к ловкости'],['end','Выносливость','к выносливости'],['int','Интеллект','к интеллекту'],['mag','Магия','к магии']];
const RACES=[
  {id:'human',name:'Люди и акдартцы',h:[['Люди',160,190],['Акдартцы',150,180]],b:{str:3,dex:3,end:3,int:3},all:true,text:'Обычные люди и акдартцы составляют большую часть населения. В основном занимают Запад, Восток и Триархию.',map:[['shiron','Запад'],['akdart','Восток'],['triarchy','Триархия']]},
  {id:'nord',name:'Норды',h:[['Рост',180,210]],b:{str:6,end:6},text:'Жители Северных королевств, высокие и атлетичные люди, в основном светловолосые.',map:[['north','Северные королевства на карте']]},
  {id:'orc',name:'Орки',h:[['Рост',200,230]],b:{str:6,dex:6},text:'Кочевники, живут племенами практически везде.'},
  {id:'elf',name:'Эльфы',h:[['Рост',170,200]],b:{dex:6,mag:6},text:'Древняя раса. Населяют Аль-Махар на Западе и почти весь Восток.',map:[['shiron','Аль-Махар'],['akdart','Восток']]},
  {id:'demon',name:'Демониды',h:[['Рост',170,200]],b:{int:3,mag:3},extra:['+3 к огненным навыкам'],traits:['Небольшое сопротивление огню и высоким температурам'],text:'Никто точно не знает, как они появились. Кто-то говорит, что это редкая мутация, кто-то, что это проклятие демонов. Так или иначе, происхождение демонидов забыто вместе с событиями 1500-летней давности.'},
  {id:'shaaris',g:'liz',name:'Ш’аарисы',kind:'Самые мелкие и ловкие ящеры',b:{dex:6},traits:['Молниеносная реакция']},
  {id:'tiranis',g:'liz',name:'Тиранийсы',kind:'Средние ящеры, приближены к обычным людям',b:{end:6},traits:['Второе дыхание']},
  {id:'daris',g:'liz',name:'Дарийсы',kind:'Самые крупные и сильные ящеры',b:{str:6},traits:['Каменная кожа']},
  {id:'kum',g:'beast',name:'Кумы',kind:'Медведи',h:[['Рост',210,240]],b:{str:6,end:6},traits:['Устрашение']},
  {id:'gair',g:'beast',name:'Гаиры',kind:'Лисы',h:[['Рост',170,200]],b:{dex:6,int:6},traits:['Усиленное обоняние']},
  {id:'lagos',g:'beast',name:'Лагосы',kind:'Зайцы',h:[['Рост',160,190]],b:{dex:6,end:6},traits:['Чуткий сон']},
  {id:'sing',g:'beast',name:'Синги',kind:'Пантеры',h:[['Рост',190,220]],b:{dex:6,str:6},traits:['Ночное зрение']},
  {id:'gait',g:'beast',name:'Гаиты',kind:'Коты',h:[['Рост',140,170]],b:{dex:6},traits:['Ночное зрение','Тихое передвижение']},
  {id:'likos',g:'beast',name:'Ликосы',kind:'Волки',h:[['Рост',170,200]],b:{str:6,dex:6},traits:['Слежка']}
];
const hbar=([l,a,b])=>`<div class="height"><span>${l}</span><div class="track" title="Шкала от 140 до 340 см"><i style="left:${(a-140)/2}%;width:${(b-a)/2}%"></i></div><span>${a}–${b} см</span></div>`;
const bonusChips=r=>(r.all?['+3 ко всем стартовым характеристикам']:STATS.filter(([k])=>r.b[k]).map(([k,,to])=>`+${r.b[k]} ${to}`)).concat(r.extra||[]).map(t=>`<span class="chip">${t}</span>`).join('');
const card=r=>`<article class="card race" data-stats="${Object.keys(r.b).join(' ')}"><h3>${r.name}</h3>${r.kind?`<small>${r.kind}</small>`:''}${(r.h||[]).map(hbar).join('')}<div class="chips">${bonusChips(r)}${(r.traits||[]).map(t=>`<span class="chip pas">${t}</span>`).join('')}</div>${r.text?`<p>${r.text}</p>`:''}${r.map?`<div class="maplinks">${r.map.map(([id,l])=>`<button type="button" data-goto="${id}">${l}</button>`).join('')}</div>`:''}</article>`;
$('#raceList').innerHTML=
  `<div class="rgroup"><div class="grid g2">${RACES.filter(r=>!r.g).map(card).join('')}</div></div>`+
  `<div class="rgroup group"><h3>Людоящеры</h3><p>Также древняя раса, обитающая на юго-западе. Ящеры очень разные, есть как 140 см, так и 340 см.</p>${hbar(['Рост',140,340])}<div class="maplinks" style="margin:0 0 14px"><button type="button" data-goto="lizards">Племена ящеров на карте</button></div><div class="grid g3">${RACES.filter(r=>r.g==='liz').map(card).join('')}</div></div>`+
  `<div class="rgroup group"><h3>Зверолюди</h3><div class="grid g3">${RACES.filter(r=>r.g==='beast').map(card).join('')}</div></div>`;
$('#filter').innerHTML=[['','Все']].concat(STATS).map(([k,n])=>`<button type="button" data-f="${k}" aria-pressed="${!k}">${n}</button>`).join('');
$$('#filter button').forEach(b=>b.onclick=()=>{
  const f=b.dataset.f;
  $$('#filter button').forEach(x=>x.setAttribute('aria-pressed',x===b));
  $$('.race').forEach(c=>c.hidden=!!f&&!c.dataset.stats.split(' ').includes(f));
  $$('.rgroup').forEach(g=>g.hidden=![...g.querySelectorAll('.race')].some(c=>!c.hidden));
});

/* ---------- генератор ---------- */
const raceSel=$('#race');
const opt=r=>`<option value="${r.id}">${r.name}${r.kind&&r.g==='beast'?` (${r.kind.toLowerCase()})`:''}</option>`;
raceSel.innerHTML=RACES.filter(r=>!r.g).map(opt).join('')+`<optgroup label="Людоящеры">${RACES.filter(r=>r.g==='liz').map(opt).join('')}</optgroup><optgroup label="Зверолюди">${RACES.filter(r=>r.g==='beast').map(opt).join('')}</optgroup>`;
function rollStat(){
  const d=[d6(),d6(),d6()], log=[];
  if(d[0]===d[1]&&d[1]===d[2])return{d,v:d[0],keep:[0,1,2],log:'Три одинаковых'};
  const i=d.findIndex((x,j)=>d.indexOf(x)!==j);
  if(i>0){const old=d[i];do{d[i]=d6();log.push(d[i])}while(d.some((x,j)=>j!==i&&x===d[i]));log.unshift(old)}
  const order=[0,1,2].sort((a,b)=>d[a]-d[b]);
  return{d,v:d[order[1]],keep:[order[1]],log:log.length?'Переброс: '+log.join(' → '):''};
}
const statDice=r=>r.d.map((v,i)=>die(v,r.keep.includes(i)?'sm':'sm drop')).join('');
let last='';
const emptySheet=()=>{
  $('#sheet').innerHTML=STATS.slice(0,4).map(([,n])=>`<div class="srow"><span class="name">${n}</span><span class="dice">${die(0,'sm blank').repeat(3)}</span><span class="calc"><b>—</b></span></div>`).join('');
  $('#copyBtn').hidden=true;$('#copyArea').hidden=true;$('#copyMsg').textContent='';$('#one').innerHTML='';last='';
};
$('#genBtn').onclick=()=>{
  const race=RACES.find(r=>r.id===raceSel.value), lines=['SoFO · '+race.name];
  $('#sheet').innerHTML=STATS.slice(0,4).map(([k,n])=>{
    const r=rollStat(), bonus=race.b[k]||0, total=r.v+bonus;
    lines.push(`${n}: ${r.v}${bonus?` + ${bonus} (раса) = ${total}`:''}`);
    return `<div class="srow"><span class="name">${n}</span><span class="dice">${statDice(r)}</span><span class="calc">${bonus?`${r.v} <em>+${bonus}</em> =`:''} <b>${total}</b></span><span class="log">${r.log}</span></div>`;
  }).join('');
  const extra=[];
  if(race.b.mag)extra.push(`+${race.b.mag} к магии`);
  extra.push(...(race.extra||[]),...(race.traits||[]));
  if(extra.length){$('#sheet').innerHTML+=`<div class="chips extras">${extra.map(t=>`<span class="chip">${t}</span>`).join('')}</div>`;lines.push('Особенности: '+extra.join(', '))}
  last=lines.join('\n');
  $('#copyBtn').hidden=false;$('#copyArea').hidden=true;$('#copyMsg').textContent='';
};
$('#oneBtn').onclick=()=>{const r=rollStat();$('#one').innerHTML=`<div class="srow"><span class="name">Значение для навыка</span><span class="dice">${statDice(r)}</span><span class="calc"><b>${r.v}</b></span><span class="log">${r.log}</span></div>`};
raceSel.onchange=emptySheet;
$('#copyBtn').onclick=()=>{
  const fallback=()=>{const a=$('#copyArea');a.hidden=false;a.value=last;a.select();$('#copyMsg').textContent='Выделено, скопируйте вручную'};
  try{navigator.clipboard.writeText(last).then(()=>$('#copyMsg').textContent='Скопировано',fallback)}catch(e){fallback()}
};

/* ---------- предметы ---------- */
const TIERS=[
  ['IX','Мусор и хлам','#9c8b7b','Старые, сломанные или недоработанные предметы, которые не дают никаких преимуществ своему обладателю.'],
  ['VIII','Очень низкое качество','#bd8874','Такие предметы могут быть неэффективными или даже опасными в бою. Их использование может оказаться роковым для персонажа.'],
  ['VII','Низкое качество','#a3a9b5','Могут быть несостоятельными в бою. Однако если вы не можете найти ничего лучше, они могут быть полезны.'],
  ['VI','Обычное качество','#e4e7ef','Хорошо сбалансированы по цене и эффективности. Полезны начинающим игрокам и тем, кто не может позволить себе более качественные предметы.'],
  ['V','Хорошее качество','#72d18c','Могут быть более дорогими, но дают большие преимущества в бою. Эти предметы могут быть ценными для опытных игроков.'],
  ['IV','Отличное качество','#63a9ff','Дают большие преимущества в бою и могут быть очень ценными. Могут стать лучшим выбором для серьёзных игроков.'],
  ['III','Мастерское качество','#b58cff','Имеют скрытые эффекты и могут быть особенно полезны в определённых ситуациях. Стоимость может быть высокой, но в руках опытного игрока они могут стоить своей цены.'],
  ['II','Легендарные','#ffb84d','Имеют скрытые эффекты и дают большие преимущества в бою. Могут быть связаны с историческими личностями, легендарными существами или эпическими моментами мира игры. Могут быть созданы из редких и мощных материалов, а их крафт может потребовать специальных навыков или редких ресурсов.'],
  ['I','Божественные и демонические','#ff6478','Редкие и мощные предметы, которые обладают магическими свойствами и дают обладателю вечную жизнь. Их могут создать только могущественные боги или демоны. Скрытые эффекты дают игроку мощные возможности и бонусы, недоступные с обычными предметами. Божественные предметы могут усиливать способности персонажа, повышать здоровье и выносливость, позволять использовать сверхъестественные силы и даже даровать связь с божественным миром. Обычно они связаны с божествами, которые даруют их самым преданным последователям.']
];
$('#tiers').innerHTML=TIERS.map(([n,t,c,d],i)=>`<li class="tier${i>6?' glow':''}" style="--c:${c}"><div class="rank">${n}<small>TIER</small></div><div><h3>${t}</h3><p>${d}</p></div></li>`).join('');

/* ---------- карта ---------- */
const FACTIONS=[
  {id:'north',name:'Объединённые Королевства Севера',c:'#eef1f8',cap:'Винтерхольм',more:'Велуга, Йорборг',box:[380,0,1350,590]},
  {id:'shiron',name:'Западная Империя Широн',c:'#e070ea',cap:'Ламанчес',more:'Аль-Махар, Кирос',box:[0,240,600,980]},
  {id:'akdart',name:'Восточная Империя Акдарт',c:'#ff6266',cap:'Хоринис',more:'Каирн, Тунис',box:[860,0,2000,800]},
  {id:'triarchy',name:'Святая Триархия',c:'#55a5ff',cap:'Иерусалим',more:'Суно, Скитт, Храм Молчания',box:[370,650,1190,1210]},
  {id:'free',name:'Вольные Земли',c:'#8f96aa',cap:'Хефт',more:'Хастфорт, Дороб',box:[1130,640,2000,1320]},
  {id:'afir',name:'Афирский Султанат',c:'#a779ff',cap:'Ноафир',more:'Шарит, остров Ванвилат',box:[500,1080,2000,1500]},
  {id:'lizards',name:'Племена ящеров',c:'#5ecb6a',cap:'Аро-Даро',more:'',box:[0,1050,420,1500]}
];
$('#factions').innerHTML=FACTIONS.map(f=>`<button type="button" class="faction" style="--c:${f.c}" data-goto="${f.id}" aria-pressed="false"><strong><i class="dot"></i>${f.name}</strong><span>Столица: ${f.cap}</span>${f.more?`<span>Также на карте: ${f.more}</span>`:''}</button>`).join('');
const MW=2048, MH=1536, K=1.024, mv=$('#mapview'), mi=$('#mapimg'), mw=$('#mapwrap');
let s=0,x=0,y=0,smin=1,pending=null;
function apply(){
  const cw=mv.clientWidth,ch=mv.clientHeight;if(!cw||!ch)return;
  smin=Math.min(cw/MW,ch/MH);s=Math.min(Math.max(s,smin),1.6);
  const w=MW*s,h=MH*s;
  x=w<=cw?(cw-w)/2:Math.min(0,Math.max(cw-w,x));
  y=h<=ch?(ch-h)/2:Math.min(0,Math.max(ch-h,y));
  mi.style.transform=`translate(${x}px,${y}px) scale(${s})`;
  mv.style.touchAction=(s>smin*1.02||mw.classList.contains('full'))?'none':'pan-y';
}
const fly=()=>{mi.classList.add('fly');setTimeout(()=>mi.classList.remove('fly'),600)};
function fitMap(){s=0;apply();$$('.faction').forEach(b=>b.setAttribute('aria-pressed','false'))}
function zoomAt(px,py,f){const ns=Math.min(Math.max(s*f,smin),1.6),k=ns/s;x=px-(px-x)*k;y=py-(py-y)*k;s=ns;apply()}
function focusFaction(id){
  const [a,b,c,d]=FACTIONS.find(f=>f.id===id).box, cw=mv.clientWidth, ch=mv.clientHeight;
  s=Math.min(Math.max(Math.min(cw/((c-a)*K),ch/((d-b)*K)),smin),1.6);
  x=cw/2-(a+c)/2*K*s;y=ch/2-(b+d)/2*K*s;
  fly();apply();
  $$('.faction').forEach(e=>e.setAttribute('aria-pressed',e.dataset.goto===id));
}
const local=e=>{const r=mv.getBoundingClientRect(),z=r.width/mv.offsetWidth||1;return{x:(e.clientX-r.left)/z,y:(e.clientY-r.top)/z}};
const pts=new Map();
mv.addEventListener('pointerdown',e=>{pts.set(e.pointerId,local(e));mv.setPointerCapture(e.pointerId)});
mv.addEventListener('pointermove',e=>{
  const prev=pts.get(e.pointerId);if(!prev)return;
  const p=local(e);
  if(pts.size===1){x+=p.x-prev.x;y+=p.y-prev.y;apply()}
  else if(pts.size===2){
    const o=[...pts].find(([id])=>id!==e.pointerId)[1];
    const d0=Math.hypot(prev.x-o.x,prev.y-o.y),d1=Math.hypot(p.x-o.x,p.y-o.y);
    x+=(p.x-prev.x)/2;y+=(p.y-prev.y)/2;
    if(d0>0)zoomAt((p.x+o.x)/2,(p.y+o.y)/2,d1/d0);
  }
  pts.set(e.pointerId,p);
});
['pointerup','pointercancel','lostpointercapture'].forEach(t=>mv.addEventListener(t,e=>pts.delete(e.pointerId)));
mv.addEventListener('wheel',e=>{
  if(s<=smin*1.001&&e.deltaY>0&&!mw.classList.contains('full'))return;
  e.preventDefault();
  const p=local(e);zoomAt(p.x,p.y,Math.exp(-e.deltaY*(e.deltaMode===1?.05:.0015)));
},{passive:false});
mv.addEventListener('dblclick',e=>{const p=local(e);fly();zoomAt(p.x,p.y,1.8)});
$('#zin').onclick=()=>{fly();zoomAt(mv.clientWidth/2,mv.clientHeight/2,1.5)};
$('#zout').onclick=()=>{fly();zoomAt(mv.clientWidth/2,mv.clientHeight/2,1/1.5)};
$('#zfit').onclick=()=>{fly();fitMap()};
function setFull(on){
  mw.classList.toggle('full',on);
  document.documentElement.style.overflow=on?'hidden':'';
  $('#zfull').textContent=on?'Свернуть':'Развернуть';
}
$('#zfull').onclick=()=>setFull(!mw.classList.contains('full'));
addEventListener('keydown',e=>{if(e.key==='Escape')setFull(false)});
new ResizeObserver(()=>{if(!mv.clientWidth)return;fitMap();if(pending){focusFaction(pending);pending=null}}).observe(mv);
$('.t-map').style.backgroundImage=`linear-gradient(180deg,rgba(7,8,11,.2),rgba(7,8,11,.93)),url("${mi.src}")`;

/* ---------- навигация и режим экрана ---------- */
const VIEWS=['home','rules','character','races','items','world'];
const current=()=>{const v=location.hash.slice(1);return VIEWS.includes(v)?v:'home'};
let jump=null;
function route(){
  const v=current();
  setFull(false);
  $$('.view').forEach(e=>e.hidden=e.id!=='v-'+v);
  $$('[data-nav]').forEach(a=>a.dataset.nav===v?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
  scrollTo({top:0,behavior:'instant'});
  if(jump){const el=document.getElementById(jump);jump=null;requestAnimationFrame(()=>el.scrollIntoView({behavior:'instant'}))}
}
function go(view,id){
  if(current()===view){id?document.getElementById(id).scrollIntoView({behavior:'smooth'}):scrollTo({top:0,behavior:'smooth'});return}
  jump=id||null;location.hash=view;
}
document.addEventListener('click',e=>{
  const j=e.target.closest('[data-jump]'), g=e.target.closest('[data-goto]'), a=e.target.closest('a[href^="#"]');
  if(j){e.preventDefault();const id=j.dataset.jump;go(document.getElementById(id).closest('.view').id.slice(2),id)}
  else if(g){
    const id=g.dataset.goto;
    if(current()==='world'){focusFaction(id);mw.scrollIntoView({behavior:'smooth',block:'nearest'})}
    else{pending=id;go('world')}
  }
  else if(a&&a.getAttribute('href').slice(1)===current())scrollTo({top:0,behavior:'smooth'});
});
addEventListener('hashchange',route);

const autoMode=()=>innerWidth<860?'phone':'pc';
let forced=store.get('sofo-mode'), lastW=innerWidth;
function applyMode(){
  const mode=forced==='phone'||forced==='pc'?forced:autoMode();
  document.documentElement.dataset.mode=mode;
  document.body.style.zoom=mode==='pc'&&innerWidth<860?innerWidth/960:'';
  $$('[data-set]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.set===mode));
}
$$('[data-set]').forEach(b=>b.onclick=()=>{forced=b.dataset.set===autoMode()?null:b.dataset.set;store.set('sofo-mode',forced);applyMode()});
addEventListener('resize',()=>{if(innerWidth!==lastW){lastW=innerWidth;applyMode()}});

dIn.value=+store.get('sofo-d')||2;
sIn.value=store.get('sofo-s')??5;
applyMode();resetCheck();passive();chain();emptySheet();route();
