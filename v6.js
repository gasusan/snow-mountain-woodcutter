window.__SMW_V6_BUILD__='6.0.9';
/* Snow Mountain Woodcutter v6.0 - Seasonal World & Endgame Systems
   Additive migration: all new progress lives under save.v6; existing v5/v4 fields remain intact. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const fmt = n => Math.floor(Number(n || 0)).toLocaleString('ja-JP');
  const num = (n, d=0) => Number.isFinite(Number(n)) ? Number(n) : d;
  const note = msg => { if (typeof window.toast === 'function') window.toast(msg); };
  const persist = () => { if (typeof window.save === 'function') window.save(); };
  const original = {
    chop: window.chop || (typeof chop === 'function' ? chop : null),
    renderForest: window.renderForest || (typeof renderForest === 'function' ? renderForest : null),
    renderScene: window.renderScene || (typeof renderScene === 'function' ? renderScene : null),
    damage: window.damage || (typeof damage === 'function' ? damage : null),
    saleMult: window.saleMult || (typeof saleMult === 'function' ? saleMult : null),
    gainXp: window.gainXp || (typeof gainXp === 'function' ? gainXp : null),
    checkAchievements: window.checkAchievements || (typeof checkAchievements === 'function' ? checkAchievements : null)
  };
  const state = () => {
    s.v6 = s.v6 && typeof s.v6 === 'object' ? s.v6 : {};
    const v = s.v6;
    v.eventWood = v.eventWood && typeof v.eventWood === 'object' ? v.eventWood : {};
    v.eventTrees = v.eventTrees && typeof v.eventTrees === 'object' ? v.eventTrees : {};
    v.eventPets = Array.isArray(v.eventPets) ? v.eventPets : [];
    v.magicItems = v.magicItems && typeof v.magicItems === 'object' ? v.magicItems : {};
    v.magicPets = Array.isArray(v.magicPets) ? v.magicPets : [];
    v.magicFish = v.magicFish && typeof v.magicFish === 'object' ? v.magicFish : {};
    v.magicFurniture = Array.isArray(v.magicFurniture) ? v.magicFurniture : [];
    v.magicWoodOwned = Array.isArray(v.magicWoodOwned) ? v.magicWoodOwned : [];
    v.magicSpins = num(v.magicSpins);
    v.divineAxeLevel = num(v.divineAxeLevel);
    v.boss = v.boss && typeof v.boss === 'object' ? v.boss : {active:false,defeated:false};
    // Migrate an unfinished legacy phase-based boss encounter without touching other save data.
    if(v.boss.active && !v.boss.bossName){v.boss={active:false,defeated:false};}
    v.selectedRegion = v.selectedRegion || 'snowfield';
    v.eventClaims = v.eventClaims && typeof v.eventClaims === 'object' ? v.eventClaims : {};
    if (!Array.isArray(s.woodBy)) s.woodBy = [];
    while (s.woodBy.length < woods.length) s.woodBy.push(0);
    s.v6 = v;
    return v;
  };
  const v5Keys=new Set(['summitPoints','summitCount','villageLevel','houseLevel','researchPoints','bossWins','legendAxeLevel']);
  const v = new Proxy({}, {get:(_t,k)=>v5Keys.has(k)?(s.v5?.[k]??0):state()[k],set:(_t,k,value)=>{if(v5Keys.has(k)){s.v5=s.v5||{};s.v5[k]=value;}else state()[k]=value;return true;}});

  // Permanent content additions. These are appended so every old wood index remains unchanged.
  const newWoods = [
    {name:'深雪杉',icon:'🌲',hp:2600000,value:280000,xp:32000,unlock:135},
    {name:'白銀神樹',icon:'🌨️',hp:6200000,value:720000,xp:68000,unlock:165},
    {name:'天穹の古木',icon:'🌌',hp:15000000,value:1900000,xp:145000,unlock:200}
  ];
  const eventTrees = [
    {id:'newyear',name:'初暁の松',icon:'🎍',hp:4200000,value:0,xp:50000,planks:2500,months:[1],currency:'初暁の木片'},
    {id:'summer',name:'陽炎ヤシ',icon:'🌴',hp:5600000,value:0,xp:65000,planks:6500,months:[8],currency:'陽炎の木片'},
    {id:'halloween',name:'宵闇のカボチャ樹',icon:'🎃',hp:8200000,value:0,xp:90000,planks:15000,months:[10],currency:'宵闇の木片'},
    {id:'christmas',name:'聖夜の樅',icon:'🎄',hp:12000000,value:0,xp:140000,planks:35000,months:[12],currency:'聖夜の木片'}
  ];
  const magicTrees = [
    {id:'astral_pine',name:'星界の黒松',icon:'🌠',hp:22000000,xp:180000},
    {id:'rune_tree',name:'魔紋樹',icon:'🔮',hp:36000000,xp:260000},
    {id:'void_wood',name:'虚空の樹',icon:'🌑',hp:65000000,xp:420000},
    {id:'world_heart',name:'世界心樹',icon:'💠',hp:120000000,xp:700000}
  ];
  const allExtra = [...newWoods, ...eventTrees.map(t=>({...t,unlock:999999,seasonal:true})), ...magicTrees.map(t=>({...t,unlock:999999,magic:true}))];
  const baseWoodCount = woods.length;
  allExtra.forEach(w => woods.push(w));
  while (s.woodBy.length < woods.length) s.woodBy.push(0);
  if (typeof axeNames !== 'undefined' && axeNames.length < 11) {
    axeNames.push('極光の斧','天穹の斧','神代の斧');
    axeCosts.push(7500000,35000000,180000000);
  }

  const seasonForMonth = m => eventTrees.find(t=>t.months.includes(m)) || null;
  const monthName = id => ({newyear:'新年祭',summer:'サマー祭',halloween:'ハロウィン祭',christmas:'クリスマス祭'}[id]||'季節祭');
  function nextEventInfo(){
    const now=new Date(), current=seasonForMonth(now.getMonth()+1);
    if(current)return {active:true,tree:current,days:0};
    let best=null;
    for(let y=now.getFullYear();y<=now.getFullYear()+1;y++) for(const t of eventTrees){
      const start=new Date(y,t.months[0]-1,1,0,0,0,0);
      if(start>now && (!best||start<best.start))best={tree:t,start};
    }
    return {active:false,tree:best.tree,days:Math.ceil((best.start-now)/86400000)};
  }
  const eventPetNames={newyear:'初春の白狐',summer:'潮風イルカ',halloween:'宵闇フクロウ',christmas:'聖夜のトナカイ'};
  const eventPetIcons={newyear:'🦊',summer:'🐬',halloween:'🦉',christmas:'🦌'};
  const eventPetCosts={newyear:1200,summer:2600,halloween:5200,christmas:10000};
  const eventItems={newyear:[['祝いの護符',250],['初日の出ランタン',600]],summer:[['潮騒の貝飾り',500],['真夏の羅針盤',1200]],halloween:[['魔女のランプ',900],['亡霊の仮面',1800]],christmas:[['聖夜のベル',1500],['星降るオーナメント',3000]]};
  function eventPanel(){
    const info=nextEventInfo(),t=info.tree,season=t.id,stock=num(v.eventWood[season]);
    const owned=!!v.eventTrees[season], active=info.active;
    const petOwned=v.eventPets.includes(season);
    const items=eventItems[season]||[];
    return `<section class="v6-panel v6-seasonal"><div class="v6-panel-head"><div><span class="eyebrow">FOUR SEASONS · LIMITED</span><h3>🎊 季節限定イベント</h3></div><span class="v6-status ${active?'live':'sealed'}">${active?'開催中':'封鎖中'}</span></div>
      ${active?`<p class="v6-event-intro">${monthName(season)}開催中！限定樹を木材で解放し、伐採して集めた${t.currency}を限定交換所で使おう。</p>`:`<div class="v6-sealed">🔒 封鎖されています！<b>次のイベントまであと ${info.days} 日</b><small>新年・夏・ハロウィン・クリスマスの月に開放されます。</small></div>`}
      <div class="v6-event-tree"><div class="v6-item-icon">${t.icon}</div><div class="v6-item-copy"><b>${t.name}</b><small>耐久 ${fmt(t.hp)} · 購入 ${fmt(t.planks)} 木材</small><small>${owned?'所持済み':'未入手：イベント期間中のみ購入可能'}</small></div><button class="primary" data-v6="buy-event-tree:${season}" ${!active||owned||num(s.planks)<t.planks?'disabled':''}>${owned?'所持済み':`解放 ${fmt(t.planks)} 木材`}</button></div>
      <div class="v6-currency">${t.currency}：<b>${fmt(stock)}</b></div>
      <div class="v6-exchange"><h4>🎁 限定交換所</h4><div class="v6-exchange-grid"><div class="v6-item"><span>${eventPetIcons[season]}</span><b>${eventPetNames[season]}</b><small>仲間になると攻撃・経験値倍率が上昇</small><button data-v6="event-pet:${season}" ${!active||petOwned||stock<eventPetCosts[season]?'disabled':''}>${petOwned?'仲間にした':`${fmt(eventPetCosts[season])} 木片で交換`}</button></div>${items.map((it,i)=>`<div class="v6-item"><span>${i?'✨':'🎁'}</span><b>${it[0]}</b><small>所持すると売却・経験値倍率が上昇</small><button data-v6="event-item:${season}:${i}" ${!active||v.eventClaims[season+'_'+i]||stock<it[1]?'disabled':''}>${v.eventClaims[season+'_'+i]?'交換済み':`${fmt(it[1])} 木片で交換`}</button></div>`).join('')}</div></div>
      <div class="v6-event-archive">過去に入手した限定樹・ペット・装飾はイベント終了後も保持されます。</div></section>`;
  }
  function magicPanel(){
    const unlocked=num(v.summitCount)>=10, canSpin=num(v.summitPoints)>=10;
    const rewards=[['🌠','星界の黒松','限定木'],['🔮','魔紋樹','限定木'],['🌑','虚空の樹','限定木'],['💠','世界心樹','超希少木'],['🦄','星霊ユニコーン','上級ペット'],['🐉','氷晶竜','上級ペット'],['🦊','オーロラ九尾','上級ペット'],['🦌','ルーン聖鹿','上級ペット'],['🐟','星海の古代魚','限定魚'],['🐋','彗星マグロ','限定魚'],['🪑','星詠みの玉座','限定家具'],['🎹','水晶の大ピアノ','限定家具'],['🪄','魔陣の杖','希少アイテム']];
    return `<section class="v6-panel v6-magic"><div class="v6-panel-head"><div><span class="eyebrow">TEN SUMMITS · ARCANE REWARD</span><h3>🔮 魔陣</h3></div><span class="v6-status ${unlocked?'live':'sealed'}">${unlocked?'解放済み':'未解放'}</span></div>
      ${unlocked?`<p>頂上ポイント10を捧げ、魔陣を起動する。ここでしか出会えない木・ペット・魚・家具・装備が眠っている。</p><div class="v6-wheel-wrap"><div class="v6-wheel" id="v6Wheel"><span>✧</span><b>ARCANA</b><small>MAGIC CIRCLE</small></div><div class="v6-wheel-pointer">▼</div></div><div class="v6-magic-count">累計召喚 <b>${fmt(v.magicSpins)}</b> 回　｜　頂上ポイント <b>${fmt(v.summitPoints)}</b></div><button class="primary v6-spin" data-v6="magic-spin" ${!canSpin?'disabled':''}>頂上ポイント10で魔陣を回す</button><div class="v6-reward-list">${rewards.map(r=>`<span>${r[0]} ${r[1]} <small>${r[2]}</small></span>`).join('')}</div>`:`<div class="v6-sealed">🔒 頂上達成10回で魔陣が解放されます。<b>現在 ${fmt(v.summitCount)} / 10 回</b><small>頂上ポイントを貯めて、限定報酬を狙おう。</small></div>`}</section>`;
  }
  const bosses=[
    {name:'氷牙の巨狼',icon:'🐺',hp:1000,reward:100000,material:'狼王の牙'},
    {name:'氷晶ゴーレム',icon:'🗿',hp:100000,reward:5000000,material:'氷晶の核'},
    {name:'古代樹の守護者',icon:'🌳',hp:1e8,reward:1e9,material:'守護樹の心臓'},
    {name:'天空の氷竜',icon:'🐉',hp:1e12,reward:1e12,material:'天空竜の逆鱗'}
  ];
  function currentBoss(){return bosses[Math.min(3, v.summitPoints>=10?3:v.summitPoints>=5?2:v.summitPoints>=1?1:0)];}
  function bossPanel(){
    const b=currentBoss(), fight=v.boss;
    const active=!!fight.active && fight.bossName===b.name;
    const hp=active?Math.max(0,num(fight.hp,b.hp)):b.hp;
    const pct=active?Math.max(0,Math.min(100,hp/b.hp*100)):100;
    return `<div class="v6-boss-panel"><div class="v6-boss-art">${b.icon}</div><div class="v6-boss-main"><h3>${b.name}</h3><p>攻撃ボタンを押してボスのHPを削ろう。装備・レベル・仲間の強さが攻撃ダメージに反映される。</p><div class="v6-boss-stats">討伐記録 ${fmt(v.bossWins)} 回　｜　討伐報酬 ${fmt(b.reward)} G + ${b.material}</div>
      <div class="v6-boss-hp-label"><b>ボス HP</b><strong>${fmt(hp)} / ${fmt(b.hp)}</strong></div><div class="v6-boss-hp-track"><span style="width:${pct}%"></span></div>
      ${active?`<div class="v6-boss-guide">ボスと交戦中！攻撃を続けて討伐しよう。</div><button class="danger" data-v6="boss-attack">⚔️ 攻撃する</button><button class="secondary" data-v6="boss-retreat">撤退する</button>`:`<div class="v6-boss-guide">${fight.defeated?'討伐成功！報酬を獲得しました。':'準備ができたら討伐を開始しよう。'}</div><button class="primary" data-v6="boss-start">${fight.defeated?'次の挑戦を開始':'討伐を開始'}</button>`}</div></div>`;
  }
  function renderCollections(){
    const magicPetNames={star_unicorn:['星霊ユニコーン','🦄'],ice_dragon:['氷晶竜','🐉'],aurora_fox:['オーロラ九尾','🦊'],rune_deer:['ルーン聖鹿','🦌']};
    const pets=[...v.eventPets.map(id=>({name:eventPetNames[id],icon:eventPetIcons[id],kind:'季節限定'})),...v.magicPets.map(id=>({name:magicPetNames[id]?.[0]||id,icon:magicPetNames[id]?.[1]||'🐾',kind:'魔陣限定'}))];
    const fishes=[...Object.entries(s.v5?.fish||{}).filter(([,n])=>num(n)>0).map(([id,n])=>({name:({ice_trout:'氷結マス',snow_carp:'雪鯉',crystal_fish:'水晶魚',aurora_salmon:'オーロラサーモン',myth_fish:'幻氷魚',glacier_kingfish:'氷河キングフィッシュ',moon_jelly:'月光クラゲ',frost_sturgeon:'霜結チョウザメ',star_whale:'星海クジラ'}[id]||id),count:n,icon:'🐟'})),...Object.entries(v.magicFish).map(([name,count])=>({name,count,icon:'✨'}))];
    const furniture=[...v.magicFurniture.map(name=>({name,kind:'魔陣限定'})),...Object.entries(v.eventClaims).filter(([,owned])=>owned).map(([key])=>({name:(eventItems[key.split('_')[0]]||[])[Number(key.split('_')[1])]?.[0]||'季節限定装飾',kind:'季節限定'})),...Object.keys(s.v5?.discoveries||{}).filter(k=>k.startsWith('decor_')&&s.v5.discoveries[k]).map(k=>({name:['暖炉の灯り','雪山の観葉植物','山の風景画','ふかふかソファ','古代鹿の剥製','星空の天窓'][Number(k.split('_')[1])]||'山小屋の家具',kind:'山小屋'}))];
    const b=bonuses();
    const furnitureDetails = furniture.map(f=>{
      const legacy = f.kind==='山小屋';
      const seasonal = f.kind==='季節限定';
      const effects = legacy
        ? '攻撃力 +1.2% / 売却価格 +2.5% / 経験値 +1.5% / 工場生産 +2.0%'
        : seasonal
          ? '売却価格 +1.8%（季節交換品の所持効果）'
          : '攻撃力 +1.2% / 売却価格 +2.5% / 経験値 +1.5% / 工場生産 +2.0%';
      return `<div class="v6-furniture-detail"><b>🪑 ${f.name}</b><small>${f.kind}</small><p>${effects}</p></div>`;
    }).join('');
    return `<section class="v6-panel v6-collection-panel"><div class="v6-panel-head"><div><span class="eyebrow">COLLECTION & PASSIVE EFFECTS</span><h3>🐾 仲間・魚・家具の効果</h3></div></div><div class="v6-effect-grid"><div><b>攻撃力</b><strong>×${b.damage.toFixed(2)}</strong></div><div><b>売却価格</b><strong>×${b.sale.toFixed(2)}</strong></div><div><b>経験値</b><strong>×${b.xp.toFixed(2)}</strong></div><div><b>工場生産</b><strong>×${b.factory.toFixed(2)}</strong></div></div><div class="v6-effect-explain"><b>家具の倍率ルール</b><p>山小屋家具・魔陣家具は、1種類につき攻撃力 +1.2%、売却価格 +2.5%、経験値 +1.5%、工場生産 +2.0%。同じ家具の重複入手では家具倍率は増えません。</p><p>季節イベント交換品は、交換品1個につき売却価格 +1.8%。家具以外の季節アイテムも含む所持交換品数で計算されます。</p></div><div class="v6-collection-columns"><div><h4>🐾 上級ペット ${pets.length}匹</h4>${pets.length?pets.map(p=>`<span>${p.icon} ${p.name} <small>${p.kind}</small></span>`).join(''):'<small>まだ仲間はいません。季節交換所・魔陣で出会えます。</small>'}</div><div><h4>🐟 魚 ${fishes.length}種</h4>${fishes.length?fishes.map(f=>`<span>${f.icon} ${f.name} ×${fmt(f.count)} <small>所持1匹につき各倍率に加算</small></span>`).join(''):'<small>湖で釣りをして魚を集めよう。</small>'}</div><div><h4>🪑 家具・装飾 ${furniture.length}個</h4>${furniture.length?furnitureDetails:'<small>村・自宅・魔陣・季節イベントで集めよう。</small>'}</div></div></section>`;
  }
  function ensurePanel(){
    const world=$('worldExpansionPanel');
    if(world&&!$('v6-world-systems')){
      const wrap=document.createElement('div');wrap.id='v6-world-systems';wrap.innerHTML=magicPanel();
      world.appendChild(wrap);
    }
    const cabin=$('page-cabin');
    if(cabin&&!$('v6-collection-host')){const petGrid=$('petGrid');const sec=document.createElement('div');sec.id='v6-collection-host';if(petGrid)petGrid.insertAdjacentElement('afterend',sec);else cabin.appendChild(sec);}
    if($('v6-collection-host'))$('v6-collection-host').innerHTML=renderCollections();
    const shop=$('page-shop');
    if(shop&&!$('v6-season-shop')){const sec=document.createElement('div');sec.id='v6-season-shop';shop.appendChild(sec);}
    if($('v6-season-shop'))$('v6-season-shop').innerHTML=eventPanel();
    if($('v6-boss-host'))$('v6-boss-host').innerHTML=bossPanel();
    const forest=$('forestList');
    if(forest&&!$('v6-wood-catalog')){const sec=document.createElement('section');sec.id='v6-wood-catalog';forest.insertAdjacentElement('afterend',sec);}
    if($('v6-wood-catalog'))$('v6-wood-catalog').innerHTML=renderWoodCatalog();
  }
  // v5 renderWorld() replaces worldExpansionPanel.innerHTML on its one-second refresh.
  // Observe that host and restore the v6 panel immediately after each replacement (not on a slow timer).
  const worldHost=$('worldExpansionPanel');
  if(worldHost && typeof MutationObserver!=='undefined'){
    const worldObserver=new MutationObserver(()=>{
      const host=$('worldExpansionPanel');
      if(host && !$('v6-world-systems')) ensurePanel();
    });
    worldObserver.observe(worldHost,{childList:true});
  }
  function renderWoodCatalog(){
    const season=nextEventInfo().tree;
    const rows=eventTrees.map(t=>{const owned=!!v.eventTrees[t.id],idx=baseWoodCount+newWoods.length+eventTrees.indexOf(t);return `<div class="v6-wood-row"><span>${t.icon}</span><div><b>${t.name}</b><small>${owned?'所持済み・いつでも伐採可能':`${monthName(t.id)}限定 · ${fmt(t.planks)}木材で解放`}</small></div><button data-v6="select-event-tree:${t.id}" ${!owned?'disabled':''}>${s.logType===idx?'選択中':'伐採する'}</button></div>`}).join('');
    const magic=magicTrees.map(t=>{const owned=v.magicWoodOwned.includes(t.id),idx=baseWoodCount+newWoods.length+eventTrees.length+magicTrees.indexOf(t);return `<div class="v6-wood-row"><span>${t.icon}</span><div><b>${t.name}</b><small>${owned?'魔陣で入手済み':'魔陣限定・未入手'}</small></div><button data-v6="select-magic-tree:${t.id}" ${!owned?'disabled':''}>${s.logType===idx?'選択中':'伐採する'}</button></div>`}).join('');
    return `<div class="v6-wood-catalog"><h3>🌟 限定木材図鑑</h3><p>未入手の木も一覧に表示。入手前は選択できません。</p>${rows}${magic}</div>`;
  }
  function selectedExtra(){return woods[s.logType]&&woods[s.logType].seasonal?woods[s.logType]:null;}
  function updateScene(){
    const scene=$('page-growth')?.querySelector('.scene')||document.querySelector('.scene');if(!scene)return;
    const region=v.selectedRegion||'snowfield';scene.dataset.region=region;
    const labels={snowfield:'雪山奥地',glacier:'氷河地帯',permafrost:'永久凍土洞窟',ancient:'古代樹の森',sky:'天空の雪原'};
    const head=document.querySelector('.scene-head .eyebrow');if(head)head.textContent=`${labels[region]||'雪山奥地'} · WOODCUTTER`; 
  }
  if(original.renderScene){window.renderScene=function(...args){const r=original.renderScene.apply(this,args);updateScene();return r;};}
  if(original.renderForest){window.renderForest=function(...args){const r=original.renderForest.apply(this,args);const list=$('forestList');if(list){while(list.children.length>baseWoodCount+newWoods.length)list.lastElementChild.remove();}setTimeout(ensurePanel,0);return r;};}
  // Limited trees use their own seasonal log currency, while keeping the old wood and save indexes intact.
  if(original.chop){window.chop=function(...args){
    const w=woods[s.logType];
    if(!w||(!w.seasonal&&!w.magic))return original.chop.apply(this,args);
    const now=Date.now();if(now-s.lastChop<75)return;s.combo=now-s.lastChop<1800?s.combo+1:1;s.lastChop=now;
    let dmg=Math.max(1,Math.floor((window.damage?window.damage():1)));const crit=Math.random()*100<(window.critChance?window.critChance():5);if(crit)dmg=Math.floor(dmg*(window.critDamageMultiplier?window.critDamageMultiplier():2));s.logHp-=dmg;
    const log=$('log');if(log){log.classList.add('hit');setTimeout(()=>log.classList.remove('hit'),100);}
    if(s.logHp<=0){
      if(w.seasonal){const t=eventTrees.find(x=>x.name===w.name);if(t)v.eventWood[t.id]=num(v.eventWood[t.id])+1;}
      if(w.magic){v.magicItems['wood_'+w.name]=num(v.magicItems['wood_'+w.name])+1;}
      s.totalLogs=num(s.totalLogs)+1;s.lifetimeLogs=num(s.lifetimeLogs)+1;s.dailyProgress=num(s.dailyProgress)+1;
      if(window.gainXp)window.gainXp(w.xp);else if(original.gainXp)original.gainXp(w.xp);
      s.logHp=w.hp;note(`${w.name}を伐採！限定素材を獲得！`);if(original.checkAchievements)original.checkAchievements();
    }
    if($('woodName'))$('woodName').textContent=w.icon+' '+w.name;
    if($('logHpText'))$('logHpText').textContent=`耐久 ${Math.max(0,s.logHp)} / ${w.hp}`;
    if($('hpLabel'))$('hpLabel').textContent=`${Math.max(0,s.logHp)} / ${w.hp}`;
    if($('hpBar'))$('hpBar').style.width=Math.max(0,s.logHp/w.hp*100)+'%';
    persist();ensurePanel();
  };}

  // Economy bonuses: fish, furniture, companions and village development all have passive value.
  function bonuses(){
    const magicFishCount=Object.values(v.magicFish).reduce((a,b)=>a+num(b),0);
    const normalFishCount=Object.values(s.v5?.fish||{}).reduce((a,b)=>a+num(b),0);
    const fishCount=magicFishCount+normalFishCount;
    const eventDecor=Object.keys(v.eventClaims).length;
    const legacyDecor=Object.keys(s.v5?.discoveries||{}).filter(k=>k.startsWith('decor_')).length;
    const furniture=v.magicFurniture.length+legacyDecor;
    const petCount=v.magicPets.length+v.eventPets.length+(s.pets||[]).length;
    const arcaneStacks=num(v.magicItems.arcaneAxe);
    const magicWoodCount=v.magicWoodOwned.length;
    const bossMaterials=Object.entries(v.magicItems).filter(([k])=>!k.startsWith('wood_')&&k!=='arcaneAxe').reduce((a,[,n])=>a+num(n),0);
    return {damage:(1+petCount*.018+v.magicPets.length*.045+v.eventPets.length*.025+fishCount*.008+furniture*.012+arcaneStacks*.05+magicWoodCount*.025+bossMaterials*.015)*(1+num(v.divineAxeLevel)*.10),
      sale:1+num(v.villageLevel)*.012+num(v.houseLevel)*.006+eventDecor*.018+furniture*.025,
      xp:1+v.eventPets.length*.03+v.magicPets.length*.06+fishCount*.01+furniture*.015,
      factory:1+num(v.villageLevel)*.015+furniture*.02};
  }
  if(original.damage){window.damage=function(){return Math.floor(original.damage()*bonuses().damage);};}
  if(original.saleMult){window.saleMult=function(){return original.saleMult()*bonuses().sale;};}
  if(original.gainXp){window.gainXp=function(n){return original.gainXp(Math.floor(n*bonuses().xp));};}

  // Seasonal and arcane content actions.
  function doAction(action){
    const parts=action.split(':'),type=parts[0],id=parts[1],info=nextEventInfo();
    if(type==='buy-event-tree'){
      const t=eventTrees.find(x=>x.id===id);if(!t||!info.active||info.tree.id!==id||v.eventTrees[id]||num(s.planks)<t.planks)return;
      s.planks-=t.planks;v.eventTrees[id]=true;note(`${t.name}を解放した！イベント終了後も伐採できるよ。`);
    } else if(type==='select-event-tree'){
      const t=eventTrees.find(x=>x.id===id);if(!t||!v.eventTrees[id])return;
      s.logType=baseWoodCount+newWoods.length+eventTrees.indexOf(t);s.logHp=woods[s.logType].hp;v.selectedRegion=t.id==='summer'?'glacier':'snowfield';note(`${t.name}に切り替えた！`);
    } else if(type==='select-magic-tree'){
      const t=magicTrees.find(x=>x.id===id);if(!t||!v.magicWoodOwned.includes(id))return;
      s.logType=baseWoodCount+newWoods.length+eventTrees.length+magicTrees.indexOf(t);s.logHp=woods[s.logType].hp;note(`${t.name}に切り替えた！`);
    } else if(type==='event-pet'){
      const t=eventTrees.find(x=>x.id===id),cost=eventPetCosts[id];if(!t||!info.active||info.tree.id!==id||v.eventPets.includes(id)||num(v.eventWood[id])<cost)return;
      v.eventWood[id]-=cost;v.eventPets.push(id);note(`${eventPetNames[id]}が仲間になった！攻撃・経験値倍率が上昇！`);
    } else if(type==='event-item'){
      const idx=Number(parts[2]),t=eventTrees.find(x=>x.id===id),item=eventItems[id]?.[idx],key=id+'_'+idx;
      if(!t||!info.active||info.tree.id!==id||!item||v.eventClaims[key]||num(v.eventWood[id])<item[1])return;
      v.eventWood[id]-=item[1];v.eventClaims[key]=true;note(`${item[0]}を獲得！売却倍率が上昇！`);
    } else if(type==='divine-forge'){
      if(num(v.summitCount)<10)return;const cost=Math.floor(5*Math.pow(1.16,num(v.divineAxeLevel))+num(v.divineAxeLevel)*3);if(num(v.researchPoints)<cost)return;v.researchPoints-=cost;v.divineAxeLevel++;note(`新伝説斧・神代の斧 Lv.${v.divineAxeLevel}！攻撃力が上昇！`);
    } else if(type==='magic-spin'){
      if(num(v.summitCount)<10||num(v.summitPoints)<10)return;
      v.summitPoints-=10;v.magicSpins++;setTimeout(()=>{const wheel=$('v6Wheel');if(wheel){wheel.classList.remove('spinning');void wheel.offsetWidth;wheel.classList.add('spinning');}},120);
      const roll=Math.random();let reward;
      if(roll<.30){const t=magicTrees[Math.floor(Math.random()*magicTrees.length)];if(!v.magicWoodOwned.includes(t.id))v.magicWoodOwned.push(t.id);v.magicItems['wood_'+t.name]=num(v.magicItems['wood_'+t.name])+1;reward=`${t.icon} ${t.name}（限定木）`;}
      else if(roll<.52){const pets=[['star_unicorn','星霊ユニコーン','🦄'],['ice_dragon','氷晶竜','🐉'],['aurora_fox','オーロラ九尾','🦊'],['rune_deer','ルーン聖鹿','🦌']];const p=pets[Math.floor(Math.random()*pets.length)];const duplicate=v.magicPets.includes(p[0]);if(!duplicate)v.magicPets.push(p[0]);else v.researchPoints=num(v.researchPoints)+3;reward=`${p[2]} ${p[1]}（上級ペット${duplicate?'・重複分は研究pt+3':''}）`;}
      else if(roll<.72){const fishes=['星海の古代魚','銀河クラゲ','時空の鯉','彗星マグロ','深淵の光魚'];const f=fishes[Math.floor(Math.random()*fishes.length)];v.magicFish[f]=num(v.magicFish[f])+1;reward=`🐟 ${f}（限定魚）`;}
      else if(roll<.90){const furn=['星詠みの玉座','魔導書の書架','天球儀の噴水','水晶の大ピアノ','オーロラの天蓋ベッド','月影の水槽'];const f=furn[Math.floor(Math.random()*furn.length)];const duplicate=v.magicFurniture.includes(f);if(!duplicate)v.magicFurniture.push(f);else v.researchPoints=num(v.researchPoints)+2;reward=`🪑 ${f}（限定家具${duplicate?'・重複分は研究pt+2':''}）`;}
      else{v.magicItems.arcaneAxe=num(v.magicItems.arcaneAxe)+1;reward='🪄 魔陣の杖（希少装備）';}
      note(`魔陣が共鳴した！獲得：${reward}`);
    } else if(type==='boss-start'){
      const b=currentBoss();
      if(v.boss.active)return;
      v.boss={active:true,defeated:false,bossName:b.name,hp:b.hp,maxHp:b.hp};
      note(`${b.name}との戦闘開始！攻撃ボタンでダメージを与えよう。`);
    } else if(type==='boss-attack'){
      const b=currentBoss(),fight=v.boss;
      if(!fight.active||fight.bossName!==b.name||num(fight.hp)<=0)return;
      const teamBonus=1+Math.max(0,(s.pets||[]).length)*.08+num(v.researchPoints)*0.000001;
      const base=Math.max(1,num(window.damage?window.damage():1));
      const power=Math.max(1,Math.floor(base*Math.max(1,num(s.level,1))*5*teamBonus));
      fight.hp=Math.max(0,num(fight.hp)-power);
      if(fight.hp<=0){
        fight.active=false;fight.defeated=true;v.bossWins=num(v.bossWins)+1;
        s.money=num(s.money)+b.reward;v.researchPoints=num(v.researchPoints)+5;
        v.magicItems[b.material]=num(v.magicItems[b.material])+1;
        note(`${b.name}を討伐！ ${fmt(b.reward)}G・研究ポイント5・${b.material}を獲得！`);
      } else note(`${b.name}に ${fmt(power)} ダメージ！ 残りHP ${fmt(fight.hp)}`);
    } else if(type==='boss-retreat'){
      if(v.boss.active){v.boss.active=false;note('ボス戦から撤退した。ダメージは次回に引き継がれません。');}
    } else if(type==='region-scene'){
      if(['snowfield','glacier','permafrost','ancient','sky'].includes(id)){v.selectedRegion=id;note('伐採地を変更した！');}
    } else return false;
    if(window.checkAchievements)window.checkAchievements();
    persist();ensurePanel();updateScene();return true;
  }
  document.addEventListener('click',e=>{const b=e.target.closest('[data-v6]');if(!b)return;e.preventDefault();e.stopPropagation();doAction(b.dataset.v6);},true);
  document.addEventListener('click',e=>{const b=e.target.closest('[data-v5]');if(!b)return;const a=b.dataset.v5;if(a.startsWith('expedition:')){v.selectedRegion=a.split(':')[1];setTimeout(updateScene,0);}});

  // Endless legendary axe progression and richer effect summary.
  function upgradeLegendAxe(){const lv=num(v.legendAxeLevel),cost=Math.floor(3*Math.pow(1.12,lv)+lv*2);if(num(v.researchPoints)<cost)return;v.researchPoints-=cost;v.legendAxeLevel++;note(`星霜の斧がLv.${v.legendAxeLevel}に進化！上限なし。`);persist();}
  // Add a visible endgame control without removing the original forge panel.
  function appendEndgameForge(){const host=$('v6-world-systems');if(!host||$('v6-endless-forge'))return;const el=document.createElement('section');el.id='v6-endless-forge';el.className='v6-panel';el.innerHTML=`<div class="v6-panel-head"><div><span class="eyebrow">ETERNAL LEGENDARY WEAPON</span><h3>🪓 伝説装備・無限鍛造</h3></div><span class="v6-status live">LEVEL ∞</span></div><p>星霜の斧はレベル上限なし。高レベルほど必要研究ポイントが増え、攻撃力も伸び続ける。</p><div class="v6-magic-count">星霜の斧 Lv.<b>${fmt(v.legendAxeLevel)}</b>　｜　研究ポイント <b>${fmt(v.researchPoints)}</b></div><button class="primary" data-v6="endless-forge">星霜の斧を鍛造</button>`;host.appendChild(el);const divine=document.createElement('section');divine.id='v6-divine-forge';divine.className='v6-panel';const cost=Math.floor(5*Math.pow(1.16,num(v.divineAxeLevel))+num(v.divineAxeLevel)*3);const unlocked=num(v.summitCount)>=10;divine.innerHTML=`<div class="v6-panel-head"><div><span class="eyebrow">NEW LEGENDARY AXE · DIVINE</span><h3>⚔️ 神代の斧 Lv.${fmt(v.divineAxeLevel)}</h3></div><span class="v6-status ${unlocked?'live':'sealed'}">${unlocked?'鍛造可能':'頂上10回で解放'}</span></div><p>魔陣の力を宿した新たな伝説斧。強化レベルに上限はなく、攻撃力倍率が積み重なる。</p><div class="v6-magic-count">次の鍛造：研究ポイント ${fmt(cost)}　｜　現在の追加倍率：+${fmt(num(v.divineAxeLevel)*10)}%</div><button class="primary" data-v6="divine-forge" ${!unlocked||num(v.researchPoints)<cost?'disabled':''}>神代の斧を鍛造</button>`;host.appendChild(divine);}
  document.addEventListener('click',e=>{const b=e.target.closest('[data-v6="endless-forge"]');if(!b)return;e.preventDefault();e.stopPropagation();upgradeLegendAxe();ensurePanel();appendEndgameForge();},true);

  // Extend achievements without changing the legacy achievement IDs or rewards.
  if(typeof achievements!=='undefined'){
    const extras=[
      ['season_first','四季を巡る者','季節限定の木を1種類解放｜達成報酬 100,000G','🎊',1],
      ['season_all','四季の守り人','季節限定の木を4種類解放｜達成報酬 100,000G','🌸',4],
      ['magic_one','魔陣の目撃者','魔陣を1回起動｜達成報酬 100,000G','🔮',1],
      ['magic_ten','魔陣の探究者','魔陣を10回起動｜達成報酬 100,000G','✨',10],
      ['boss_hunter','雪山の討伐者','ボスを5回討伐｜達成報酬 100,000G','🐉',5],
      ['arcane_collector','異界の収集家','魔陣限定家具を3種類集める｜達成報酬 100,000G','🪑',3]
    ];extras.forEach(a=>{if(!achievements.some(x=>x[0]===a[0]))achievements.push(a);});
    if(original.checkAchievements){window.checkAchievements=function(){original.checkAchievements();const checks={season_first:Object.keys(v.eventTrees).filter(k=>v.eventTrees[k]).length,season_all:Object.keys(v.eventTrees).filter(k=>v.eventTrees[k]).length,magic_one:v.magicSpins,magic_ten:v.magicSpins,boss_hunter:v.bossWins,arcane_collector:v.magicFurniture.length};for(const a of extras){if(!s.achievements.includes(a[0])&&checks[a[0]]>=a[4]){s.achievements.push(a[0]);s.money+=100000;s.totalEarned=num(s.totalEarned)+100000;note(`実績解除：${a[1]}！ +100,000G`);}}};}
  }

  // Ensure newly acquired content and passive effects are visible in the existing scene.
  const oldRenderAll=window.renderAll;
  if(oldRenderAll)window.renderAll=function(...args){const r=oldRenderAll.apply(this,args);state();setTimeout(()=>{ensurePanel();appendEndgameForge();updateScene();},0);return r;};
  const oldApply=window.applyCloudSave;
  if(oldApply)window.applyCloudSave=function(data){const r=oldApply(data);state();ensurePanel();appendEndgameForge();updateScene();return r;};
  // Keep the base progression and exploration gauges live without rebuilding panels.
  // This runs from v6's own clock so it remains active even if an older tick is replaced.
  function refreshProgressGauges(){
    try {
      const currentXp=Math.max(0,num(s.xp));
      const requiredXp=Math.max(1,num(typeof xpNeed==='function'?xpNeed():1,1));
      const xpPercent=Math.max(0,Math.min(100,currentXp/requiredXp*100));
      const xpBar=$('xpBar'); if(xpBar) xpBar.style.width=xpPercent.toFixed(2)+'%';
      const xpText=$('xpText'); if(xpText) xpText.textContent=`経験値 ${fmt(currentXp)} / ${fmt(requiredXp)}`;
      const topXp=$('xp'); if(topXp) topXp.textContent=`${fmt(currentXp)} / ${fmt(requiredXp)}`;
      const level=$('level'); if(level) level.textContent=String(s.level);
      const points=$('skillPoints'); if(points) points.textContent=`スキルポイント ${fmt(s.skillPoints)}`;

      const start=num(s.exploreStart), end=num(s.exploreEnd), now=Date.now();
      const bar=$('exploreBar'), status=$('exploreStatus'), button=$('exploreBtn');
      if(end>start && end>now){
        const ratio=Math.max(0,Math.min(1,(now-start)/(end-start)));
        if(bar) bar.style.width=(ratio*100).toFixed(2)+'%';
        if(status) status.textContent=`探索中… 残り ${Math.ceil((end-now)/1000)}秒`;
        if(button){button.disabled=true;button.textContent='探索中…';}
      } else if(end>start && end<=now){
        if(bar) bar.style.width='100%';
        if(status) status.textContent='探索完了！';
        if(button){button.disabled=true;button.textContent='探索完了処理中…';}
      } else {
        if(bar) bar.style.width='0%';
        if(status) status.textContent='準備完了';
        if(button){button.disabled=false;button.textContent='探索に出発';}
      }
    } catch(error) {
      console.warn('[progress-gauges] refresh skipped:',error);
    }
  }
  function tick(){state();if(!$('v6-world-systems')||!$('v6-collection-host')||!$('v6-season-shop')||!$('v6-wood-catalog')){ensurePanel();appendEndgameForge();}updateScene();refreshProgressGauges();}
  tick();setInterval(tick,1000);
})();
