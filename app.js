const KEY = 'koshbasshylyk-300-v3';
const OLD_KEY = 'koshbasshylyk-300-v2';
const SIZE = 30;
const VARIANTS = 10;
const app = document.querySelector('#app');
let questions = [];
let state = {answers:Array(300).fill(null), review:Array(300).fill(null), variant:0, current:0, mixed:null};
let view = 'home';

const safe = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const start = v => v * SIZE;
const ids = v => Array.from({length:SIZE}, (_, n) => start(v) + n);
const answered = v => ids(v).filter(i => state.answers[i] !== null).length;
const correct = v => ids(v).filter(i => state.answers[i] === questions[i].correct).length;
const errors = v => ids(v).filter(i => state.answers[i] !== null && state.answers[i] !== questions[i].correct);
const isResolved = i => state.review[i] === questions[i].correct || state.mixed?.review[i] === questions[i].correct;
const remaining = v => errors(v).filter(i => !isResolved(i));
const mixedMistakes = () => [...new Set(state.mixed?.wrongIds || [])].filter(i => state.answers[i] === null || state.answers[i] === questions[i].correct);
const mixedRemaining = () => mixedMistakes().filter(i => !isResolved(i));
const totalRemaining = () => Array.from({length:VARIANTS}, (_, v) => remaining(v).length).reduce((a,b) => a+b, mixedRemaining().length);
function resolveQuestion(i, answer) {
  state.review[i] = answer;
  if (state.mixed) state.mixed.review[i] = answer;
}
const save = () => localStorage.setItem(KEY, JSON.stringify(state));
function shuffleQuestions() {
  const order=Array.from({length:questions.length},(_,i)=>i);
  for(let i=order.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[order[i],order[j]]=[order[j],order[i]];}
  return order;
}
function createMixed() {
  state.mixed={order:shuffleQuestions(),position:0,selected:null,round:1,answered:0,correct:0,wrongIds:[],review:Array(questions.length).fill(null),practiceCurrent:null};
}
function advanceMixed() {
  const m=state.mixed,previous=m.order[m.position];
  if(m.position===questions.length-1){
    m.order=shuffleQuestions();
    if(m.order[0]===previous)[m.order[0],m.order[1]]=[m.order[1],m.order[0]];
    m.position=0;m.round++;
  }else m.position++;
  m.selected=null;
}

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    const data = saved || JSON.parse(localStorage.getItem(OLD_KEY));
    if (!Array.isArray(data?.answers) || data.answers.length !== questions.length) return;
    state.answers = data.answers.map((n,i) => Number.isInteger(n) && n >= 0 && n < questions[i].options.length ? n : null);
    if (Array.isArray(saved?.review) && saved.review.length === questions.length) {
      state.review = saved.review.map((n,i) => Number.isInteger(n) && n >= 0 && n < questions[i].options.length ? n : null);
    }
    const previous = Number.isInteger(data.current) ? Math.max(0, Math.min(299, data.current)) : 0;
    state.variant = Number.isInteger(saved?.variant) ? Math.max(0, Math.min(9, saved.variant)) : Math.floor(previous / SIZE);
    state.current = saved ? Math.max(start(state.variant), Math.min(start(state.variant)+29, previous)) : previous;
    const mixed=saved?.mixed;
    if(Array.isArray(mixed?.order)&&mixed.order.length===questions.length&&new Set(mixed.order).size===questions.length&&mixed.order.every(i=>Number.isInteger(i)&&i>=0&&i<questions.length)){
      const position=Number.isInteger(mixed.position)?Math.max(0,Math.min(questions.length-1,mixed.position)):0;
      const index=mixed.order[position];
      const valid=(n,i)=>Number.isInteger(n)&&n>=0&&n<questions[i].options.length?n:null;
      const wrongIds=Array.isArray(mixed.wrongIds)?[...new Set(mixed.wrongIds.filter(i=>Number.isInteger(i)&&i>=0&&i<questions.length))]:[];
      state.mixed={order:mixed.order,position,selected:valid(mixed.selected,index),round:Number.isInteger(mixed.round)&&mixed.round>0?mixed.round:1,answered:Number.isInteger(mixed.answered)&&mixed.answered>=0?mixed.answered:0,correct:Number.isInteger(mixed.correct)&&mixed.correct>=0?mixed.correct:0,wrongIds,review:Array.isArray(mixed.review)&&mixed.review.length===questions.length?mixed.review.map(valid):Array(questions.length).fill(null),practiceCurrent:Number.isInteger(mixed.practiceCurrent)&&mixed.practiceCurrent>=0&&mixed.practiceCurrent<questions.length?mixed.practiceCurrent:null};
    }
    if (!saved) save();
  } catch { localStorage.removeItem(KEY); }
}

