
// Simple PWA boot
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('service-worker.js');
  });
}

const $ = (sel, ctx=document) => ctx.querySelector(sel);
const $$ = (sel, ctx=document) => Array.from(ctx.querySelectorAll(sel));

const state = {
  view: 'home', // 'home' | 'list'
  bloque: null, // 'TASK' | 'Educación Especial'
  query: '',
  meEmail: localStorage.getItem('meEmail') || ''
};

const contacts = (window.__CONTACTS__ || []).map(c => ({
  ...c,
  bloque: (!c.bloque || c.bloque.toLowerCase().startsWith('task')) ? 'TASK' :
          (c.bloque.toLowerCase().includes('educ')) ? 'Educación Especial' : c.bloque
}));

function setMeEmail(val){
  state.meEmail = val.trim();
  localStorage.setItem('meEmail', state.meEmail);
}

function onPointerGlow(e){
  const btn = e.currentTarget;
  const rect = btn.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;
  btn.style.setProperty('--x', x+'px');
  btn.style.setProperty('--y', y+'px');
}

function render(){
  const app = $('#app');
  app.innerHTML = '';
  const container = document.createElement('div');
  container.className = 'container';

  // Header
  const header = document.createElement('div');
  header.className = 'header';
  header.innerHTML = `
    <div class="brand">
      <div class="logo"></div>
      <div>
        <div class="title">Contactos • EE & TASK</div>
        <div class="sub">Directorio interno — Mayagüez Academy</div>
      </div>
    </div>
    <div style="display:flex; gap:8px; align-items:center;">
      <button class="icon-btn" id="settingsBtn" title="Ajustes">⚙️</button>
      <button class="icon-btn" id="installBtn" title="Instalar">⬇️</button>
    </div>
  `;
  container.appendChild(header);

  // Views
  if(state.view === 'home'){
    const hero = document.createElement('div');
    hero.className = 'hero';

    const card1 = document.createElement('div');
    card1.className = 'card';
    card1.innerHTML = `
      <h2>Buscar por bloque</h2>
      <p class="sub" style="margin:4px 0 12px;">Elige un bloque para ver el directorio.</p>
      <div style="display:grid; grid-template-columns:1fr; gap:12px;">
        <button class="glow-btn pulse" id="btnTask"><span class="label">👨🏽‍🏭 Bloque TASK</span></button>
        <button class="glow-btn pulse" id="btnEE"><span class="label">🧩 Educación Especial</span></button>
      </div>
    `;
    hero.appendChild(card1);

    const card2 = document.createElement('div');
    card2.className = 'card';
    card2.innerHTML = `
      <h2>Atajos útiles</h2>
      <div class="sub">Consejos:</div>
      <ul style="margin:8px 0 0 18px; color:#cbd5e1; line-height:1.7;">
        <li>Puedes guardar tu correo remitente en <b>Ajustes</b>. Al escribir, se añadirá en el cuerpo.</li>
        <li>Usa el buscador para filtrar por nombre.</li>
        <li>Los datos se guardan localmente y no se suben a ningún servidor.</li>
      </ul>
      <div class="footer-note">Actualizado automáticamente desde el archivo provisto.</div>
    `;
    hero.appendChild(card2);

    container.appendChild(hero);

    setTimeout(()=>{
      $('#btnTask')?.addEventListener('pointermove', onPointerGlow);
      $('#btnEE')?.addEventListener('pointermove', onPointerGlow);
      $('#btnTask')?.addEventListener('click', ()=>{ state.view='list'; state.bloque='TASK'; render(); });
      $('#btnEE')?.addEventListener('click', ()=>{ state.view='list'; state.bloque='Educación Especial'; render(); });
    },0);

  } else if (state.view === 'list'){
    // Tabs
    const tabs = document.createElement('div');
    tabs.className = 'tabs';
    tabs.innerHTML = `
      <div class="tab ${state.bloque==='TASK'?'active':''}" data-b="TASK">TASK</div>
      <div class="tab ${state.bloque==='Educación Especial'?'active':''}" data-b="Educación Especial">Educación Especial</div>
      <div class="tab" id="backHome">← Inicio</div>
    `;
    container.appendChild(tabs);

    tabs.addEventListener('click', (e)=>{
      const el = e.target.closest('.tab');
      if(!el) return;
      if(el.id==='backHome'){ state.view='home'; render(); return; }
      const b = el.getAttribute('data-b');
      if(b){ state.bloque = b; $$('.tab', tabs).forEach(x=>x.classList.remove('active')); el.classList.add('active'); render();}
    });

    // Search
    const search = document.createElement('div');
    search.className = 'search';
    search.innerHTML = `
      🔎 <input id="q" placeholder="Buscar por nombre..." value="${state.query}">
      <button class="icon-btn" id="clear">✖</button>
    `;
    container.appendChild(search);

    const q = $('#q', search);
    const clear = $('#clear', search);
    q.addEventListener('input', (e)=>{ state.query = e.target.value; renderList(); });
    clear.addEventListener('click', ()=>{ state.query=''; q.value=''; renderList(); });

    // List
    const listWrap = document.createElement('div');
    listWrap.className='card';
    listWrap.innerHTML = `<div class="list" id="list"></div>`;
    container.appendChild(listWrap);

    app.appendChild(container);

    renderList();
  }

  document.body.appendChild(container);

  // Settings and install prompt
  $('#settingsBtn')?.addEventListener('click', openSettingsModal);

  let deferredPrompt;
  window.addEventListener('beforeinstallprompt', (e)=>{
    e.preventDefault();
    deferredPrompt = e;
  });
  $('#installBtn')?.addEventListener('click', async ()=>{
    if(deferredPrompt){ deferredPrompt.prompt(); await deferredPrompt.userChoice; deferredPrompt = null; }
    else alert('Si el botón no funciona, añade la app desde el menú del navegador: “Añadir a pantalla de inicio”.');
  });
}

