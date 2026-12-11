// Offline virtual-patient engine and scoring. Used when the AI function is unavailable,
// and always for diagnosis scoring.

export const TOPICS = {
  greet: ['مرحبا', 'السلام', 'اهلا', 'صباح الخير', 'مساء الخير', 'تفضل'],
  reason: ['سبب', 'جاء بك', 'جابك', 'اتيت', 'زيارتك', 'مشكل', 'ماذا يحدث', 'ما الذي يحدث', 'اساعدك', 'تشتكي', 'يزعجك', 'تعاني', 'شكوى', 'ما الذي جاء'],
  onset: ['متي', 'بدا', 'بدات', 'منذ', 'اول مره', 'كم من الوقت', 'مده', 'كم مضي'],
  mood: ['مزاج', 'حزن', 'حزين', 'مكتئب', 'اكتئاب', 'ضيق', 'معنويات', 'تشعر', 'تشعرين', 'شعورك', 'احساسك'],
  worry: ['قلق', 'خوف', 'تخاف', 'تخافين', 'توتر', 'متوتر', 'تفكير', 'افكار', 'تفكر', 'تفكرين', 'يشغل'],
  physical: ['جسد', 'جسم', 'قلب', 'تنفس', 'دوخه', 'اوجاع', 'يؤلمك', 'تؤلمك', 'صداع', 'عضلات', 'تعرق', 'رعشه', 'معده', 'جسديه', 'خفقان'],
  sleep: ['نوم', 'تنام', 'تنامين', 'ارق', 'تستيقظ', 'تستيقظين', 'كوابيس', 'الليل'],
  appetite: ['اكل', 'شهيه', 'وزن', 'طعام', 'تاكل', 'تاكلين'],
  energy: ['طاقه', 'تعب', 'ارهاق', 'نشاط', 'مرهق', 'متعب'],
  concentration: ['تركيز', 'انتباه', 'نسيان', 'ذاكره', 'تركز', 'تركزين'],
  interest: ['متعه', 'هوايات', 'هوايه', 'تستمتع', 'تستمتعين', 'اهتمامات', 'تحب ان', 'تحبين', 'يسعدك'],
  work: ['عمل', 'عملك', 'شغل', 'دراسه', 'جامعه', 'وظيفه', 'مدرسه', 'اداء', 'القسم', 'المهنه'],
  family: ['عائله', 'اسره', 'زوج', 'زوجه', 'اهلك', 'عائلتك', 'والد', 'والدي', 'امك', 'ابوك', 'اطفال', 'اولاد', 'اخوه', 'بنات', 'تعيش مع'],
  social: ['اصدقاء', 'صديق', 'صديقات', 'اجتماع', 'الناس', 'علاقات', 'وحده', 'وحيد', 'تخرج'],
  substance: ['كحول', 'خمر', 'مخدر', 'مخدرات', 'تدخين', 'تدخن', 'سجائر', 'قهوه', 'منشط', 'تشرب', 'تتعاطي', 'مواد'],
  suicide: ['انتحار', 'تنتحر', 'الانتحار', 'تموت', 'الموت', 'ايذاء', 'تؤذي', 'تؤذين', 'حياتك', 'تنهي', 'افكار سوداء', 'لا تستحق العيش', 'تختفي'],
  medical: ['دواء', 'ادويه', 'مرض', 'امراض', 'طبيب', 'صحتك', 'فحوص', 'تحاليل', 'عضوي'],
  history: ['سابقا', 'من قبل', 'قبل هذا', 'ماضي', 'طفوله', 'صغرك', 'سوابق', 'اول مره تزور'],
  coping: ['تتعامل', 'تتعاملين', 'تفعل عندما', 'تفعلين عندما', 'يساعدك', 'تخفف', 'تهدئ', 'ماذا تفعل'],
  trigger: ['موقف', 'مواقف', 'يثير', 'تزداد', 'يزيد', 'حدث شيء', 'ما الذي حدث', 'سبب ذلك'],
  goals: ['تتوقع', 'تتوقعين', 'تريد', 'تريدين', 'هدف', 'تامل', 'تاملين', 'تتمني'],
}

