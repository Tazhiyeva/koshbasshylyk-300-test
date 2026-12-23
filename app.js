const KEY = 'koshbasshylyk-300-v2';
const app = document.querySelector('#app');
let questions = [];
let state = { answers: Array(300).fill(null), current: 0, done: false };
let view = 'home';

const safe = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const count = () => state.answers.filter(Number.isInteger).length;
const score = () => state.answers.reduce((sum, answer, i) => sum + (answer === questions[i].correct ? 1 : 0), 0);
const save = () => localStorage.setItem(KEY, JSON.stringify(state));
const load = () => {
  try {
    const stored = JSON.parse(localStorage.getItem(KEY));
    if (Array.isArray(stored?.answers) && stored.answers.length === 300) {
      state.answers = stored.answers.map((x, i) => Number.isInteger(x) && x >= 0 && x < questions[i].options.length ? x : null);
      state.current = Number.isInteger(stored.current) ? Math.min(299, Math.max(0, stored.current)) : 0;
      state.done = stored.done === true && count() === 300;
    }
  } catch { localStorage.removeItem(KEY); }
};
const render = () => {
  app.innerHTML = view === 'quiz' ? quizHTML() : view === 'result' ? resultHTML() : homeHTML();
  bind();
};
function homeHTML() {
  const started = count() > 0;
  return `<div class="main-wrap">
    <section class="hero">
      <div class="hero-copy">
        <span class="eyebrow">Интерактив тест</span>
        <h1>Көшбасшылықты қаншалықты білесіз?</h1>
        <p>Нордхаус және басқа көшбасшылық зерттеушілерінің ұғымдары бойынша 300 сұрақ. Әр сұрақта бес жауап нұсқасы бар. Жауап берген бойда оның дұрыс не қате екенін көресіз.</p>
        <div class="hero-actions"><button class="btn btn-primary" data-action="start">${started ? 'Тестті жалғастыру' : 'Тестті бастау'}</button>${state.done ? '<button class="btn btn-secondary" data-action="show-result">Нәтижені көру</button>' : ''}</div>
        ${started ? `<p class="muted" style="font-size:.9rem;margin-top:18px">${count()} / 300 сұраққа жауап берілді. Ілгерілеуіңіз сақталған.</p>` : ''}
      </div>
      <div class="hero-visual" aria-hidden="true"><div class="visual-top">БІЛІМДІ ТЕКСЕРУ</div><div class="visual-number">300</div><div class="visual-bottom">Сұрақтарға жауап беріңіз. Нәтижеңізді бірден біліңіз.</div></div>
    </section>
    <section class="feature-row" aria-label="Тест мүмкіндіктері">
      <div class="feature-card"><strong>300 сұрақ</strong><span>Барлық сұрақ бастапқы тізімнен алынды.</span></div>
      <div class="feature-card"><strong>Өзіңізге ыңғайлы қарқын</strong><span>Жауаптар осы браузерде автоматты сақталады.</span></div>
      <div class="feature-card"><strong>Нақты нәтиже</strong><span>Дұрыс жауап саны және қателерге шолу.</span></div>
    </section>
  </div>`;
}
function quizHTML() {
  const i = state.current, q = questions[i], answered = count(), pct = answered / 3;
  const chosen = state.answers[i];
  const feedback = chosen === null ? '' : chosen === q.correct
    ? '<div class="answer-feedback correct" role="status">Дұрыс жауап!</div>'
    : `<div class="answer-feedback wrong" role="status">Қате жауап. Дұрысы: <strong>${safe(q.options[q.correct])}</strong></div>`;
  const page = Math.floor(i / 50);
  const grid = Array.from({length: 50}, (_, n) => page * 50 + n).filter(n => n < 300).map(n => {
    const status = state.answers[n] === null ? '' : state.answers[n] === questions[n].correct ? 'correct' : 'wrong';
    const label = status === 'correct' ? ', дұрыс жауап' : status === 'wrong' ? ', қате жауап' : '';
    return `<button class="jump ${status} ${n === i ? 'current' : ''}" data-jump="${n}" aria-label="${n+1}-сұрақ${label}" ${n === i ? 'aria-current="step"' : ''}>${n+1}</button>`;
  }).join('');
  const sections = Array.from({length:6},(_,n)=>`<option value="${n}" ${n===page?'selected':''}>${n*50+1}–${(n+1)*50}</option>`).join('');
  return `<div class="main-wrap quiz-layout">
    <div>
      <div class="quiz-head"><span class="eyebrow">Көшбасшылық тесті</span><h1>Сұрақ ${i+1} / 300</h1><div class="progress-wrap" role="progressbar" aria-label="Жауап берілген сұрақтар" aria-valuenow="${answered}" aria-valuemin="0" aria-valuemax="300"><div class="progress-bar" style="width:${pct}%"></div></div><div class="progress-meta"><span>${answered} жауап берілді</span><span>${Math.round(pct)}%</span></div></div>
      <section class="card question-card" aria-labelledby="question-title">
        <div class="question-meta"><span>${page+1}-бөлім · ${i+1}-сұрақ</span><span>${chosen === null ? 'Жауап таңдалмаған' : chosen === q.correct ? 'Дұрыс жауап' : 'Қате жауап'}</span></div>
        <h2 id="question-title" class="question-title">${safe(q.question)}</h2>
        ${feedback}
        <div class="options" role="group" aria-label="Жауап нұсқалары">${q.options.map((opt,n)=>`<button type="button" class="option ${chosen === n ? 'selected' : ''} ${chosen !== null && n === q.correct ? 'is-correct' : ''} ${chosen === n && n !== q.correct ? 'is-wrong' : ''}" data-option="${n}" aria-pressed="${chosen === n}"><span class="option-letter">${'ABCDE'[n]}</span><span>${safe(opt)}</span></button>`).join('')}</div>
        <div class="quiz-actions"><button class="btn btn-secondary" data-action="prev" ${i===0?'disabled':''}>Алдыңғы сұрақ</button><div class="action-right"><button class="btn btn-ghost" data-action="home">Басты бет</button>${answered===300 ? '<button class="btn btn-primary" data-action="finish">Нәтижені көру</button>' : `<button class="btn btn-primary" data-action="next">${i===299?'Жауапсыз сұраққа өту':'Келесі сұрақ'}</button>`}</div></div>
      </section>
    </div>
    <aside class="card side-card"><h2>Сұрақтар тізімі</h2><p>Кез келген сұраққа қайта оралып, жауабыңызды өзгерте аласыз.</p><label class="jump-label" for="section">Бөлімді таңдау</label><div class="select-wrap"><select id="section">${sections}</select></div><div class="question-grid">${grid}</div><div class="side-note"><span class="legend-dot legend-correct"></span> Дұрыс жауап &nbsp; <span class="legend-dot legend-wrong"></span> Қате жауап<br>Нәтиже 300 сұрақтың бәріне жауап бергенде ашылады.</div></aside>
  </div>`;
}
function resultHTML() {
  const correct = score(), wrong = 300-correct, pct = Math.round(correct/3);
  const mistakes = questions.map((q,i)=>({q,i,answer:state.answers[i]})).filter(x=>x.answer!==x.q.correct);
  const review = mistakes.length ? mistakes.map(({q,i,answer})=>`<details class="card review-item"><summary><span>${i+1}. ${safe(q.question)}</span></summary><div class="review-body"><p>Сіздің жауабыңыз: ${safe(q.options[answer])}</p><p><strong>Дұрыс жауап: ${safe(q.options[q.correct])}</strong></p></div></details>`).join('') : '<div class="card review-item">Керемет! Барлық сұраққа дұрыс жауап бердіңіз.</div>';
  return `<div class="main-wrap">
    <div class="result-hero"><div><span class="eyebrow">Тест аяқталды</span><h1>Сіздің нәтижеңіз</h1><p>300 сұрақтың ${correct}-іне дұрыс жауап бердіңіз.</p></div><div class="score-ring" style="--pct:${pct}%"><div class="score-ring-inner"><strong>${pct}%</strong><span>дұрыс</span></div></div></div>
    <div class="result-stats"><div class="card stat"><strong>${correct}</strong><span>Дұрыс жауап</span></div><div class="card stat"><strong>${wrong}</strong><span>Қате жауап</span></div><div class="card stat"><strong>300</strong><span>Барлық сұрақ</span></div></div>
    <div class="hero-actions"><button class="btn btn-primary" data-action="restart">Қайта бастау</button><button class="btn btn-secondary" data-action="home">Басты бет</button></div>
    <div class="review-title"><h2>Қате жауаптарға шолу</h2><span class="muted">${mistakes.length} сұрақ</span></div><div class="review-list">${review}</div>
  </div>`;
}
function bind() {
  app.querySelectorAll('[data-option]').forEach(button => button.addEventListener('click', () => {
    state.answers[state.current] = Number(button.dataset.option); state.done = false; save(); render();
    app.querySelector(`[data-option="${button.dataset.option}"]`)?.focus();
    app.querySelector('.answer-feedback')?.scrollIntoView({block:'nearest',behavior:'smooth'});
  }));
  app.querySelectorAll('[data-jump]').forEach(button => button.addEventListener('click', () => jump(Number(button.dataset.jump))));
  const section = app.querySelector('#section');
  section?.addEventListener('change', () => jump(Number(section.value)*50));
  app.querySelectorAll('[data-action]').forEach(button => button.addEventListener('click', () => {
    switch(button.dataset.action) {
      case 'start': view='quiz'; break;
      case 'home': view='home'; break;
      case 'prev': state.current=Math.max(0,state.current-1); break;
      case 'next': state.current=state.current===299 ? state.answers.findIndex(x=>x===null) : state.current+1; break;
      case 'finish': if(count()===300){state.done=true;view='result';} break;
      case 'show-result': view='result'; break;
      case 'restart': if(confirm('Тестті қайта бастасаңыз, бұрынғы жауаптар өшіріледі. Жалғастырасыз ба?')){state={answers:Array(300).fill(null),current:0,done:false};view='quiz';} break;
    }
    save();render();window.scrollTo({top:0,behavior:'smooth'});
  }));
}
function jump(index) { state.current=Math.min(299,Math.max(0,index)); save(); render();window.scrollTo({top:0,behavior:'smooth'}); }
async function init() {
  try {
    const response=await fetch('questions.json');
    if(!response.ok)throw new Error('questions unavailable');
    questions=await response.json();
    if(questions.length!==300 || questions.some((q,i)=>q.id!==i+1||q.options.length!==5||q.correct<0||q.correct>4))throw new Error('invalid questions');
    load();view=state.done?'result':'home';render();
  } catch {
    app.innerHTML='<div class="main-wrap"><div class="card error-card"><h1>Сұрақтарды ашу мүмкін болмады</h1><p>Бетті жаңартып көріңіз.</p></div></div>';
  }
}
document.querySelector('#brand-home').addEventListener('click', event => { event.preventDefault(); view='home'; render(); window.scrollTo({top:0,behavior:'smooth'}); });
init();
