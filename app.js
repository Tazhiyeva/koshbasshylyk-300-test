const KEY = 'koshbasshylyk-300-v3';
const OLD_KEY = 'koshbasshylyk-300-v2';
const SIZE = 30;
const VARIANTS = 10;
const app = document.querySelector('#app');
let questions = [];
let state = {answers:Array(300).fill(null), review:Array(300).fill(null), variant:0, current:0};
let view = 'home';

const safe = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const start = v => v * SIZE;
const ids = v => Array.from({length:SIZE}, (_, n) => start(v) + n);
const answered = v => ids(v).filter(i => state.answers[i] !== null).length;
const correct = v => ids(v).filter(i => state.answers[i] === questions[i].correct).length;
const errors = v => ids(v).filter(i => state.answers[i] !== null && state.answers[i] !== questions[i].correct);
const remaining = v => errors(v).filter(i => state.review[i] !== questions[i].correct);
const totalRemaining = () => Array.from({length:VARIANTS}, (_, v) => remaining(v).length).reduce((a,b) => a+b, 0);
const save = () => localStorage.setItem(KEY, JSON.stringify(state));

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
    if (!saved) save();
  } catch { localStorage.removeItem(KEY); }
}

function render() {
  app.innerHTML = ({home:homeHTML, quiz:quizHTML, result:resultHTML, mistakes:mistakesHTML, practice:practiceHTML})[view]();
  document.querySelector('#mistake-count').textContent = totalRemaining();
  bind();
}

function homeHTML() {
  const cards = Array.from({length:VARIANTS}, (_, v) => {
    const done = answered(v), pending = remaining(v).length;
    return `<article class="card variant-card"><div class="variant-top"><span class="eyebrow">${v+1}-нұсқа</span><span class="variant-range">${start(v)+1}–${start(v)+SIZE}-сұрақ</span></div><h2>${done === SIZE ? 'Аяқталды' : done ? 'Жалғастыруға болады' : 'Тестке дайын'}</h2><p>${done} / 30 жауап берілді${pending ? ` · ${pending} қате сұрақ` : ''}</p><div class="variant-meter"><span style="width:${done/SIZE*100}%"></span></div><div class="variant-actions"><button class="btn btn-primary" data-action="open-variant" data-variant="${v}">${done ? 'Нұсқаны ашу' : 'Бастау'}</button>${done === SIZE ? `<button class="btn btn-secondary" data-action="show-result" data-variant="${v}">Нәтиже</button>` : ''}</div></article>`;
  }).join('');
  return `<div class="main-wrap"><section class="variant-hero"><span class="eyebrow">Көшбасшылық тесті</span><h1>10 нұсқа · әрқайсысы 30 сұрақ</h1><p>Әр нұсқаны бөлек тапсырып, нәтижесін бірден көріңіз. Қате жауаптар «Қатемен жұмыс» бөліміне жиналады.</p><div class="hero-actions"><button class="btn btn-secondary" data-action="mistakes">Қатемен жұмыс · ${totalRemaining()}</button></div><small>${state.answers.filter(n=>n!==null).length} / 300 сұраққа жауап берілді. Жауаптарыңыз сақталады.</small></section><div class="variant-grid">${cards}</div></div>`;
}