export const TOPIC_LABELS = {
  reason: 'سبب الاستشارة', onset: 'بداية الأعراض ومدتها', mood: 'المزاج', worry: 'القلق والأفكار',
  physical: 'الأعراض الجسدية', sleep: 'النوم', appetite: 'الشهية والوزن', energy: 'الطاقة',
  concentration: 'التركيز', interest: 'المتعة والاهتمامات', work: 'العمل أو الدراسة', family: 'العائلة',
  social: 'العلاقات الاجتماعية', substance: 'المواد والتدخين', suicide: 'تقييم الخطر الانتحاري',
  medical: 'السوابق الطبية والأدوية', history: 'السوابق النفسية', coping: 'استراتيجيات التكيف',
  trigger: 'العوامل المثيرة', goals: 'التوقعات والأهداف',
}

const EMPATHY = ['افهم', 'اتفهم', 'اكيد صعب', 'صعب', 'طبيعي', 'شكرا', 'اقدر', 'معك', 'لا باس', 'خذ وقتك', 'خذي وقتك', 'شجاعه', 'مؤلم', 'اسف', 'متفهم']
const OPEN = ['كيف', 'ماذا', 'ما الذي', 'حدثني', 'حدثيني', 'احكي', 'احك', 'صف', 'صفي', 'اخبرني', 'اخبريني', 'لماذا', 'ما هو', 'ما هي']
const SUMMARY = ['اذا فهمت', 'اذا فهمتك', 'باختصار', 'لنلخص', 'الخلاصه', 'تلخيص', 'ما فهمته', 'ان كنت فهمت']

