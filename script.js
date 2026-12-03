/* Library Management System – by Pradyum Gupta
   Data is stored in the browser (localStorage). */
const $ = s => document.querySelector(s);
const LOAN_DAYS = 14, FINE_PER_DAY = 5;
const KEY = 'lms_pradyum_v1';

const seed = {
  books: [
    {id:1,title:'Wings of Fire',author:'A.P.J. Abdul Kalam',cat:'Biography',qty:3},
    {id:2,title:'The Alchemist',author:'Paulo Coelho',cat:'Fiction',qty:2},
    {id:3,title:'Let Us C',author:'Yashavant Kanetkar',cat:'Technology',qty:4},
    {id:4,title:'Discovery of India',author:'Jawaharlal Nehru',cat:'History',qty:2},
    {id:5,title:'Introduction to Algorithms',author:'T. H. Cormen',cat:'Technology',qty:2},
    {id:6,title:'Godan',author:'Premchand',cat:'Fiction',qty:3}
  ],
  members: [
    {id:1,name:'Aarav Singh',email:'aarav@college.edu',phone:'9876500001'},
    {id:2,name:'Riya Sharma',email:'riya@college.edu',phone:'9876500002'},
    {id:3,name:'Kunal Verma',email:'kunal@college.edu',phone:'9876500003'}
  ],
  issues: [] , seq: 10
};
let db = JSON.parse(localStorage.getItem(KEY) || 'null') || seed;
const save = () => localStorage.setItem(KEY, JSON.stringify(db));
const nid = () => ++db.seq;
const today = () => new Date().toISOString().slice(0,10);
const addDays = (d,n) => { const x = new Date(d); x.setDate(x.getDate()+n); return x.toISOString().slice(0,10); };
const daysLate = due => Math.max(0, Math.floor((new Date(today()) - new Date(due)) / 864e5));
const book = id => db.books.find(b => b.id === id);
const member = id => db.members.find(m => m.id === id);
const avail = b => b.qty - db.issues.filter(i => i.bookId === b.id && !i.returned).length;
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

if (!db.issues.length && db === seed) {
  db.issues.push({id:nid(),bookId:1,memberId:1,date:addDays(today(),-20),due:addDays(today(),-6),returned:null});
  db.issues.push({id:nid(),bookId:3,memberId:2,date:addDays(today(),-3),due:addDays(today(),11),returned:null});
  save();
}

let view = 'dash';
const titles = {dash:'Dashboard',books:'Books',members:'Members',issues:'Issue & Return'};

function toast(t){ const e=$('#toast'); e.textContent=t; e.classList.add('show'); setTimeout(()=>e.classList.remove('show'),2200); }

function render(){
  const q = $('#search').value.toLowerCase();
  $('#title').textContent = titles[view];
  $('#add').style.display = view==='dash' ? 'none' : '';
  $('#add').textContent = view==='issues' ? '+ Issue book' : view==='books' ? '+ Add book' : '+ Add member';
  document.querySelectorAll('#nav button').forEach(b => b.classList.toggle('on', b.dataset.v===view));
  $('#view').innerHTML = ({dash,books,members,issues})[view](q);
}

function dash(){
  const out = db.issues.filter(i=>!i.returned), over = out.filter(i=>daysLate(i.due)>0);
  const fine = over.reduce((s,i)=>s+daysLate(i.due)*FINE_PER_DAY,0);
  const cats = {}; db.books.forEach(b => cats[b.cat]=(cats[b.cat]||0)+b.qty);
  const max = Math.max(...Object.values(cats),1);
  const recent = [...db.issues].reverse().slice(0,5);
  return `<div class="grid">
    <div class="stat"><small>Total books</small><b>${db.books.reduce((s,b)=>s+b.qty,0)}</b></div>
    <div class="stat" style="--c:#4c6fff"><small>Members</small><b>${db.members.length}</b></div>
    <div class="stat" style="--c:#e8a317"><small>Currently issued</small><b>${out.length}</b></div>
    <div class="stat" style="--c:#d6455d"><small>Overdue · fine ₹${fine}</small><b>${over.length}</b></div>
  </div>
  <div class="two">
    <div class="card"><h3>Recent activity</h3>${recent.length?`<table><thead><tr><th>Book</th><th>Member</th><th>Status</th></tr></thead><tbody>${recent.map(i=>`<tr><td>${esc(book(i.bookId)?.title||'-')}</td><td>${esc(member(i.memberId)?.name||'-')}</td><td>${status(i)}</td></tr>`).join('')}</tbody></table>`:'<div class="empty">No activity yet</div>'}</div>
    <div class="card"><h3>Books by category</h3>${Object.entries(cats).map(([c,n])=>`<div class="bar"><span>${esc(c)}</span><div><i style="width:${n/max*100}%"></i></div><b>${n}</b></div>`).join('')}</div>
  </div>`;
}

function status(i){
  if (i.returned) return '<span class="tag ok">Returned</span>';
  const l = daysLate(i.due);
  return l>0 ? `<span class="tag no">Overdue ${l}d · ₹${l*FINE_PER_DAY}</span>` : `<span class="tag warn">Due ${i.due}</span>`;
}