function feedbackHTML(q, chosen) {
  if (chosen === null) return '';
  return chosen === q.correct ? '<div class="answer-feedback correct" role="status">Дұрыс жауап!</div>' : `<div class="answer-feedback wrong" role="status">Қате жауап. Дұрысы: <strong>${safe(q.options[q.correct])}</strong></div>`;
}
function optionsHTML(q, chosen, mode) {
  return q.options.map((text,n)=>`<button type="button" class="option ${chosen===n?'selected':''} ${chosen!==null&&n===q.correct?'is-correct':''} ${chosen===n&&n!==q.correct?'is-wrong':''}" data-option="${n}" data-mode="${mode}" aria-pressed="${chosen===n}"><span class="option-letter">${'ABCDE'[n]}</span><span>${safe(text)}</span></button>`).join('');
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
  const review=list.length?list.map(i=>`<details class="card review-item"><summary><span>${i+1}. ${safe(questions[i].question)}</span></summary><div class="review-body"><p>Сіздің жауабыңыз: ${safe(questions[i].options[state.answers[i]])}</p><p><strong>Дұрыс жауап: ${safe(questions[i].options[questions[i].correct])}</strong></p></div></details>`).join(''):'<div class="card review-item">Барлық сұраққа дұрыс жауап бердіңіз!</div>';
  return `<div class="main-wrap"><div class="result-hero"><div><span class="eyebrow">${v+1}-нұсқа аяқталды</span><h1>Сіздің нәтижеңіз</h1><p>30 сұрақтың ${got}-ына дұрыс жауап бердіңіз.</p></div><div class="score-ring" style="--pct:${pct}%"><div class="score-ring-inner"><strong>${pct}%</strong><span>дұрыс</span></div></div></div><div class="result-stats"><div class="card stat"><strong>${got}</strong><span>Дұрыс жауап</span></div><div class="card stat"><strong>${wrong}</strong><span>Қате жауап</span></div><div class="card stat"><strong>30</strong><span>Барлық сұрақ</span></div></div><div class="hero-actions"><button class="btn btn-primary" data-action="home">Басқа нұсқалар</button>${remaining(v).length?`<button class="btn btn-secondary" data-action="start-practice" data-variant="${v}">Қатемен жұмыс · ${remaining(v).length}</button>`:''}<button class="btn btn-ghost" data-action="open-variant" data-variant="${v}">Нұсқаны қайта қарау</button></div><div class="review-title"><h2>Қате жауаптарға шолу</h2><span class="muted">${list.length} сұрақ</span></div><div class="review-list">${review}</div></div>`;
}

function mistakesHTML() {
  const groups=Array.from({length:VARIANTS},(_,v)=>{
    const list=errors(v), pending=remaining(v).length;
    const rows=list.map(i=>`<button class="mistake-link ${state.review[i]===questions[i].correct?'resolved':''}" data-action="practice-question" data-index="${i}"><span>${i+1}. ${safe(questions[i].question)}</span><strong>${state.review[i]===questions[i].correct?'Түзетілді':'Қайта тапсыру'}</strong></button>`).join('');
    return `<section class="card mistake-group"><div class="mistake-group-head"><div><span class="eyebrow">${v+1}-нұсқа</span><h2>${pending} қате сұрақ қалды</h2></div>${pending?`<button class="btn btn-primary" data-action="start-practice" data-variant="${v}">Қайта тапсыру</button>`:''}</div>${list.length?`<div class="mistake-list">${rows}</div>`:'<p class="muted">Бұл нұсқада қате жауап жоқ.</p>'}</section>`;
  }).join('');
  return `<div class="main-wrap"><div class="section-heading"><div><span class="eyebrow">Қатемен жұмыс</span><h1>Қате сұрақтарды қайта тапсыру</h1><p>Әр нұсқада қате жауап берілген сұрақтар осында жиналады. Дұрыс жауап берген сайын «түзетілді» деп белгіленеді.</p></div><button class="btn btn-secondary" data-action="home">Нұсқаларға оралу</button></div><div class="mistake-groups">${groups}</div></div>`;
}

function practiceHTML() {
  const v=state.variant,i=state.current,q=questions[i],chosen=state.review[i],pending=remaining(v);
  return `<div class="main-wrap quiz-layout"><div><div class="quiz-head"><span class="eyebrow">Қатемен жұмыс · ${v+1}-нұсқа</span><h1>${i+1}-сұрақ</h1><div class="progress-meta"><span>${pending.length} қате сұрақ қалды</span></div></div><section class="card question-card" aria-labelledby="question-title"><div class="question-meta"><span>Қайта тапсыру</span><span>${chosen===null?'Жауап таңдалмаған':chosen===q.correct?'Түзетілді':'Қате жауап'}</span></div><h2 id="question-title" class="question-title">${safe(q.question)}</h2>${feedbackHTML(q,chosen)}<div class="options" role="group" aria-label="Жауап нұсқалары">${optionsHTML(q,chosen,'practice')}</div><div class="quiz-actions"><button class="btn btn-secondary" data-action="mistakes">Қателер тізімі</button><div class="action-right">${pending.length?'<button class="btn btn-primary" data-action="next-practice">Келесі қате сұрақ</button>':'<button class="btn btn-primary" data-action="mistakes">Барлығы түзетілді</button>'}</div></div></section></div><aside class="card side-card"><h2>${v+1}-нұсқаның қателері</h2><p>Жасыл — түзетілді, қызыл — қайта қарау керек.</p><div class="question-grid">${numberGrid(errors(v),'practice')}</div></aside></div>`;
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
    if(button.dataset.mode==='practice') state.review[i]=n;
    else { if(state.answers[i]!==n) state.review[i]=null; state.answers[i]=n; }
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
