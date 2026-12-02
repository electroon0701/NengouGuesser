const DAY_MS=86400000;
export const SORTING_DIFFICULTIES={
  easy:{label:'イージー',minYearGap:35,maxYearGap:1800,exactDate:false,description:'時代の大きな流れをつかむ。地域も大きくまたいで比較します。'},
  normal:{label:'ノーマル',minYearGap:8,maxYearGap:900,exactDate:false,description:'同じ時代の出来事も混ざる、標準的な歴史横断問題。'},
  hard:{label:'ハード',minYearGap:1,maxYearGap:90,exactDate:false,description:'近い年代が中心。月日情報がある出来事も優先して登場します。'},
  hell:{label:'ヘル',minYearGap:0,maxYearGap:8,exactDate:true,description:'年月日まで登録された出来事から、数日〜数年の差を見抜く最難関。'},
  random:{label:'完全ランダム',minYearGap:0,maxYearGap:Infinity,exactDate:false,description:'条件なし。全問題から一様に抽出します。'}
};

export const SORTING_COUNTRY_GROUPS={
  '日本':['日本'],'中国':['中国'],'朝鮮半島':['東アジア（朝鮮）','韓国','北朝鮮'],'インド':['インド'],'アメリカ合衆国':['アメリカ'],'イギリス':['イギリス'],'フランス':['フランス'],'ドイツ':['ドイツ'],'イタリア':['イタリア','（古代）ローマ'],'ギリシア':['ギリシア','（古代）ギリシア'],'エジプト':['エジプト','（古代）エジプト'],'ロシア・ソ連':['ロシア','ソ連'],'ベトナム':['ベトナム'],'トルコ':['トルコ'],'イラン':['イラン'],'スペイン':['スペイン'],'ポーランド':['ポーランド'],'オーストリア':['オーストリア'],'オランダ':['オランダ'],'メキシコ':['メキシコ'],'ブラジル':['ブラジル'],'インドネシア':['インドネシア'],'タイ':['タイ'],'フィリピン':['フィリピン'],'イスラエル':['イスラエル'],'イラク':['イラク'],'アイルランド':['アイルランド'],'カナダ':['カナダ'],'オーストラリア':['オーストラリア']
};
export function filterSortingQuestions(questions,scope='cross',country='日本'){
  if(scope!=='single')return Array.isArray(questions)?questions:[];
  const aliases=SORTING_COUNTRY_GROUPS[country];
  if(!aliases)throw new Error('一国史の対象国を選択してください。');
  const filtered=(Array.isArray(questions)?questions:[]).filter(q=>aliases.includes(String(q.region||'')) || (country==='日本'&&q.region==='日本'));
  if(!filtered.length)throw new Error(`${country}の問題が見つかりません。地域フィルターを「すべて」にするか、別の国を選んでください。`);
  return filtered;
}
export function historicalYear(q){return q?.era==='BCE'?1-Number(q.year):Number(q?.year)}
export function historicalDay(q){const y=historicalYear(q),m=Number(q?.month)||1,d=Number(q?.day)||1;const date=new Date(0);date.setUTCHours(0,0,0,0);date.setUTCFullYear(y,m-1,d);return Math.floor(date.getTime()/DAY_MS)}
export function compareEvents(a,b){const ay=historicalYear(a),by=historicalYear(b);if(ay!==by)return ay-by;return historicalDay(a)-historicalDay(b)}
const randInt=(n,rng)=>Math.floor(rng()*n);
const shuffle=(items,rng)=>{const a=[...items];for(let i=a.length-1;i>0;i--){const j=randInt(i+1,rng);[a[i],a[j]]=[a[j],a[i]]}return a};
function valid(q){return q&&typeof q.id==='string'&&q.event&&Number.isInteger(Number(q.year))&&['BCE','CE'].includes(q.era)}
function regionKey(q){return String(q.region||q.category||'不明').trim()}
function diversePick(pool,count,rng,allowSameYear=false){
  const ordered=shuffle(pool,rng),picked=[],regions=new Set();
  for(const q of ordered){if(picked.length>=count)break;if(!allowSameYear&&picked.some(x=>historicalYear(x)===historicalYear(q)))continue;const key=regionKey(q);if(regions.has(key))continue;picked.push(q);regions.add(key)}
  if(picked.length<count)for(const q of ordered){if(picked.length>=count)break;if(picked.some(x=>x.id===q.id)||(!allowSameYear&&picked.some(x=>historicalYear(x)===historicalYear(q))))continue;picked.push(q)}
  return picked.length===count?picked:null;
}
function clusterPick(pool,count,config,rng){
  const seeds=shuffle(pool,rng).slice(0,Math.min(config.seedLimit||pool.length,pool.length));let best=null,bestScore=Infinity;
  for(const seed of seeds){const sy=historicalYear(seed),sd=historicalDay(seed),near=pool.filter(q=>q.id!==seed.id&&Math.abs((config.exactDate?historicalDay(q)-sd:historicalYear(q)-sy))<=config.maxDistance&&Math.abs((config.exactDate?historicalDay(q)-sd:historicalYear(q)-sy))>=config.minDistance);
    const chosen=diversePick([seed,...near],count,rng,config.allowSameYear);if(!chosen)continue;
    const dates=chosen.map(q=>config.exactDate?historicalDay(q):historicalYear(q)),span=Math.max(...dates)-Math.min(...dates),unique=new Set(chosen.map(regionKey)).size;
    const score=span-unique*config.regionBonus+(chosen.filter(q=>q.month&&q.day).length===count? -config.dateBonus:0);
    if(score<bestScore){best=chosen;bestScore=score}if(best&&unique>=Math.min(count,4)&&score<=config.targetSpan)break;
  }return best;
}
function hellPick(pool,count,rng,maxDays){
  const seeds=shuffle(pool,rng);let best=null,bestSpan=Infinity,bestRegions=0,candidates=[];
  for(const seed of seeds){const sd=historicalDay(seed),near=pool.filter(q=>q.id!==seed.id&&Math.abs(historicalDay(q)-sd)<=maxDays).sort((a,b)=>Math.abs(historicalDay(a)-sd)-Math.abs(historicalDay(b)-sd));
    const chosen=[seed],regions=new Set([regionKey(seed)]);
    for(const q of near){if(chosen.length>=count)break;const key=regionKey(q);if(regions.has(key))continue;chosen.push(q);regions.add(key)}
    if(chosen.length<count)for(const q of near){if(chosen.length>=count)break;if(chosen.some(x=>x.id===q.id))continue;chosen.push(q);regions.add(regionKey(q))}
    if(chosen.length<count)continue;const days=chosen.map(historicalDay),span=Math.max(...days)-Math.min(...days),regionCount=regions.size;
    if(span<bestSpan||(span===bestSpan&&regionCount>bestRegions)){best=chosen;bestSpan=span;bestRegions=regionCount;candidates=[chosen]}else if(span<=bestSpan+14&&regionCount>=Math.min(count,4)){candidates.push(chosen)}
  }return candidates.length?candidates[randInt(candidates.length,rng)]:best;
}
export function generateSortingRound(questionBank,difficulty='normal',{count=5,rng=Math.random,scope='cross',country='日本'}={}){
  const cfg=SORTING_DIFFICULTIES[difficulty];if(!cfg)throw new Error('未知の難易度です');
  const bank=filterSortingQuestions((Array.isArray(questionBank)?questionBank:[]).filter(valid),scope,country);
  if(difficulty==='random'){
    if(bank.length<count)throw new Error('問題数が足りません');
    const selected=shuffle(bank,rng).slice(0,count);return {difficulty, cards:selected, answerOrder:[...selected].sort(compareEvents).map(q=>q.id), crossRegionCount:new Set(selected.map(regionKey)).size};
  }
  let pool=bank;
  if(difficulty==='hell')pool=bank.filter(q=>Number.isInteger(q.month)&&Number.isInteger(q.day));
  if(pool.length<count)throw new Error(difficulty==='hell'?'年月日まで登録された問題が足りません':'問題数が足りません');
  const config={
    easy:{maxDistance:1800,minDistance:35,exactDate:false,allowSameYear:false,regionBonus:18,dateBonus:0,targetSpan:100},
    normal:{maxDistance:900,minDistance:8,exactDate:false,allowSameYear:false,regionBonus:12,dateBonus:0,targetSpan:80},
    hard:{maxDistance:90,minDistance:1,exactDate:false,allowSameYear:true,regionBonus:8,dateBonus:12,targetSpan:18},
    hell:{maxDistance:365*8,minDistance:1,exactDate:true,allowSameYear:true,regionBonus:20,dateBonus:25,targetSpan:35,seedLimit:pool.length}
  }[difficulty];
  if(scope==='single'){config.regionBonus=0;config.dateBonus=difficulty==='hell'?25:config.dateBonus;}
  let selected=difficulty==='hell'?hellPick(pool,count,rng,365*8):clusterPick(pool,count,config,rng);
  if(!selected&&difficulty==='hell'){
    // Exact-date questions are mandatory; widen the chronological window only if the tighter search cannot fill five cards.
    selected=hellPick(pool,count,rng,365*30);
  }
  if(!selected)selected=diversePick(pool,count,rng,config.allowSameYear);
  if(!selected)throw new Error(`条件に合う問題を${count}件そろえられませんでした。別の難易度をお試しください。`);
  return {difficulty,scope,country:scope==='single'?country:null,cards:selected,answerOrder:[...selected].sort(compareEvents).map(q=>q.id),crossRegionCount:new Set(selected.map(regionKey)).size};
}
export function scoreSortingOrder(answerIds,correctIds){
  if(!Array.isArray(answerIds)||!Array.isArray(correctIds)||correctIds.length<2||answerIds.length!==correctIds.length||new Set(correctIds).size!==correctIds.length||new Set(answerIds).size!==answerIds.length||answerIds.some(id=>!correctIds.includes(id)))return {score:0,correctPairs:0,totalPairs:0,exact:false};
  const pos=new Map(answerIds.map((id,i)=>[id,i]));let correctPairs=0,totalPairs=0,rankPenalty=0;
  for(let i=0;i<correctIds.length;i++)for(let j=i+1;j<correctIds.length;j++){totalPairs++;if(pos.get(correctIds[i])<pos.get(correctIds[j]))correctPairs++}
  correctIds.forEach((id,rank)=>{rankPenalty+=Math.abs(pos.get(id)-rank)});
  const pairRate=correctPairs/totalPairs, maxPenalty=Math.floor(correctIds.length*correctIds.length/2), penaltyRate=rankPenalty/Math.max(1,maxPenalty);
  const score=Math.round(1000*(.8*pairRate+.2*(1-penaltyRate)));
  return {score,correctPairs,totalPairs,exact:correctPairs===totalPairs&&rankPenalty===0};
}