function renderList(){
  const list = $('#list');
  if(!list) return;
  // Filter contacts by bloque
  const items = contacts.filter(c => c.bloque === state.bloque);
  const q = (state.query || '').toLowerCase();
  const filtered = !q ? items : items.filter(c => (c.nombre || '').toLowerCase().includes(q));
  // Sort alphabetically by name
  filtered.sort((a,b)=> (a.nombre||'').localeCompare(b.nombre||''));
  list.innerHTML = '';
  filtered.forEach(c => {
    const item = document.createElement('div');
    item.className = 'item';
    item.innerHTML = `
      <div>
        <div class="name">${c.nombre || '(Sin nombre)'}</div>
        <div class="muted">${c.salon || ''}</div>
      </div>
      <div class="badge">${c.bloque}</div>
    `;
    item.addEventListener('click', ()=> openContactModal(c));
    list.appendChild(item);
  });
  if(!filtered.length){
    const empty = document.createElement('div');
    empty.className = 'sub';
    empty.style.padding = '8px';
    empty.textContent = 'Sin resultados.';
    list.appendChild(empty);
  }
}

function openSettingsModal(){
  const modal = ensureModal();
  modal.innerHTML = `
    <h3 style="margin:0 0 10px;">Ajustes</h3>
    <div class="row"><div>Mi correo</div><div><input id="me_email" placeholder="tu@correo.com" value="${state.meEmail}" style="width:100%; padding:10px; border-radius:10px; background: rgba(255,255,255,.04); border:1px solid rgba(255,255,255,.12); color:white;"></div></div>
    <div class="notice">Nota: Los navegadores no permiten cambiar el remitente (“From”) automáticamente. Al abrir el correo se usará tu cliente por defecto; aquí guardamos tu correo para añadirlo en el cuerpo del mensaje.</div>
    <div class="actions">
      <button class="btn primary" id="save">Guardar</button>
      <button class="btn" id="close">Cerrar</button>
    </div>
  `;
  $('#save', modal).addEventListener('click', ()=>{ setMeEmail($('#me_email', modal).value); closeModal(); alert('Guardado.'); });
  $('#close', modal).addEventListener('click', closeModal);
  showModal();
}

function openContactModal(c){
  const modal = ensureModal();
  modal.innerHTML = `
    <h3 style="margin:0 0 10px;">${c.nombre || '(Sin nombre)'}</h3>
    <div class="row"><div>Bloque</div><div>${c.bloque || ''}</div></div>
    <div class="row"><div>Salón/Oficina</div><div>${c.salon || ''}</div></div>
    <div class="row"><div>Email</div><div><a href="mailto:${c.email}?subject=${encodeURIComponent('Contacto — ' + (c.nombre||''))}&body=${encodeURIComponent(buildBody(c))}">${c.email || ''}</a></div></div>
    <div class="row"><div>Estudiantes</div><div>${c.estudiantes || ''}</div></div>
    <div class="actions">
      <a class="btn primary" href="mailto:${c.email}?subject=${encodeURIComponent('Contacto — ' + (c.nombre||''))}&body=${encodeURIComponent(buildBody(c))}">Escribir correo</a>
      <button class="btn" id="close">Cerrar</button>
    </div>
    <div class="notice">Al abrir el correo se usará tu cliente configurado en el dispositivo.</div>
  `;
  $('#close', modal).addEventListener('click', closeModal);
  showModal();
}

function buildBody(c){
  const me = state.meEmail ? `\n\n— Enviado por: ${state.meEmail}` : '';
  return `Saludos ${c.nombre || ''},${me}`;
}

let modalBackdrop;
function ensureModal(){
  if(!modalBackdrop){
    modalBackdrop = document.createElement('div');
    modalBackdrop.className = 'modal-backdrop';
    modalBackdrop.innerHTML = `<div class="modal" id="modal"></div>`;
    document.body.appendChild(modalBackdrop);
    modalBackdrop.addEventListener('click', (e)=>{ if(e.target===modalBackdrop) closeModal(); });
  }
  return $('#modal', modalBackdrop);
}
function showModal(){ modalBackdrop.style.display='flex'; }
function closeModal(){ modalBackdrop.style.display='none'; }

render();
