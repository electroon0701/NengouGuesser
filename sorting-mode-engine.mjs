const DAY_MS = 86400000;

export const SORTING_DIFFICULTIES = {
  easy: {
    label: 'イージー',
    minYearGap: 35,
    maxYearGap: 1800,
    exactDate: false,
    description: '時代の大きな流れをつかむ。地域も大きくまたいで比較します。',
  },
  normal: {
    label: 'ノーマル',
    minYearGap: 8,
    maxYearGap: 900,
    exactDate: false,
    description: '同じ時代の出来事も混ざる、標準的な歴史横断問題。',
  },
  hard: {
    label: 'ハード',
    minYearGap: 1,
    maxYearGap: 90,
    exactDate: false,
    description: '近い年代が中心。同じ年の出来事は重複させず、年号だけの問題も出題します。',
  },
  hell: {
    label: 'ヘル',
    minYearGap: 0,
    maxYearGap: 8,
    exactDate: true,
    description: '年月日問題を優先。年月日問題が少ない時代は、同じ年を避けた年単位の超難問に自動切替。',
  },
  random: {
    label: '完全ランダム',
    minYearGap: 0,
    maxYearGap: Infinity,
    exactDate: false,
    description: '問題全体からランダムに抽出。同じ年の出来事は重複しません。',
  },
};

export const SORTING_COUNTRY_GROUPS = {
  '日本': ['日本'],
  '中国': ['中国'],
  '朝鮮半島': ['東アジア（朝鮮）', '韓国', '北朝鮮'],
  'インド': ['インド'],
  'アメリカ合衆国': ['アメリカ'],
  'イギリス': ['イギリス'],
  'フランス': ['フランス'],
  'ドイツ': ['ドイツ'],
  'イタリア': ['イタリア', '（古代）ローマ'],
  'ギリシア': ['ギリシア', '（古代）ギリシア'],
  'エジプト': ['エジプト', '（古代）エジプト'],
  'ロシア・ソ連': ['ロシア', 'ソ連'],
  'ベトナム': ['ベトナム'],
  'トルコ': ['トルコ'],
  'イラン': ['イラン'],
  'スペイン': ['スペイン'],
  'ポーランド': ['ポーランド'],
  'オーストリア': ['オーストリア'],
  'オランダ': ['オランダ'],
  'メキシコ': ['メキシコ'],
  'ブラジル': ['ブラジル'],
  'インドネシア': ['インドネシア'],
  'タイ': ['タイ'],
  'フィリピン': ['フィリピン'],
  'イスラエル': ['イスラエル'],
  'イラク': ['イラク'],
  'アイルランド': ['アイルランド'],
  'カナダ': ['カナダ'],
  'オーストラリア': ['オーストラリア'],
};

export function filterSortingQuestions(questions, scope = 'cross', country = '日本') {
  if (scope !== 'single') return Array.isArray(questions) ? questions : [];
  const aliases = SORTING_COUNTRY_GROUPS[country];
  if (!aliases) throw new Error('一国史の対象国を選択してください。');
  const filtered = (Array.isArray(questions) ? questions : []).filter(
    (q) => aliases.includes(String(q.region || '')) || (country === '日本' && q.region === '日本'),
  );
  if (!filtered.length) {
    throw new Error(`${country}の問題が見つかりません。地域フィルターを「すべて」にするか、別の国を選んでください。`);
  }
  return filtered;
}

export function historicalYear(q) {
  return q?.era === 'BCE' ? 1 - Number(q.year) : Number(q?.year);
}

export function historicalDay(q) {
  const y = historicalYear(q);
  const m = Number(q?.month) || 1;
  const d = Number(q?.day) || 1;
  const date = new Date(0);
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCFullYear(y, m - 1, d);
  return Math.floor(date.getTime() / DAY_MS);
}

export function compareEvents(a, b) {
  const ay = historicalYear(a);
  const by = historicalYear(b);
  if (ay !== by) return ay - by;
  return historicalDay(a) - historicalDay(b);
}

export function hasSortingExactDate(q) {
  return Number.isInteger(q?.month) && Number.isInteger(q?.day);
}