function books(q){
  const rows = db.books.filter(b => (b.title+b.author+b.cat).toLowerCase().includes(q));
  if (!rows.length) return '<div class="empty card">No books found</div>';
  return `<div class="tw"><table><thead><tr><th>Title</th><th>Author</th><th>Category</th><th>Available</th><th></th></tr></thead><tbody>${rows.map(b=>{const a=avail(b);return `<tr><td><b>${esc(b.title)}</b></td><td>${esc(b.author)}</td><td>${esc(b.cat)}</td><td><span class="tag ${a?'ok':'no'}">${a} / ${b.qty}</span></td><td><button class="btn sm red" onclick="del('books',${b.id})">Delete</button></td></tr>`}).join('')}</tbody></table></div>`;
}

function members(q){
  const rows = db.members.filter(m => (m.name+m.email+m.phone).toLowerCase().includes(q));
  if (!rows.length) return '<div class="empty card">No members found</div>';
  return `<div class="tw"><table><thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Books held</th><th></th></tr></thead><tbody>${rows.map(m=>`<tr><td><b>${esc(m.name)}</b></td><td>${esc(m.email)}</td><td>${esc(m.phone)}</td><td>${db.issues.filter(i=>i.memberId===m.id&&!i.returned).length}</td><td><button class="btn sm red" onclick="del('members',${m.id})">Delete</button></td></tr>`).join('')}</tbody></table></div>`;
}

function issues(q){
  const rows = [...db.issues].reverse().filter(i => ((book(i.bookId)?.title||'')+(member(i.memberId)?.name||'')).toLowerCase().includes(q));
  if (!rows.length) return '<div class="empty card">No records yet. Click “Issue book”.</div>';
  return `<div class="tw"><table><thead><tr><th>Book</th><th>Member</th><th>Issued</th><th>Status</th><th></th></tr></thead><tbody>${rows.map(i=>`<tr><td><b>${esc(book(i.bookId)?.title||'-')}</b></td><td>${esc(member(i.memberId)?.name||'-')}</td><td>${i.date}</td><td>${status(i)}</td><td>${i.returned?'':`<button class="btn sm" onclick="ret(${i.id})">Return</button>`}</td></tr>`).join('')}</tbody></table></div>`;
}

window.del = (t,id) => {
  if (t==='books' && db.issues.some(i=>i.bookId===id&&!i.returned)) return toast('Book is currently issued');
  if (t==='members' && db.issues.some(i=>i.memberId===id&&!i.returned)) return toast('Member has unreturned books');
  if (!confirm('Delete this record?')) return;
  db[t] = db[t].filter(x=>x.id!==id); save(); render(); toast('Deleted');
};
window.ret = id => {
  const i = db.issues.find(x=>x.id===id); const l = daysLate(i.due);
  i.returned = today(); save(); render();
  toast(l ? `Returned. Fine to collect: ₹${l*FINE_PER_DAY}` : 'Book returned');
};

/* ---- add forms ---- */
const field = (l,n,t='text',extra='') => `<label>${l}<input name="${n}" type="${t}" required ${extra}></label>`;
function openForm(){
  let h = '';
  if (view==='books') h = `<h3>Add book</h3>${field('Title','title')}${field('Author','author')}${field('Category','cat')}${field('Copies','qty','number','min="1" value="1"')}`;
  if (view==='members') h = `<h3>Add member</h3>${field('Full name','name')}${field('Email','email','email')}${field('Phone','phone','tel','pattern="[0-9]{10}" title="10 digit number"')}`;
  if (view==='issues') {
    const bo = db.books.filter(b=>avail(b)>0).map(b=>`<option value="${b.id}">${esc(b.title)}</option>`).join('');
    const mo = db.members.map(m=>`<option value="${m.id}">${esc(m.name)}</option>`).join('');
    if (!bo || !mo) return toast('Add books and members first');
    h = `<h3>Issue book</h3><label>Book<select name="bookId">${bo}</select></label><label>Member<select name="memberId">${mo}</select></label><p style="font-size:.8rem;color:var(--mute)">Due in ${LOAN_DAYS} days · fine ₹${FINE_PER_DAY}/day after that.</p>`;
  }
  $('#mform').innerHTML = h + `<div class="row"><button type="button" class="btn ghost" onclick="closeForm()">Cancel</button><button class="btn">Save</button></div>`;
  $('#modal').hidden = false; $('#mform input,#mform select')?.focus();
}
window.closeForm = () => $('#modal').hidden = true;

$('#mform').addEventListener('submit', e => {
  e.preventDefault(); const f = Object.fromEntries(new FormData(e.target));
  if (view==='books') db.books.push({id:nid(),title:f.title.trim(),author:f.author.trim(),cat:f.cat.trim(),qty:+f.qty});
  if (view==='members') db.members.push({id:nid(),name:f.name.trim(),email:f.email.trim(),phone:f.phone});
  if (view==='issues') db.issues.push({id:nid(),bookId:+f.bookId,memberId:+f.memberId,date:today(),due:addDays(today(),LOAN_DAYS),returned:null});
  save(); closeForm(); render(); toast('Saved');
});
$('#modal').addEventListener('click', e => { if (e.target.id==='modal') closeForm(); });
addEventListener('keydown', e => { if (e.key==='Escape') closeForm(); });
$('#add').onclick = openForm;
$('#search').oninput = render;
$('#nav').addEventListener('click', e => { if (e.target.dataset.v) { view = e.target.dataset.v; $('#search').value=''; render(); } });
render();