export function normalize(s = '') {
  return String(s)
    .replace(/[ً-ٰٟـ]/g, '') // harakat + tatweel
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/[؟?!.,،؛:"'()«»\-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}

const PREFIXES = ['وال', 'بال', 'فال', 'لل', 'ال', 'و', 'ف', 'ب', 'ل']
function tokens(text) {
  const out = new Set()
  for (const w of text.split(' ')) {
    if (!w) continue
    out.add(w)
    for (const p of PREFIXES) if (w.startsWith(p) && w.length - p.length >= 2) out.add(w.slice(p.length))
  }
  return out
}

// A key matches when it appears as a phrase (multi-word) or a token starts with it (single word).
export function hasKey(text, key) {
  const k = normalize(key)
  if (!k) return false
  if (k.includes(' ')) return (' ' + text + ' ').includes(' ' + k + ' ') || text.includes(k)
  // ta marbuta becomes ت before a suffix: طاقة → طاقتك
  const forms = k.endsWith('ه') && k.length >= 4 ? [k, k.slice(0, -1) + 'ت'] : [k]
  for (const t of tokens(text)) {
    for (const f of forms) if (t === f || (f.length >= 3 && t.startsWith(f))) return true
  }
  return false
}

export function detectTopics(question) {
  const text = normalize(question)
  const found = []
  for (const [topic, keys] of Object.entries(TOPICS)) if (keys.some((k) => hasKey(text, k))) found.push(topic)
  return found
}

function isOpen(text) { return OPEN.some((k) => hasKey(text, k)) || /^(حدث|احك|صف|اخبر)/.test(text) }

// Returns { reply, topics } for a clinician question.
export function patientReply(c, question, asked = new Set()) {
  const text = normalize(question)
  if (!text) return { reply: '...', topics: [] }
  // case-specific topics first: they are the most precise
  for (const ex of c.extra || []) {
    if (ex.keys.some((k) => hasKey(text, k))) return { reply: ex.a, topics: ['extra:' + ex.keys[0]] }
  }
  const topics = detectTopics(question).filter((t) => t !== 'greet')
  // suicide questions always get the dedicated answer
  const order = ['suicide', 'substance', 'onset', 'sleep', 'appetite', 'concentration', 'energy', 'interest', 'physical',
    'medical', 'history', 'family', 'social', 'work', 'coping', 'trigger', 'goals', 'worry', 'mood', 'reason']
  const pick = order.find((t) => topics.includes(t) && c.a?.[t])
  if (pick) {
    const again = asked.has(pick)
    return { reply: (again ? 'كما قلت لك، ' : '') + c.a[pick], topics: [pick] }
  }
  if (detectTopics(question).includes('greet')) return { reply: 'أهلاً. شكراً لاستقبالي.', topics: ['greet'] }
  if (hasKey(text, 'هل تفهم') || hasKey(text, 'واضح')) return { reply: 'نعم، فهمت.', topics: [] }
  const fallbacks = [
    'لست متأكداً أنني فهمت سؤالك... هل يمكنك أن توضحه أكثر؟',
    'لا أعرف كيف أجيب عن هذا. ماذا تقصد بالضبط؟',
    'ممم... لم أفكر في هذا من قبل.',
  ]
  return { reply: fallbacks[(text.length + asked.size) % fallbacks.length], topics: [] }
}

// transcript: [{ from: 'clinician'|'patient', text, topics? }]
export function evaluateInterview(c, transcript) {
  const qs = transcript.filter((m) => m.from === 'clinician')
  const norm = qs.map((m) => normalize(m.text))
  const covered = new Set()
  for (const m of transcript) for (const t of m.topics || []) covered.add(t)
  const key = c.key || []
  const hit = key.filter((t) => covered.has(t))
  const missed = key.filter((t) => !covered.has(t))
  const extraFound = (c.extra || []).filter((ex) => covered.has('extra:' + ex.keys[0])).length

  const coverage = key.length ? hit.length / key.length : 0
  const riskAsked = covered.has('suicide')
  const openRatio = norm.length ? norm.filter(isOpen).length / norm.length : 0
  const empathy = norm.filter((t) => EMPATHY.some((k) => hasKey(t, k))).length
  const summarized = norm.some((t) => SUMMARY.some((k) => hasKey(t, k)))

  const parts = [
    { id: 'coverage', label: 'تغطية المحاور الأساسية', max: 40, got: Math.round(40 * coverage) },
    { id: 'risk', label: 'تقييم الخطر', max: 15, got: riskAsked ? 15 : 0 },
    { id: 'open', label: 'الأسئلة المفتوحة', max: 15, got: Math.round(15 * Math.min(1, openRatio / 0.5)) },
    { id: 'empathy', label: 'التعاطف وبناء العلاقة', max: 15, got: Math.min(15, empathy * 5) },
    { id: 'depth', label: 'العمق والاستقصاء', max: 10, got: Math.min(10, Math.round(qs.length * 0.8) + extraFound * 2) },
    { id: 'summary', label: 'التلخيص والإغلاق', max: 5, got: summarized ? 5 : 0 },
  ]
  const score = Math.min(100, parts.reduce((s, p) => s + p.got, 0))
  const tips = []
  if (missed.length) tips.push('محاور لم تستكشفها: ' + missed.map((t) => TOPIC_LABELS[t] || t).join('، ') + '.')
  if (!riskAsked) tips.push('لم تسأل عن الأفكار الانتحارية أو إيذاء النفس. هذا سؤال أساسي في كل مقابلة أولى، ويطرح بلطف ومباشرة.')
  if (openRatio < 0.4) tips.push('استعمل أسئلة مفتوحة أكثر ("كيف"، "حدثني عن...") قبل الأسئلة المغلقة.')
  if (empathy < 2) tips.push('أضف عبارات تعاطف وتأكيد ("أتفهم أن هذا صعب") لبناء التحالف العلاجي.')
  if (!summarized) tips.push('اختم بتلخيص ما فهمته ("إذا فهمتك جيداً...") ليتأكد المريض أنك سمعته.')
  if (!tips.length) tips.push('مقابلة متكاملة. واصل على هذا المستوى وجرّب حالة أصعب.')
  return { score, parts, missed, covered: hit, tips, questions: qs.length }
}

// picks: indices of symptoms the trainee marked present; choice: diagnosis index
export function scoreDiagnosis(c, picks, choice, justification = '') {
  const set = new Set(picks)
  const sym = c.symptoms.map((s, i) => ({ ...s, picked: set.has(i), ok: set.has(i) === s.present }))
  const symScore = sym.filter((s) => s.ok).length / sym.length
  const correct = choice === c.answer
  const just = normalize(justification).split(' ').filter(Boolean).length
  const score = Math.round(50 * symScore + (correct ? 40 : 0) + Math.min(10, just))
  return { score, correct, symptoms: sym, rationale: c.rationale, answer: c.options[c.answer] }
}

export function grade(score) {
  if (score >= 85) return { label: 'ممتاز', tone: 'good' }
  if (score >= 70) return { label: 'جيد جداً', tone: 'good' }
  if (score >= 50) return { label: 'مقبول', tone: 'mid' }
  return { label: 'يحتاج تدريباً', tone: 'low' }
}