const randInt = (n, rng) => Math.floor(rng() * n);
const shuffle = (items, rng) => {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = randInt(i + 1, rng);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

function valid(q) {
  return q
    && typeof q.id === 'string'
    && q.event
    && Number.isInteger(Number(q.year))
    && ['BCE', 'CE'].includes(q.era);
}

function regionKey(q) {
  return String(q.region || q.category || '不明').trim();
}

function uniqueYearCount(pool) {
  return new Set(pool.map(historicalYear)).size;
}

function randomUniqueYearPick(pool, count, rng) {
  // 完全ランダムでも同じ年のカードを重ねず、年単位で必ず順序を決められるようにする。
  const picked = [];
  const seenYears = new Set();
  for (const q of shuffle(pool, rng)) {
    const year = historicalYear(q);
    if (seenYears.has(year)) continue;
    picked.push(q);
    seenYears.add(year);
    if (picked.length === count) return picked;
  }
  return null;
}

function diversePick(pool, count, rng, allowSameYear = false) {
  const ordered = shuffle(pool, rng);
  const picked = [];
  const regions = new Set();

  for (const q of ordered) {
    if (picked.length >= count) break;
    if (!allowSameYear && picked.some((x) => historicalYear(x) === historicalYear(q))) continue;
    const key = regionKey(q);
    if (regions.has(key)) continue;
    picked.push(q);
    regions.add(key);
  }

  if (picked.length < count) {
    for (const q of ordered) {
      if (picked.length >= count) break;
      if (picked.some((x) => x.id === q.id)) continue;
      if (!allowSameYear && picked.some((x) => historicalYear(x) === historicalYear(q))) continue;
      picked.push(q);
    }
  }
  return picked.length === count ? picked : null;
}

function clusterPick(pool, count, config, rng) {
  const seeds = shuffle(pool, rng).slice(0, Math.min(config.seedLimit || pool.length, pool.length));
  let best = null;
  let bestScore = Infinity;

  for (const seed of seeds) {
    const sy = historicalYear(seed);
    const sd = historicalDay(seed);
    const near = pool.filter((q) => {
      if (q.id === seed.id) return false;
      if (config.exactDate && q && historicalDay(q) === sd) return false;
      const distance = config.exactDate ? historicalDay(q) - sd : historicalYear(q) - sy;
      return Math.abs(distance) <= config.maxDistance && Math.abs(distance) >= config.minDistance;
    });
    const chosen = diversePick([seed, ...near], count, rng, config.allowSameYear);
    if (!chosen) continue;
    const dates = chosen.map((q) => (config.exactDate ? historicalDay(q) : historicalYear(q)));
    const span = Math.max(...dates) - Math.min(...dates);
    const uniqueRegions = new Set(chosen.map(regionKey)).size;
    const score = span
      - uniqueRegions * config.regionBonus
      + (chosen.every(hasSortingExactDate) ? -config.dateBonus : 0);
    if (score < bestScore) {
      best = chosen;
      bestScore = score;
    }
    if (best && uniqueRegions >= Math.min(count, 4) && score <= config.targetSpan) break;
  }
  return best;
}

function hellPick(pool, count, rng, maxDays) {
  const seeds = shuffle(pool, rng);
  let best = null;
  let bestSpan = Infinity;
  let bestRegions = 0;
  const candidates = [];

  for (const seed of seeds) {
    const seedDay = historicalDay(seed);
    const near = pool
      .filter((q) => q.id !== seed.id && Math.abs(historicalDay(q) - seedDay) <= maxDays)
      .sort((a, b) => Math.abs(historicalDay(a) - seedDay) - Math.abs(historicalDay(b) - seedDay));
    const chosen = [seed];
    const regions = new Set([regionKey(seed)]);

    for (const q of near) {
      if (chosen.length >= count) break;
      if (chosen.some((item) => historicalDay(item) === historicalDay(q))) continue;
      const key = regionKey(q);
      if (regions.has(key)) continue;
      chosen.push(q);
      regions.add(key);
    }
    if (chosen.length < count) {
      for (const q of near) {
        if (chosen.length >= count) break;
        if (chosen.some((x) => x.id === q.id || historicalDay(x) === historicalDay(q))) continue;
        chosen.push(q);
        regions.add(regionKey(q));
      }
    }
    if (chosen.length < count) continue;

    const days = chosen.map(historicalDay);
    const span = Math.max(...days) - Math.min(...days);
    const regionCount = regions.size;
    if (span < bestSpan || (span === bestSpan && regionCount > bestRegions)) {
      best = chosen;
      bestSpan = span;
      bestRegions = regionCount;
      candidates.length = 0;
      candidates.push(chosen);
    } else if (span <= bestSpan + 14 && regionCount >= Math.min(count, 4)) {
      candidates.push(chosen);
    }
  }
  return candidates.length ? candidates[randInt(candidates.length, rng)] : best;
}

function selectYearPrecisionHellRound(bank, count, rng) {
  // 年だけの問題を優先。指定時代に十分な年号問題がある場合、年月日問題とは混ぜません。
  const yearOnlyPool = bank.filter((q) => !hasSortingExactDate(q));
  const pool = uniqueYearCount(yearOnlyPool) >= count ? yearOnlyPool : bank;
  if (uniqueYearCount(pool) < count) return null;

  const config = {
    maxDistance: 40,
    minDistance: 1,
    exactDate: false,
    allowSameYear: false,
    regionBonus: 16,
    dateBonus: 0,
    targetSpan: 18,
    seedLimit: pool.length,
  };
  let selected = clusterPick(pool, count, config, rng);
  if (!selected) {
    selected = clusterPick(pool, count, { ...config, maxDistance: 180, targetSpan: 90 }, rng);
  }
  if (!selected) selected = diversePick(pool, count, rng, false);
  return selected;
}

export function generateSortingRound(
  questionBank,
  difficulty = 'normal',
  { count = 5, rng = Math.random, scope = 'cross', country = '日本' } = {},
) {
  const cfg = SORTING_DIFFICULTIES[difficulty];
  if (!cfg) throw new Error('未知の難易度です');
  const bank = filterSortingQuestions(
    (Array.isArray(questionBank) ? questionBank : []).filter(valid),
    scope,
    country,
  );

  if (difficulty === 'random') {
    const selected = randomUniqueYearPick(bank, count, rng);
    if (!selected) throw new Error(`同じ年を避けて${count}件そろえられません。別の時代やフィルターをお試しください。`);
    return {
      difficulty,
      precision: 'year',
      cards: selected,
      answerOrder: [...selected].sort((a, b) => historicalYear(a) - historicalYear(b)).map((q) => q.id),
      crossRegionCount: new Set(selected.map(regionKey)).size,
    };
  }

  if (difficulty === 'hell') {
    const exactPool = bank.filter(hasSortingExactDate);
    if (exactPool.length >= count) {
      let selected = hellPick(exactPool, count, rng, 365 * 8);
      if (!selected) selected = hellPick(exactPool, count, rng, 365 * 30);
      if (selected) {
        return {
          difficulty,
          precision: 'date',
          cards: selected,
          answerOrder: [...selected].sort(compareEvents).map((q) => q.id),
          crossRegionCount: new Set(selected.map(regionKey)).size,
        };
      }
    }

    const selected = selectYearPrecisionHellRound(bank, count, rng);
    if (!selected) {
      throw new Error(`年月日問題・年号問題ともに、同じ年を避けて${count}件そろえられませんでした。別の時代やフィルターをお試しください。`);
    }
    return {
      difficulty,
      precision: 'year',
      cards: selected,
      answerOrder: [...selected].sort((a, b) => historicalYear(a) - historicalYear(b)).map((q) => q.id),
      crossRegionCount: new Set(selected.map(regionKey)).size,
    };
  }

  const config = {
    easy: { maxDistance: 1800, minDistance: 35, exactDate: false, allowSameYear: false, regionBonus: 18, dateBonus: 0, targetSpan: 100 },
    normal: { maxDistance: 900, minDistance: 8, exactDate: false, allowSameYear: false, regionBonus: 12, dateBonus: 0, targetSpan: 80 },
    // 月日が登録済みの出来事でも、比較対象を年単位に統一して同年カードの曖昧さを防止します。
    hard: { maxDistance: 90, minDistance: 1, exactDate: false, allowSameYear: false, regionBonus: 8, dateBonus: 0, targetSpan: 18 },
  }[difficulty];

  if (scope === 'single') config.regionBonus = 0;
  if (uniqueYearCount(bank) < count) throw new Error(`同じ年を避けて${count}件そろえられません。別の時代やフィルターをお試しください。`);

  let selected = clusterPick(bank, count, config, rng);
  if (!selected) selected = diversePick(bank, count, rng, false);
  if (!selected) throw new Error(`条件に合う問題を${count}件そろえられませんでした。別の難易度をお試しください。`);

  return {
    difficulty,
    precision: 'year',
    scope,
    country: scope === 'single' ? country : null,
    cards: selected,
    answerOrder: [...selected].sort((a, b) => historicalYear(a) - historicalYear(b)).map((q) => q.id),
    crossRegionCount: new Set(selected.map(regionKey)).size,
  };
}

export function scoreSortingOrder(answerIds, correctIds) {
  if (
    !Array.isArray(answerIds)
    || !Array.isArray(correctIds)
    || correctIds.length < 2
    || answerIds.length !== correctIds.length
    || new Set(correctIds).size !== correctIds.length
    || new Set(answerIds).size !== answerIds.length
    || answerIds.some((id) => !correctIds.includes(id))
  ) {
    return { score: 0, correctPairs: 0, totalPairs: 0, exact: false };
  }

  const position = new Map(answerIds.map((id, index) => [id, index]));
  let correctPairs = 0;
  let totalPairs = 0;
  let rankPenalty = 0;
  for (let i = 0; i < correctIds.length; i += 1) {
    for (let j = i + 1; j < correctIds.length; j += 1) {
      totalPairs += 1;
      if (position.get(correctIds[i]) < position.get(correctIds[j])) correctPairs += 1;
    }
  }
  correctIds.forEach((id, rank) => {
    rankPenalty += Math.abs(position.get(id) - rank);
  });

  const pairRate = correctPairs / totalPairs;
  const maxPenalty = Math.floor(correctIds.length * correctIds.length / 2);
  const penaltyRate = rankPenalty / Math.max(1, maxPenalty);
  const score = Math.round(1000 * (0.8 * pairRate + 0.2 * (1 - penaltyRate)));
  return {
    score,
    correctPairs,
    totalPairs,
    exact: correctPairs === totalPairs && rankPenalty === 0,
  };
}
