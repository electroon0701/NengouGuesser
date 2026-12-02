/* Personal learning-record and future badge helpers. No Firebase or UI dependencies. */
(function(global){
  "use strict";
  const BADGE_METRICS = Object.freeze([
    "matchesCompleted", "answers", "yearHits", "exactDateHits", "dateAttempts",
    "standardMatches", "survivalMatches", "senjinMatches", "half_individualMatches", "half_teamMatches", "pokerMatches",
    "firstPlaces", "top3Finishes", "winFinishes", "ssFinishes", "sFinishes", "aFinishes", "incredibleFinishes",
    "standardAnswers", "survivalAnswers", "senjinAnswers", "half_individualAnswers", "half_teamAnswers", "pokerAnswers", "pokerWins",
    "multiplayerFirstPlaces", "multiplayerTies", "sOrBetterFinishes", "perfectHits_basic", "perfectHits_standard", "perfectHits_advanced", "perfectHits_super_advanced", "perfectHits_hell", "perfectYearOnlyHits", "perfectMonthDayHits", "cpuWins_beginner", "cpuWins_exam_candidate", "cpuWins_major", "cpuWins_historian", "cpuWins_god", "uniqueQuestionsEncountered", "playerLevel"
  ]);
  function safeKey(value){
    const bytes=new TextEncoder().encode(String(value??""));
    let binary=""; for(const byte of bytes) binary+=String.fromCharCode(byte);
    return btoa(binary).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/g,"");
  }
  function eventFingerprint(value){
    let hash=14695981039346656037n;
    for(const byte of new TextEncoder().encode(String(value??""))){hash^=BigInt(byte);hash=BigInt.asUintN(64,hash*1099511628211n);}
    return hash.toString(16).padStart(16,"0");
  }
  function normalizeEventFingerprint(value){const text=String(value??"");return /^[0-9a-f]{16}$/.test(text)?text:eventFingerprint(text)}
  function buildAttempt(question, answer, mode, at=Date.now(), officialScore=null){
    if(!question||!answer||!Number.isFinite(Number(answer.year))) return null;
    const correctYear=question.era==="BCE" ? 1-Number(question.year) : Number(question.year);
    const year=Number(answer.year),yearGap=Math.abs(year-correctYear),toleranceYears=correctYear<=0?125:correctYear<=1000?60:correctYear<=1800?25:6,normalizedYearGap=yearGap/toleranceYears,normalizedScore=Math.max(0,Math.min(1000,Math.round(1000/(1+normalizedYearGap)))), officialScoreValue=officialScore!==null&&officialScore!==undefined&&Number.isFinite(Number(officialScore))?Math.max(0,Math.min(1000,Number(officialScore))):null,hasDate=question.month!=null&&question.day!=null&&Number.isInteger(Number(question.month))&&Number.isInteger(Number(question.day));
    const yearHit=year===correctYear;
    const exactDateHit=Boolean(hasDate&&yearHit&&Number(answer.month)===Number(question.month)&&Number(answer.day)===Number(question.day));
    return {
      questionId:String(question.id), mode:String(mode||"unknown"), at:Number(at)||Date.now(),
      guessedYear:year, correctYear, yearGap, normalizedYearGap, normalizedScore:officialScoreValue??normalizedScore, officialScore:officialScoreValue, toleranceYears, yearHit,
      hasDate, guessedMonth:answer.month!=null&&Number.isInteger(Number(answer.month))?Number(answer.month):null,
      guessedDay:answer.day!=null&&Number.isInteger(Number(answer.day))?Number(answer.day):null,
      correctMonth:hasDate?Number(question.month):null, correctDay:hasDate?Number(question.day):null,
      exactDateHit, category:String(question.category||"未設定").slice(0,50),
      period:String(question.period||"未設定").slice(0,50), level:String(question.level||"標準").slice(0,50)
    };
  }
  function mergeQuestionStats(current, incoming, sourceUid){
    const old=current&&typeof current==="object"?current:{};
    const migrated=Array.isArray(old.migratedFrom)?old.migratedFrom:[];
    if(sourceUid&&migrated.includes(sourceUid)) return old;
    const recentMap=new Map();
    for(const item of [...(Array.isArray(old.recentAttempts)?old.recentAttempts:[]),...(Array.isArray(incoming.recentAttempts)?incoming.recentAttempts:[])]){
      if(item&&item.eventId) recentMap.set(item.eventId,item);
    }
    const levelMetrics={...(old.levelMetrics||{})};for(const [level,value] of Object.entries(incoming.levelMetrics||{})){const prev=levelMetrics[level]||{};levelMetrics[level]={attempts:(Number(prev.attempts)||0)+(Number(value.attempts)||0),totalScore:(Number(prev.totalScore)||0)+(Number(value.totalScore)||0),totalNormalizedYearGap:(Number(prev.totalNormalizedYearGap)||0)+(Number(value.totalNormalizedYearGap)||0),totalYearGap:(Number(prev.totalYearGap)||0)+(Number(value.totalYearGap)||0),yearHits:(Number(prev.yearHits)||0)+(Number(value.yearHits)||0)}}
    const out={
      schemaVersion:2,
      questionId:String(old.questionId||incoming.questionId||""),
      attempts:(Number(old.attempts)||0)+(Number(incoming.attempts)||0),
      yearHits:(Number(old.yearHits)||0)+(Number(incoming.yearHits)||0),
      exactDateHits:(Number(old.exactDateHits)||0)+(Number(incoming.exactDateHits)||0),
      dateAttempts:(Number(old.dateAttempts)||0)+(Number(incoming.dateAttempts)||0),
      totalYearGap:(Number(old.totalYearGap)||0)+(Number(incoming.totalYearGap)||0),
      normalizedAttempts:(Number(old.normalizedAttempts)||0)+(Number(incoming.normalizedAttempts)||0),
      totalNormalizedYearGap:(Number(old.totalNormalizedYearGap)||0)+(Number(incoming.totalNormalizedYearGap)||0),
      totalNormalizedScore:(Number(old.totalNormalizedScore)||0)+(Number(incoming.totalNormalizedScore)||0),
      totalOfficialScore:(Number(old.totalOfficialScore)||0)+(Number(incoming.totalOfficialScore)||0),
      officialScoreAttempts:(Number(old.officialScoreAttempts)||0)+(Number(incoming.officialScoreAttempts)||0),
      levelMetrics,
      bestYearGap:Math.min(Number.isFinite(Number(old.bestYearGap))?Number(old.bestYearGap):Infinity,Number.isFinite(Number(incoming.bestYearGap))?Number(incoming.bestYearGap):Infinity),
      lastAttemptAt:Math.max(Number(old.lastAttemptAt)||0,Number(incoming.lastAttemptAt)||0),
      modeCounts:{...(old.modeCounts||{})},
      category:String(old.category||incoming.category||"未設定"),
      period:String(old.period||incoming.period||"未設定"),
      level:String(old.level||incoming.level||"標準"),
      perfectHitsByLevel:Object.fromEntries(["基礎","標準","発展","超発展","ヘル"].map(level=>[level,(Number(old.perfectHitsByLevel?.[level])||0)+(Number(incoming.perfectHitsByLevel?.[level])||0)])),
      perfectYearOnlyHits:(Number(old.perfectYearOnlyHits)||0)+(Number(incoming.perfectYearOnlyHits)||0),
      perfectMonthDayHits:(Number(old.perfectMonthDayHits)||0)+(Number(incoming.perfectMonthDayHits)||0),
      processedEventIds:[...new Set([...(Array.isArray(old.processedEventIds)?old.processedEventIds:[]),...(Array.isArray(incoming.processedEventIds)?incoming.processedEventIds:[])].map(normalizeEventFingerprint))],
      recentAttempts:[...recentMap.values()].sort((a,b)=>(Number(a.at)||0)-(Number(b.at)||0)).slice(-20),
      migratedFrom:sourceUid?[...new Set([...migrated,sourceUid])]:migrated
    };
    for(const [mode,count] of Object.entries(incoming.modeCounts||{})) out.modeCounts[mode]=(Number(out.modeCounts[mode])||0)+(Number(count)||0);
    if(!Number.isFinite(out.bestYearGap)) out.bestYearGap=0;
    return out;
  }
  function buildMatchMetrics(matches){
    const rows=Array.isArray(matches)?matches:Object.values(matches||{});
    const metrics={matchesCompleted:rows.length,firstPlaces:0,top3Finishes:0,multiplayerFirstPlaces:0,multiplayerTies:0,aFinishes:0,sFinishes:0,ssFinishes:0,incredibleFinishes:0};
    for(const match of rows){
      if(!match||typeof match!=="object")continue;
      if(match.mode)metrics[`${match.mode}Matches`]=(metrics[`${match.mode}Matches`]||0)+1;
      const rank=Number(match.rank);
      if(Number.isInteger(rank)&&rank>0){
        if(rank===1)metrics.firstPlaces++;
        if(rank<=3)metrics.top3Finishes++;
        metrics[`rank${rank}Finishes`]=(metrics[`rank${rank}Finishes`]||0)+1;
        if(match.rankKey){metrics[`${match.rankKey}Finishes`]=(metrics[`${match.rankKey}Finishes`]||0)+1;if(match.mode)metrics[`${match.mode}_${match.rankKey}Finishes`]=(metrics[`${match.mode}_${match.rankKey}Finishes`]||0)+1;}
        if(rank===1&&match.mode)metrics[`${match.mode}Wins`]=(metrics[`${match.mode}Wins`]||0)+1;
        if(Number(match.humanParticipantCount)>=2&&(rank===1||match.multiplayerFirstPlace===true))metrics.multiplayerFirstPlaces++;
      }
      if(match.tiedWithHuman===true)metrics.multiplayerTies++;
      for(const level of Array.isArray(match.cpuWins)?match.cpuWins:[])if(typeof level==="string"&&/^[a-z_]+$/.test(level))metrics[`cpuWins_${level}`]=(metrics[`cpuWins_${level}`]||0)+1;
    }
    return metrics;
  }
  function aggregatePerfectHitMetrics(questionStats){
    const metrics={perfectHits_basic:0,perfectHits_standard:0,perfectHits_advanced:0,perfectHits_super_advanced:0,perfectHits_hell:0,perfectYearOnlyHits:0,perfectMonthDayHits:0};
    const levelKeys={"基礎":"basic","標準":"standard","発展":"advanced","超発展":"super_advanced","ヘル":"hell"};
    for(const row of Object.values(questionStats||{})){
      const hits=row?.perfectHitsByLevel||{};
      for(const [level,key] of Object.entries(levelKeys))metrics[`perfectHits_${key}`]+=Number(hits[level])||0;
      metrics.perfectYearOnlyHits+=Number(row?.perfectYearOnlyHits)||0;
      metrics.perfectMonthDayHits+=Number(row?.perfectMonthDayHits)||0;
    }
    return metrics;
  }

  const SUMMARY_SCHEMA_VERSION = 1;
  const SUMMARY_EVENT_WINDOW = 500;
  function emptyAccountSummary(){
    return {schemaVersion:SUMMARY_SCHEMA_VERSION,metrics:{answers:0,yearHits:0,exactDateHits:0,dateAttempts:0,totalYearGap:0,normalizedYearGap:0,normalizedAttempts:0,totalOfficialScore:0,officialScoreAttempts:0,uniqueQuestionsEncountered:0,playerLevel:1},periodMetrics:{},categoryMetrics:{},levelMetrics:{},recentAttempts:[],recentMatches:[],processedStudyEventIds:[],processedMatchIds:[],updatedAt:0};
  }
  function levelFromScore(score){return Math.max(1,Math.floor(Math.sqrt(Math.max(0,Number(score)||0)/500))+1)}
  function buildAccountSummary(questionStats,matches){
    const summary=emptyAccountSummary(),rows=Object.values(questionStats||{}),matchRows=Object.values(matches||{}),m=summary.metrics;
    m.uniqueQuestionsEncountered=rows.length;
    Object.assign(m,buildMatchMetrics(matchRows),aggregatePerfectHitMetrics(questionStats));
    for(const row of rows){
      if(!row||typeof row!=='object')continue;
      m.answers+=(Number(row.attempts)||0);m.yearHits+=(Number(row.yearHits)||0);m.exactDateHits+=(Number(row.exactDateHits)||0);m.dateAttempts+=(Number(row.dateAttempts)||0);m.totalYearGap+=(Number(row.totalYearGap)||0);m.normalizedYearGap+=(Number(row.totalNormalizedYearGap)||0);m.normalizedAttempts+=(Number(row.normalizedAttempts)||0);m.totalOfficialScore+=(Number(row.totalOfficialScore)||0);m.officialScoreAttempts+=(Number(row.officialScoreAttempts)||0);
      for(const [mode,count] of Object.entries(row.modeCounts||{}))m[`${mode}Answers`]=(m[`${mode}Answers`]||0)+(Number(count)||0);
      const period=String(row.period||'未設定'),category=String(row.category||'未設定');
      const pb=summary.periodMetrics[period]||(summary.periodMetrics[period]={attempts:0,hits:0,gap:0,normalizedGap:0,score:0,scoreAttempts:0,normalizedAttempts:0});
      pb.attempts+=Number(row.attempts)||0;pb.hits+=Number(row.yearHits)||0;pb.gap+=Number(row.totalYearGap)||0;pb.normalizedGap+=Number(row.totalNormalizedYearGap)||0;pb.score+=Number(row.totalOfficialScore)||0;pb.scoreAttempts+=Number(row.officialScoreAttempts)||0;pb.normalizedAttempts+=Number(row.normalizedAttempts)||0;
      const cb=summary.categoryMetrics[category]||(summary.categoryMetrics[category]={attempts:0,hits:0,gap:0,normalizedGap:0,score:0,scoreAttempts:0,normalizedAttempts:0});
      cb.attempts+=Number(row.attempts)||0;cb.hits+=Number(row.yearHits)||0;cb.gap+=Number(row.totalYearGap)||0;cb.normalizedGap+=Number(row.totalNormalizedYearGap)||0;cb.score+=Number(row.totalOfficialScore)||0;cb.scoreAttempts+=Number(row.officialScoreAttempts)||0;cb.normalizedAttempts+=Number(row.normalizedAttempts)||0;
      for(const [level,value] of Object.entries(row.levelMetrics||{})){const lb=summary.levelMetrics[level]||(summary.levelMetrics[level]={attempts:0,totalScore:0,totalNormalizedYearGap:0,totalYearGap:0,yearHits:0});lb.attempts+=Number(value.attempts)||0;lb.totalScore+=Number(value.totalScore)||0;lb.totalNormalizedYearGap+=Number(value.totalNormalizedYearGap)||0;lb.totalYearGap+=Number(value.totalYearGap)||0;lb.yearHits+=Number(value.yearHits)||0;}
    }
    summary.recentAttempts=rows.flatMap(row=>(Array.isArray(row?.recentAttempts)?row.recentAttempts:[]).map(a=>({...a,questionId:row.questionId}))).sort((a,b)=>(Number(a.at)||0)-(Number(b.at)||0)).slice(-20);
    summary.recentMatches=matchRows.slice().sort((a,b)=>(Number(a.completedAt)||0)-(Number(b.completedAt)||0)).slice(-20);
    summary.processedStudyEventIds=[...new Set(rows.flatMap(row=>Array.isArray(row?.processedEventIds)?row.processedEventIds:[]).map(normalizeEventFingerprint))].slice(-SUMMARY_EVENT_WINDOW);
    summary.processedMatchIds=matchRows.map(row=>String(row?.matchId||'')).filter(Boolean).map(normalizeEventFingerprint).slice(-SUMMARY_EVENT_WINDOW);
    m.playerLevel=levelFromScore(m.totalOfficialScore);summary.updatedAt=Date.now();return summary;
  }
  function applyStudyEntryToSummary(current,entry,firstEncounter=false){
    const base=current&&current.schemaVersion===SUMMARY_SCHEMA_VERSION?current:emptyAccountSummary(),s={...base,processedStudyEventIds:Array.isArray(base.processedStudyEventIds)?base.processedStudyEventIds:[],recentAttempts:Array.isArray(base.recentAttempts)?base.recentAttempts:[]},id=eventFingerprint(entry?.eventId||'');
    if(!entry?.eventId||s.processedStudyEventIds.includes(id))return s;
    const m={...s.metrics},periodMetrics={...s.periodMetrics},categoryMetrics={...s.categoryMetrics},levelMetrics={...s.levelMetrics};
    m.answers=(Number(m.answers)||0)+1;m.yearHits=(Number(m.yearHits)||0)+(entry.yearHit?1:0);m.exactDateHits=(Number(m.exactDateHits)||0)+(entry.exactDateHit?1:0);m.dateAttempts=(Number(m.dateAttempts)||0)+(entry.hasDate?1:0);m.totalYearGap=(Number(m.totalYearGap)||0)+(Number(entry.yearGap)||0);m.normalizedYearGap=(Number(m.normalizedYearGap)||0)+(Number(entry.normalizedYearGap)||0);m.normalizedAttempts=(Number(m.normalizedAttempts)||0)+1;
    if(Number.isFinite(Number(entry.officialScore))&&entry.officialScore!==null){m.totalOfficialScore=(Number(m.totalOfficialScore)||0)+Number(entry.officialScore);m.officialScoreAttempts=(Number(m.officialScoreAttempts)||0)+1;}
    if(firstEncounter)m.uniqueQuestionsEncountered=(Number(m.uniqueQuestionsEncountered)||0)+1;
    m[`${entry.mode||'unknown'}Answers`]=(Number(m[`${entry.mode||'unknown'}Answers`])||0)+1;
    const period=String(entry.period||'未設定'),category=String(entry.category||'未設定'),level=String(entry.level||'標準');
    for(const [bucket,key] of [[periodMetrics,period],[categoryMetrics,category]]){const v=bucket[key]||(bucket[key]={attempts:0,hits:0,gap:0,normalizedGap:0,score:0,scoreAttempts:0,normalizedAttempts:0});v.attempts++;v.hits+=entry.yearHit?1:0;v.gap+=Number(entry.yearGap)||0;v.normalizedGap+=Number(entry.normalizedYearGap)||0;v.normalizedAttempts++;if(Number.isFinite(Number(entry.officialScore))&&entry.officialScore!==null){v.score+=Number(entry.officialScore);v.scoreAttempts++;}}
    const lv=levelMetrics[level]||(levelMetrics[level]={attempts:0,totalScore:0,totalNormalizedYearGap:0,totalYearGap:0,yearHits:0});lv.attempts++;lv.totalYearGap+=Number(entry.yearGap)||0;lv.totalNormalizedYearGap+=Number(entry.normalizedYearGap)||0;lv.yearHits+=entry.yearHit?1:0;if(Number.isFinite(Number(entry.officialScore))&&entry.officialScore!==null)lv.totalScore+=Number(entry.officialScore);
    const perfectEligible=entry.badgePerfectEligible!==false&&(entry.questionHasDate===true?entry.exactDateHit===true:entry.yearHit===true);
    if(perfectEligible){const key=({基礎:'basic',標準:'standard',発展:'advanced',超発展:'super_advanced',ヘル:'hell'})[level];if(key)m[`perfectHits_${key}`]=(Number(m[`perfectHits_${key}`])||0)+1;if(entry.questionHasDate===true)m.perfectMonthDayHits=(Number(m.perfectMonthDayHits)||0)+1;else m.perfectYearOnlyHits=(Number(m.perfectYearOnlyHits)||0)+1;}
    m.playerLevel=levelFromScore(m.totalOfficialScore);
    const recent=[...(Array.isArray(s.recentAttempts)?s.recentAttempts:[]),{eventId:id,questionId:String(entry.questionId||''),mode:String(entry.mode||'unknown'),at:Number(entry.at)||Date.now(),guessedYear:entry.guessedYear,correctYear:entry.correctYear,yearGap:entry.yearGap,normalizedYearGap:entry.normalizedYearGap,officialScore:entry.officialScore??null,yearHit:Boolean(entry.yearHit),guessedMonth:entry.guessedMonth??null,guessedDay:entry.guessedDay??null,exactDateHit:Boolean(entry.exactDateHit)}].slice(-20);
    return {...s,metrics:m,periodMetrics,categoryMetrics,levelMetrics,recentAttempts:recent,processedStudyEventIds:[...s.processedStudyEventIds,id].slice(-SUMMARY_EVENT_WINDOW),updatedAt:Date.now()};
  }
  function applyMatchToSummary(current,match){
    const base=current&&current.schemaVersion===SUMMARY_SCHEMA_VERSION?current:emptyAccountSummary(),s={...base,processedMatchIds:Array.isArray(base.processedMatchIds)?base.processedMatchIds:[],recentMatches:Array.isArray(base.recentMatches)?base.recentMatches:[]},id=eventFingerprint(match?.matchId||'');if(!match?.matchId||s.processedMatchIds.includes(id))return s;
    const metrics={...s.metrics},delta=buildMatchMetrics([match]);for(const [key,value] of Object.entries(delta))metrics[key]=(Number(metrics[key])||0)+(Number(value)||0);
    const recent=[...(Array.isArray(s.recentMatches)?s.recentMatches:[]),match].sort((a,b)=>(Number(a.completedAt)||0)-(Number(b.completedAt)||0)).slice(-20);
    return {...s,metrics,recentMatches:recent,processedMatchIds:[...s.processedMatchIds,id].slice(-SUMMARY_EVENT_WINDOW),updatedAt:Date.now()};
  }

  function meetsBadgeCondition(condition,metrics){
    if(!condition||!condition.metric)return false;
    const value=Number(metrics?.[condition.metric])||0,threshold=Math.max(0,Number(condition.threshold)||0);
    const operator=condition.operator||">=";
    if(operator===">")return value>threshold;
    if(operator==="===")return value===threshold;
    if(operator==="<=")return value<=threshold;
    return value>=threshold;
  }
  function meetsBadgeRule(definition,metrics){
    if(!definition||typeof definition.id!=="string")return false;
    if(Array.isArray(definition.allOf)&&definition.allOf.length)return definition.allOf.every(condition=>meetsBadgeCondition(condition,metrics));
    if(Array.isArray(definition.anyOf)&&definition.anyOf.length)return definition.anyOf.some(condition=>meetsBadgeCondition(condition,metrics));
    return meetsBadgeCondition(definition,metrics);
  }
  global.ChronosOnlineAccountEngine=Object.freeze({BADGE_METRICS,safeKey,eventFingerprint,normalizeEventFingerprint,buildAttempt,mergeQuestionStats,buildMatchMetrics,aggregatePerfectHitMetrics,buildAccountSummary,applyStudyEntryToSummary,applyMatchToSummary,levelFromScore,meetsBadgeRule,meetsBadgeCondition});
})(window);