function render() {
  app.innerHTML = ({home:homeHTML, quiz:quizHTML, result:resultHTML, mistakes:mistakesHTML, practice:practiceHTML, mixed:mixedHTML, mixedPractice:mixedPracticeHTML})[view]();
  document.querySelector('#mistake-count').textContent = totalRemaining();
  bind();
}

function homeHTML() {
  const cards = Array.from({length:VARIANTS}, (_, v) => {
    const done = answered(v), pending = remaining(v).length;
    return `<article class="card variant-card"><div class="variant-top"><span class="eyebrow">${v+1}-нұсқа</span><span class="variant-range">${start(v)+1}–${start(v)+SIZE}-сұрақ</span></div><h2>${done === SIZE ? 'Аяқталды' : done ? 'Жалғастыруға болады' : 'Тестке дайын'}</h2><p>${done} / 30 жауап берілді${pending ? ` · ${pending} қате сұрақ` : ''}</p><div class="variant-meter"><span style="width:${done/SIZE*100}%"></span></div><div class="variant-actions"><button class="btn btn-primary" data-action="open-variant" data-variant="${v}">${done ? 'Нұсқаны ашу' : 'Бастау'}</button>${done === SIZE ? `<button class="btn btn-secondary" data-action="show-result" data-variant="${v}">Нәтиже</button>` : ''}</div></article>`;
  }).join('');
  const mixedLabel=state.mixed?'Кездейсоқ сұрақтарды жалғастыру':'Кездейсоқ сұрақтарды бастау';
  return `<div class="main-wrap"><section class="variant-hero"><span class="eyebrow">Көшбасшылық тесті</span><h1>Кездейсоқ сұрақтар</h1><p>Бүкіл 300 сұрақ араласып шығады. «Келесі сұрақ» батырмасын басқан сайын жалғаса береді; барлығы көрсетілген соң, қайта араласады.</p><div class="hero-actions"><button class="btn btn-primary" data-action="mixed-start">${mixedLabel}</button><button class="btn btn-secondary" data-action="mistakes">Қатемен жұмыс · ${totalRemaining()}</button></div><small>Жауап бергеніңізде түсіндірме мен ағымдағы ұпайыңыз бірден көрінеді. Нәтиже сақталады.</small></section><div class="section-heading"><div><span class="eyebrow">Қосымша жаттығу</span><h1>30 сұрақтан тұратын 10 нұсқа</h1><p>Нұсқалар бойынша да дайындала аласыз.</p></div></div><div class="variant-grid">${cards}</div></div>`;
}

function feedbackHTML(q, chosen) {
  if (chosen === null) return '';
  const verdict = chosen === q.correct ? '<div class="answer-feedback correct" role="status">Дұрыс жауап!</div>' : `<div class="answer-feedback wrong" role="status">Қате жауап. Дұрысы: <strong>${safe(q.options[q.correct])}</strong></div>`;
  return verdict + explanationHTML(q, chosen);
}
function conceptName(q) {
  return q.question.match(/«([^»]+)»/)?.[1] || q.question;
}
function managerialGridHTML(focus) {
  const points = [
    ['club', 120, 80, 'Клубтық', '(1,9)'],
    ['team', 490, 80, 'Командалық', '(9,9)'],
    ['poor', 120, 280, 'Әлсіз', '(1,1)'],
    ['middle', 305, 180, 'Орташа', '(5,5)'],
    ['authority', 490, 280, 'Беделге бағыну', '(9,1)'],
  ];
  const markers = points.map(([key,x,y,label,coord]) => `<g class="grid-marker ${focus===key?'grid-focus':''}" transform="translate(${x} ${y})"><circle r="10"/><text class="grid-name" y="-19">${label}</text><text class="grid-coordinate" y="28">${coord}</text></g>`).join('');
  return `<figure class="managerial-grid"><svg viewBox="0 0 600 380" role="img" aria-label="Басқару торы: клубтық менеджмент 1,9 — адамдарға көңіл бөлу жоғары, нәтижеге көңіл бөлу төмен; командалық менеджмент 9,9 — екеуі де жоғары"><line x1="110" y1="280" x2="500" y2="280" class="grid-axis"/><line x1="110" y1="280" x2="110" y2="80" class="grid-axis"/><line x1="305" y1="80" x2="305" y2="280" class="grid-guide"/><line x1="110" y1="180" x2="500" y2="180" class="grid-guide"/><text x="305" y="355" class="grid-axis-label">Нәтижеге көңіл бөлу →</text><text x="23" y="180" transform="rotate(-90 23 180)" class="grid-axis-label">Адамдарға көңіл бөлу →</text>${markers}</svg><figcaption>Бөлектелген нүкте — осы сұрақтағы стиль. <a href="https://edge.sagepub.com/northouse7e2/student-resources/chapter-4/learning-objectives" target="_blank" rel="noopener noreferrer">Нордхаус, 4-тарау</a></figcaption></figure>`;
}
function situationalTableHTML(focus) {
  const cell = (key, title, level) => `<div class="situation-cell ${focus===key?'situation-focus':''}"><strong>${key} · ${title}</strong><span>${level}</span></div>`;
  return `<figure class="situation-figure"><div class="situation-table" role="img" aria-label="Ситуациялық көшбасшылық: D1 үшін S1 нұсқау, D2 үшін S2 коучинг, D3 үшін S3 қолдау, D4 үшін S4 өкілеттік беру"><span></span><span class="situation-label">Нұсқау аз</span><span class="situation-label">Нұсқау көп</span><span class="situation-label">Қолдау көп</span>${cell('S3','Қолдау','D3')}${cell('S2','Коучинг','D2')}<span class="situation-label">Қолдау аз</span>${cell('S4','Өкілеттік беру','D4')}${cell('S1','Нұсқау беру','D1')}</div><figcaption>D — ізбасардың осы міндеттегі даму деңгейі; S — соған сәйкес стиль. <a href="https://www.blanchard.com/blog/a-situational-approach-to-effective-leadership" target="_blank" rel="noopener noreferrer">SLII моделі</a></figcaption></figure>`;
}
function miniTableHTML(caption, columns, rows, focus=-1) {
  return `<figure class="mini-figure"><div class="mini-table-wrap"><table><caption>${caption}</caption><thead><tr>${columns.map(c=>`<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${rows.map((row,i)=>`<tr class="${i===focus?'mini-focus':''}">${row.map((cell,j)=>j===0?`<th scope="row">${cell}</th>`:`<td class="${Array.isArray(focus)&&focus[0]===i&&focus[1]===j?'mini-focus':''}">${cell}</td>`).join('')}</tr>`).join('')}</tbody></table></div></figure>`;
}
function miniStepsHTML(caption, steps) {
  return `<figure class="mini-figure"><figcaption>${caption}</figcaption><div class="mini-steps">${steps.map((step,i)=>`<span>${step}</span>${i<steps.length-1?'<b aria-hidden="true">→</b>':''}`).join('')}</div></figure>`;
}
function topicVisualHTML(q) {
  const n=q.id;
  if ((n>=20&&n<=28)||n===161) return miniTableHTML('Үш дағдының қолданылуы', ['Дағды','Нені қамтиды?'], [['Техникалық','Әдіс, құрал, нақты жұмыс'],['Адами','Адамдармен жұмыс'],['Тұжырымдамалық','Ұйымды тұтас көру']], n>=21&&n<=23?n-21:-1);
  if ((n>=47&&n<=56)||n===157) {
    if(n>=52&&n<=54) return miniStepsHTML('Күту теориясының қысқа тізбегі', ['Күш салу','Жақсы нәтиже','Құнды сыйақы']);
    return miniTableHTML('Мақсатқа жеткізетін төрт әрекет', ['Стиль','Көшбасшы не істейді?'], [['Директивті','Нұсқауды нақтылайды'],['Қолдаушы','Жағдай мен көңіл күйді ескереді'],['Қатыстырушы','Пікірді шешімге қосады'],['Жетістікке бағытталған','Биік мақсат қояды']], n>=48&&n<=51?n-48:-1);
  }
  if ((n>=57&&n<=64)||n===159||n===160) {
    if(n>=62&&n<=64) return miniStepsHTML('LMX қатынасының дамуы', ['Бейтаныстық','Таныстық','Жетілген серіктестік']);
    return miniTableHTML('Көшбасшы мен мүше қатынасы', ['Түрі','Белгісі'], [['Ішкі топ','Сенім, қосымша жауапкершілік'],['Сыртқы топ','Ресми міндет шеңбері']], n===58||n===60||n===160?0:n===59||n===61?1:-1);
  }
  if ((n>=65&&n<=74)||(n>=173&&n<=181)||n===198||n===199||(n>=235&&n<=240)||n===280||(n>=285&&n<=290)) return miniTableHTML('Көшбасшылық ықпалы', ['Түрі','Негізгі тетік'], [['Трансформациялық','Құндылық, шабыт, даму'],['Транзакциялық','Нәтиже ↔ сыйақы'],['Араласпау','Шешімнен шеттеу']], n===65||(n>=67&&n<=70)||n===175||n===177||n===180||n===181||n===199||n===235||n===240||n===280?0:n===74?2:1);
  if(n>=77&&n<=84) return miniTableHTML('Шынайы көшбасшылықтың төрт бөлігі', ['Бөлік','Қысқаша мәні'], [['Өзіндік сана','Өзін тану'],['Ішкі мораль','Құндылыққа сүйену'],['Теңгерімді талдау','Қарсы деректі де қарау'],['Ашық қатынас','Шынайы сөйлесу']], n>=78&&n<=81?n-78:-1);
  if(n>=85&&n<=92) return miniStepsHTML('Қызмет етуші көшбасшылықтың бағыты', ['Адамды тыңдау','Қажетін өтеу','Өсуін қолдау','Қауымдастық құру']);
  if(n>=93&&n<=107) return miniTableHTML('Мәселе түрін ажырату', ['Түрі','Шешу жолы'], [['Техникалық','Белгілі білім мен маман'],['Бейімделуші','Құндылық пен әрекетті өзгерту'],['Аралас','Екі жол да қажет']], n===94?0:n===95?1:n===96?2:-1);
  if((n>=114&&n<=119)||(n>=266&&n<=275)||n===291||n===292) {
    const cell=n===116||n===272?[0,1]:n===118||n===275?[0,2]:n===115||n===274?[1,1]:n===117||n===271?[1,2]:-1;
    return miniTableHTML('Ізбасарлық: прагматик аралық орында', ['Белсенділік','Сыни ойлау төмен','Сыни ойлау жоғары'], [['Жоғары','Конформист','Тиімді'],['Төмен','Енжар','Жатсынған']], cell);
  }
  if(n>=122&&n<=127) return miniTableHTML('Гендерлік кедергілердің бейнелері', ['Ұғым','Мағынасы'], [['Шыны төбе','Жоғарылаудағы көрінбейтін тосқауыл'],['Шыны жар','Дағдарыста тәуекелі жоғары лауазым'],['Лабиринт','Мансаптағы көп кедергінің жолы']], n>=123&&n<=124?n-123:n===126?2:-1);
  if(n>=128&&n<=135) return miniTableHTML('Мәдени ортаны түсіну', ['Өлшем','Нені көрсетеді?'], [['Билік арақашықтығы','Тең емес билікті қабылдау'],['Белгісіздіктен қашу','Анық ереже мен тұрақтылықты қалау'],['Ұжымшылдық','Топтық әрекетті қолдау'],['Болашаққа бағдар','Алдын ала жоспарлау']], n>=131&&n<=134?n-131:-1);
  if(n>=136&&n<=143) return miniTableHTML('Командаға араласудың үш бағыты', ['Бағыт','Мысал'], [['Ішкі міндет','Мақсат пен жұмысты үйлестіру'],['Ішкі қатынас','Сенім мен ынтымақтастық'],['Сыртқы орта','Ресурс пен ақпарат табу']], n>=139&&n<=141?n-139:-1);
  if(n>=144&&n<=150) return miniTableHTML('Этикалық шешімнің үш өлшемі', ['Ұстаным','Кімді ескереді?'], [['Эгоизм','Өз мүддесі'],['Утилитаризм','Көпшілікке ортақ пайда'],['Альтруизм','Өзгелердің игілігі']], n>=145&&n<=147?n-145:-1);
  if(n===194||n===197||n===200||n===243||n===244) return miniTableHTML('Шешім қабылдау стильдері', ['Стиль','Кім шешеді?'], [['Авторитарлық','Көшбасшы өзі'],['Демократиялық','Топпен ақылдасып'],['Либералдық','Ізбасарларға еркіндік береді']], n===197||n===243?0:n===194||n===244?1:2);
  if(n===156||n===170) return miniTableHTML('Левиннің күш өрісі', ['Күш','Әсері'], [['Қозғаушы','Өзгеріске итермелейді'],['Тежеуші','Өзгерісті баяулатады']], -1);
  if(n===166||n===231||(n>=298&&n<=300)) return miniTableHTML('Фидлер моделіндегі жағдай', ['Өлшем','Нені бағалайды?'], [['Қатынас','Көшбасшы мен мүшенің сенімі'],['Міндет құрылымы','Жұмыстың айқындығы'],['Лауазымдық билік','Ресми ықпал күші']], -1);
  return '';
}
function explanationHTML(q, chosen) {
  const gridExplanations = {
    34:['authority','Беделге бағыну менеджменті — (9,1): нәтижеге көңіл бөлу жоғары, адамдарға көңіл бөлу төмен. Сызбада ол оң жақ төменде.'],
    35:['club','Клубтық менеджмент — (1,9): адамдарға көңіл бөлу жоғары, нәтижеге көңіл бөлу төмен. Сызбада ол сол жақ жоғарыда.'],
    36:['team','Командалық менеджмент — (9,9): адамдарға да, нәтижеге де көңіл бөлу жоғары. Сызбада ол оң жақ жоғарыда.'],
    164:['team','Басқару торындағы (9,9) орны командалық менеджментті білдіреді: адамдар мен нәтижеге бірдей жоғары көңіл бөлінеді.'],
    234:['all','Басқару торындағы бес негізгі стиль: (1,1) әлсіз, (1,9) клубтық, (5,5) орташа, (9,1) беделге бағыну, (9,9) командалық менеджмент.'],
  };
  const special = gridExplanations[q.id];
  if (special) return `<div class="answer-explanation"><h3>Түсіндірме</h3><p>${special[1]}</p>${managerialGridHTML(special[0])}</div>`;
  if ((q.id >= 37 && q.id <= 46)||(q.id>=294&&q.id<=297)||q.id===232||q.id===242) {
    const focus = q.id >= 38 && q.id <= 41 ? `S${q.id-37}` : q.id >= 42 && q.id <= 45 ? `S${q.id-41}` : q.id>=294&&q.id<=297 ? `S${q.id-293}` : '';
    const note = focus ? `${focus} стилі D${focus.slice(1)} деңгейіне сай келеді: ${q.options[q.correct]}` : 'Көшбасшы нұсқау мен қолдауды адамның нақты міндеттегі даму деңгейіне қарай өзгертеді.';
    return `<div class="answer-explanation"><h3>Түсіндірме</h3><p>${safe(note)}</p>${situationalTableHTML(focus)}</div>`;
  }
  if (q.id === 153) return '<div class="answer-explanation"><h3>Түсіндірме</h3><p>Патернализм немесе матернализмде басшы қамқорлық көрсетеді, бірақ қызметкерлердің толық бағынуын күтеді. Бұл тордағы клубтық стильмен бірдей ұғым емес.</p></div>';
  if (q.id === 154) return '<div class="answer-explanation"><h3>Түсіндірме</h3><p>Оппортунизм — жеке мақсатқа жету үшін басқару стилін жағдайға қарай өзгерту. Ол тордағы бір тұрақты нүктемен белгіленбейді.</p></div>';
  if (q.id === 215) return `<div class="answer-explanation"><h3>Түсіндірме</h3><p>Френч пен Рэйвен сипаттаған биліктің бастапқы бес негізі:</p>${miniTableHTML('Билік қайдан пайда болады?', ['Түрі','Негізі'], [['Заңды','Ресми өкілеттік'],['Марапаттау','Сыйақы беру мүмкіндігі'],['Мәжбүрлеу','Жаза қолдану мүмкіндігі'],['Сарапшылық','Білім мен тәжірибе'],['Үлгілік (референттік)','Құрмет пен ұқсауға ұмтылу']])}</div>`;
  const selected = q.options[chosen];
  const other = questions.find(candidate => candidate.id !== q.id && candidate.options[candidate.correct] === selected);
  const contrast = other ? `Таңдаған нұсқа «${safe(conceptName(other))}» ұғымына сәйкес келеді. ` : '';
  return `<div class="answer-explanation"><h3>Түсіндірме</h3><p>${contrast}<strong>${safe(conceptName(q))}</strong>: ${safe(q.options[q.correct])}</p>${topicVisualHTML(q)}</div>`;
}
function optionsHTML(q, chosen, mode) {
  return q.options.map((text,n)=>`<button type="button" class="option ${chosen===n?'selected':''} ${chosen!==null&&n===q.correct?'is-correct':''} ${chosen===n&&n!==q.correct?'is-wrong':''}" data-option="${n}" data-mode="${mode}" aria-pressed="${chosen===n}" ${mode==='mixed'&&chosen!==null?'disabled':''}><span class="option-letter">${'ABCDE'[n]}</span><span>${safe(text)}</span></button>`).join('');
}
function numberGrid(list, mode) {
  return list.map(n => {
    const answer = mode === 'practice' ? state.review[n] : state.answers[n];
    const status = answer === null ? '' : answer === questions[n].correct ? 'correct' : 'wrong';
    const label = status === 'correct' ? ', дұрыс жауап' : status === 'wrong' ? ', қате жауап' : '';
    const attr = mode === 'practice' ? 'data-practice-jump' : 'data-jump';
    return `<button class="jump ${status} ${n===state.current?'current':''}" ${attr}="${n}" aria-label="${n+1}-сұрақ${label}" ${n===state.current?'aria-current="step"':''}>${n+1}</button>`;
  }).join('');
}

function quizHTML() {
  const v=state.variant, i=state.current, q=questions[i], done=answered(v), chosen=state.answers[i];
  return `<div class="main-wrap quiz-layout"><div><div class="quiz-head"><span class="eyebrow">${v+1}-нұсқа</span><h1>Сұрақ ${i-start(v)+1} / 30</h1><div class="progress-wrap" role="progressbar" aria-label="Жауап берілген сұрақтар" aria-valuenow="${done}" aria-valuemin="0" aria-valuemax="30"><div class="progress-bar" style="width:${done/SIZE*100}%"></div></div><div class="progress-meta"><span>${done} жауап берілді</span><span>${Math.round(done/SIZE*100)}%</span></div></div><section class="card question-card" aria-labelledby="question-title"><div class="question-meta"><span>${v+1}-нұсқа · ${i+1}-сұрақ</span><span>${chosen===null?'Жауап таңдалмаған':chosen===q.correct?'Дұрыс жауап':'Қате жауап'}</span></div><h2 id="question-title" class="question-title">${safe(q.question)}</h2>${feedbackHTML(q,chosen)}<div class="options" role="group" aria-label="Жауап нұсқалары">${optionsHTML(q,chosen,'quiz')}</div><div class="quiz-actions"><button class="btn btn-secondary" data-action="prev" ${i===start(v)?'disabled':''}>Алдыңғы сұрақ</button><div class="action-right"><button class="btn btn-ghost" data-action="home">Нұсқалар</button>${done===SIZE?'<button class="btn btn-primary" data-action="finish">Нәтижені көру</button>':`<button class="btn btn-primary" data-action="next">${i===start(v)+SIZE-1?'Жауапсыз сұраққа өту':'Келесі сұрақ'}</button>`}</div></div></section></div><aside class="card side-card"><h2>Осы нұсқаның сұрақтары</h2><p>Сұрақты таңдап, жауабыңызды өзгерте аласыз.</p><div class="question-grid">${numberGrid(ids(v),'quiz')}</div><div class="side-note"><span class="legend-dot legend-correct"></span> Дұрыс жауап &nbsp; <span class="legend-dot legend-wrong"></span> Қате жауап<br>Нәтиже 30 сұрақтың бәріне жауап бергенде ашылады.</div></aside></div>`;
}

function resultHTML() {
  const v=state.variant, got=correct(v), wrong=SIZE-got, list=errors(v), pct=Math.round(got/SIZE*100);
  const review=list.length?list.map(i=>`<details class="card review-item"><summary><span>${i+1}. ${safe(questions[i].question)}</span></summary><div class="review-body"><p>Сіздің жауабыңыз: ${safe(questions[i].options[state.answers[i]])}</p><p><strong>Дұрыс жауап: ${safe(questions[i].options[questions[i].correct])}</strong></p>${explanationHTML(questions[i],state.answers[i])}</div></details>`).join(''):'<div class="card review-item">Барлық сұраққа дұрыс жауап бердіңіз!</div>';
  return `<div class="main-wrap"><div class="result-hero"><div><span class="eyebrow">${v+1}-нұсқа аяқталды</span><h1>Сіздің нәтижеңіз</h1><p>30 сұрақтың ${got}-ына дұрыс жауап бердіңіз.</p></div><div class="score-ring" style="--pct:${pct}%"><div class="score-ring-inner"><strong>${pct}%</strong><span>дұрыс</span></div></div></div><div class="result-stats"><div class="card stat"><strong>${got}</strong><span>Дұрыс жауап</span></div><div class="card stat"><strong>${wrong}</strong><span>Қате жауап</span></div><div class="card stat"><strong>30</strong><span>Барлық сұрақ</span></div></div><div class="hero-actions"><button class="btn btn-primary" data-action="home">Басқа нұсқалар</button>${remaining(v).length?`<button class="btn btn-secondary" data-action="start-practice" data-variant="${v}">Қатемен жұмыс · ${remaining(v).length}</button>`:''}<button class="btn btn-ghost" data-action="open-variant" data-variant="${v}">Нұсқаны қайта қарау</button></div><div class="review-title"><h2>Қате жауаптарға шолу</h2><span class="muted">${list.length} сұрақ</span></div><div class="review-list">${review}</div></div>`;
}

function mistakesHTML() {
  const mixed=state.mixed;
  const mixedList=mixedMistakes();
  const mixedGroup=mixed?`<section class="card mistake-group"><div class="mistake-group-head"><div><span class="eyebrow">Кездейсоқ сұрақтар</span><h2>${mixedRemaining().length} қате сұрақ қалды</h2></div>${mixedRemaining().length?'<button class="btn btn-primary" data-action="mixed-practice">Қайта тапсыру</button>':''}</div>${mixedList.length?`<div class="mistake-list">${mixedList.map(i=>`<button class="mistake-link ${isResolved(i)?'resolved':''}" data-action="mixed-practice-question" data-index="${i}"><span>${i+1}. ${safe(questions[i].question)}</span><strong>${isResolved(i)?'Түзетілді':'Қайта тапсыру'}</strong></button>`).join('')}</div>`:'<p class="muted">Кездейсоқ сұрақтарда бөлек қате сұрақ жоқ.</p>'}</section>`:'';
  const groups=Array.from({length:VARIANTS},(_,v)=>{
    const list=errors(v), pending=remaining(v).length;
    const rows=list.map(i=>`<button class="mistake-link ${isResolved(i)?'resolved':''}" data-action="practice-question" data-index="${i}"><span>${i+1}. ${safe(questions[i].question)}</span><strong>${isResolved(i)?'Түзетілді':'Қайта тапсыру'}</strong></button>`).join('');
    return `<section class="card mistake-group"><div class="mistake-group-head"><div><span class="eyebrow">${v+1}-нұсқа</span><h2>${pending} қате сұрақ қалды</h2></div>${pending?`<button class="btn btn-primary" data-action="start-practice" data-variant="${v}">Қайта тапсыру</button>`:''}</div>${list.length?`<div class="mistake-list">${rows}</div>`:'<p class="muted">Бұл нұсқада қате жауап жоқ.</p>'}</section>`;
  }).join('');
  return `<div class="main-wrap"><div class="section-heading"><div><span class="eyebrow">Қатемен жұмыс</span><h1>Қате сұрақтарды қайта тапсыру</h1><p>Кездейсоқ тест пен нұсқалардағы қате жауаптар осында жиналады. Дұрыс жауап берген сайын «түзетілді» деп белгіленеді.</p></div><button class="btn btn-secondary" data-action="home">Басты бетке оралу</button></div><div class="mistake-groups">${mixedGroup}${groups}</div></div>`;
}

function practiceHTML() {
  const v=state.variant,i=state.current,q=questions[i],chosen=state.review[i],pending=remaining(v);
  return `<div class="main-wrap quiz-layout"><div><div class="quiz-head"><span class="eyebrow">Қатемен жұмыс · ${v+1}-нұсқа</span><h1>${i+1}-сұрақ</h1><div class="progress-meta"><span>${pending.length} қате сұрақ қалды</span></div></div><section class="card question-card" aria-labelledby="question-title"><div class="question-meta"><span>Қайта тапсыру</span><span>${chosen===null?'Жауап таңдалмаған':chosen===q.correct?'Түзетілді':'Қате жауап'}</span></div><h2 id="question-title" class="question-title">${safe(q.question)}</h2>${feedbackHTML(q,chosen)}<div class="options" role="group" aria-label="Жауап нұсқалары">${optionsHTML(q,chosen,'practice')}</div><div class="quiz-actions"><button class="btn btn-secondary" data-action="mistakes">Қателер тізімі</button><div class="action-right">${pending.length?'<button class="btn btn-primary" data-action="next-practice">Келесі қате сұрақ</button>':'<button class="btn btn-primary" data-action="mistakes">Барлығы түзетілді</button>'}</div></div></section></div><aside class="card side-card"><h2>${v+1}-нұсқаның қателері</h2><p>Жасыл — түзетілді, қызыл — қайта қарау керек.</p><div class="question-grid">${numberGrid(errors(v),'practice')}</div></aside></div>`;
}

function mixedHTML() {
  const m=state.mixed,i=m.order[m.position],q=questions[i],chosen=m.selected;
  return `<div class="main-wrap mixed-wrap"><div class="section-heading"><div><span class="eyebrow">Кездейсоқ тест · ${m.round}-айналым</span><h1>Кез келген сұрақ</h1><p>Бір айналымда 300 сұрақ қайталанбайды. Жауап бермей келесі сұраққа өтуге болады.</p></div><button class="btn btn-secondary" data-action="home">Басты бет</button></div><div class="mixed-score"><div class="card stat"><strong>${m.answered}</strong><span>Жауап берілді</span></div><div class="card stat"><strong>${m.correct}</strong><span>Дұрыс</span></div><div class="card stat"><strong>${m.answered-m.correct}</strong><span>Қате</span></div></div><section class="card question-card" aria-labelledby="question-title"><div class="question-meta"><span>Аралас сұрақ · ${m.position+1} / ${questions.length}</span><span>${chosen===null?'Жауап таңдалмаған':chosen===q.correct?'Дұрыс жауап':'Қате жауап'}</span></div><h2 id="question-title" class="question-title">${safe(q.question)}</h2>${feedbackHTML(q,chosen)}<div class="options" role="group" aria-label="Жауап нұсқалары">${optionsHTML(q,chosen,'mixed')}</div><div class="quiz-actions"><button class="btn btn-ghost" data-action="mistakes">Қатемен жұмыс · ${totalRemaining()}</button><button class="btn btn-primary" data-action="mixed-next">Келесі сұрақ →</button></div></section></div>`;
}

function mixedPracticeHTML() {
  const m=state.mixed,i=m.practiceCurrent,q=questions[i],chosen=m.review[i];
  return `<div class="main-wrap mixed-wrap"><div class="section-heading"><div><span class="eyebrow">Кездейсоқ тест · Қатемен жұмыс</span><h1>Қате сұрақты қайта тапсыру</h1><p>${mixedRemaining().length} қате сұрақ қалды.</p></div><button class="btn btn-secondary" data-action="mistakes">Қателер тізімі</button></div><section class="card question-card" aria-labelledby="question-title"><div class="question-meta"><span>${i+1}-сұрақ</span><span>${chosen===null?'Жауап таңдалмаған':chosen===q.correct?'Түзетілді':'Қате жауап'}</span></div><h2 id="question-title" class="question-title">${safe(q.question)}</h2>${feedbackHTML(q,chosen)}<div class="options" role="group" aria-label="Жауап нұсқалары">${optionsHTML(q,chosen,'mixed-practice')}</div><div class="quiz-actions"><button class="btn btn-ghost" data-action="mixed-start">Кездейсоқ тестке оралу</button><button class="btn btn-primary" data-action="mixed-practice-next">${mixedRemaining().length?'Келесі қате сұрақ':'Барлығы түзетілді'}</button></div></section></div>`;
}

function openVariant(v) {
  state.variant=v;
  state.current=ids(v).find(i=>state.answers[i]===null)??start(v);
  view='quiz';
}
function openPractice(v,index=null) {
  state.variant=v;
  state.current=index??remaining(v)[0];
  view=state.current===undefined?'mistakes':'practice';
}
function bind() {
  app.querySelectorAll('[data-option]').forEach(button=>button.addEventListener('click',()=>{
    const i=state.current,n=Number(button.dataset.option);
    if(button.dataset.mode==='mixed'){
      const m=state.mixed;
      if(m.selected!==null)return;
      const index=m.order[m.position];
      m.selected=n;m.answered++;
      if(n===questions[index].correct){m.correct++;resolveQuestion(index,n);}
      else{if(!m.wrongIds.includes(index))m.wrongIds.push(index);resolveQuestion(index,null);}
    }else if(button.dataset.mode==='mixed-practice')resolveQuestion(state.mixed.practiceCurrent,n);
    else if(button.dataset.mode==='practice') resolveQuestion(i,n);
    else { if(state.answers[i]!==n) resolveQuestion(i,n===questions[i].correct?n:null); state.answers[i]=n; }
    save();render();app.querySelector(`[data-option="${n}"]`)?.focus();app.querySelector('.answer-feedback')?.scrollIntoView({block:'nearest',behavior:'smooth'});
  }));
  app.querySelectorAll('[data-jump],[data-practice-jump]').forEach(button=>button.addEventListener('click',()=>{
    state.current=Number(button.dataset.jump??button.dataset.practiceJump);save();render();window.scrollTo({top:0,behavior:'smooth'});
  }));
  app.querySelectorAll('[data-action]').forEach(button=>button.addEventListener('click',()=>{
    const v=Number(button.dataset.variant);
    switch(button.dataset.action){
      case 'home':view='home';break;
      case 'mistakes':view='mistakes';break;
      case 'mixed-start':if(!state.mixed)createMixed();view='mixed';break;
      case 'mixed-next':advanceMixed();view='mixed';break;
      case 'mixed-practice':{
        const first=mixedRemaining()[0];
        if(first===undefined){view='mistakes';break;}
        state.mixed.practiceCurrent=first;view='mixedPractice';break;
      }
      case 'mixed-practice-question':state.mixed.practiceCurrent=Number(button.dataset.index);view='mixedPractice';break;
      case 'mixed-practice-next':{
        const pending=mixedRemaining();
        if(!pending.length){view='mistakes';break;}
        state.mixed.practiceCurrent=pending.find(i=>i>state.mixed.practiceCurrent)??pending[0];view='mixedPractice';break;
      }
      case 'open-variant':openVariant(v);break;
      case 'show-result':state.variant=v;view='result';break;
      case 'prev':state.current=Math.max(start(state.variant),state.current-1);break;
      case 'next':state.current=state.current===start(state.variant)+SIZE-1?(ids(state.variant).find(i=>state.answers[i]===null)??state.current):state.current+1;break;
      case 'finish':if(answered(state.variant)===SIZE)view='result';break;
      case 'start-practice':openPractice(v);break;
      case 'practice-question':{const i=Number(button.dataset.index);openPractice(Math.floor(i/SIZE),i);break;}
      case 'next-practice':{const open=remaining(state.variant);if(!open.length)view='mistakes';else state.current=open.find(i=>i>state.current)??open[0];break;}
    }
    save();render();window.scrollTo({top:0,behavior:'smooth'});
  }));
}
async function init(){
  try{
    const response=await fetch('questions.json');if(!response.ok)throw Error('questions unavailable');
    questions=await response.json();
    if(questions.length!==SIZE*VARIANTS||questions.some((q,i)=>q.id!==i+1||q.options.length!==5||!Number.isInteger(q.correct)||q.correct<0||q.correct>4))throw Error('invalid questions');
    load();render();
  }catch{app.innerHTML='<div class="main-wrap"><div class="card error-card"><h1>Сұрақтарды ашу мүмкін болмады</h1><p>Бетті жаңартып көріңіз.</p></div></div>';}
}
document.querySelector('#brand-home').addEventListener('click',event=>{event.preventDefault();view='home';render();window.scrollTo({top:0,behavior:'smooth'});});
document.querySelector('#review-home').addEventListener('click',()=>{view='mistakes';render();window.scrollTo({top:0,behavior:'smooth'});});
init();
