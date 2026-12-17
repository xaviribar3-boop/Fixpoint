const SERVICES = ['Screen replacement','Battery replacement','Charging port','Water damage','Software and virus removal','Keyboard repair','Data recovery'];
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money = n => Number(n).toLocaleString('en-US') + ' RWF';
const phoneNum = p => String(p).replace(/\D/g, '').replace(/^0/, '250');
const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);

/* ---------- Data (sample technicians are fictional) ---------- */
const sample = (id, name, area, years, devices, prices, about, reviews) =>
  ({id, name, area, years, devices, about, reviews, phone: '25000000000' + id, verified: true,
    prices: Object.fromEntries(prices.map((p, i) => [SERVICES[i], p]).filter(x => x[1]))});
const seed = {
  techs: [
    sample(1,'Eric Phone Clinic','Nyabugogo',6,['Phone'],[25000,15000,8000,20000,10000],'Android and iPhone repairs, most done the same day.',[{name:'Aline',stars:5,text:'Screen fixed in one hour.'},{name:'Patrick',stars:4,text:'Good work, short wait.'}]),
    sample(2,'Diane Tech Hub','Remera',8,['Phone','Computer'],[35000,20000,12000,30000,15000,25000,40000],'Laptops, phones and data recovery.',[{name:'Kevin',stars:5,text:'Recovered all my school files.'},{name:'Grace',stars:5,text:'Explained the price before starting.'}]),
    sample(3,'Kigali Laptop Care','Kimironko',4,['Computer'],[55000,30000,15000,35000,10000,18000,45000],'Laptop and desktop specialist.',[{name:'Jean',stars:4,text:'My laptop is fast again.'},{name:'Sandrine',stars:3,text:'Good repair but a day late.'}])
  ],
  bookings: [], messages: [], me: null
};
let db = seed;
try { db = JSON.parse(localStorage.getItem('fixpoint')) || seed; } catch {}
function save() {
  try { localStorage.setItem('fixpoint', JSON.stringify(db)); }
  catch { toast('This browser cannot save data. Changes last until you close the page.'); }
}

const picked = new Set();
const tech = id => db.techs.find(t => t.id === +id);
const rating = t => t.reviews.length ? t.reviews.reduce((a, r) => a + r.stars, 0) / t.reviews.length : 0;
const stars = t => t.reviews.length ? `<span class="stars">★ ${rating(t).toFixed(1)} (${t.reviews.length})</span>` : '<span class="muted">No reviews yet</span>';
const badge = t => t.verified ? '<span class="badge ok">Verified</span>' : '<span class="badge">Not yet verified</span>';
const price = t => { const s = $('#service').value; return s ? t.prices[s] : Math.min(...Object.values(t.prices)); };
const head = t => `<div class="who">${t.photo ? `<img class="avatar" src="${esc(t.photo)}" alt="Photo of ${esc(t.name)}">` : `<div class="avatar">${esc(t.name.slice(0, 2).toUpperCase())}</div>`}<div><h3>${esc(t.name)}</h3>${stars(t)} ${badge(t)}</div></div>`;

function toast(msg) {
  const el = $('#toast'); el.textContent = msg; el.className = 'on';
  clearTimeout(el.timer); el.timer = setTimeout(() => el.className = '', 3000);
}
function open(html) { $('#dlgBody').innerHTML = html; if (!$('#dlg').open) $('#dlg').showModal(); }

/* ---------- Search and compare ---------- */
function renderList() {
  const q = $('#q').value.toLowerCase().trim(), d = $('#device').value, s = $('#service').value, sort = $('#sort').value;
  const list = db.techs.filter(t =>
    (!d || t.devices.includes(d)) && (!s || t.prices[s]) &&
    [t.name, t.area, t.about, ...Object.keys(t.prices)].join(' ').toLowerCase().includes(q))
    .sort((a, b) => sort === 'price' ? price(a) - price(b) : sort === 'exp' ? b.years - a.years : rating(b) - rating(a));
  $('#count').textContent = `${list.length} technician${list.length === 1 ? '' : 's'} found`;
  $('#list').innerHTML = list.map(t => `<article class="card">${head(t)}
    <div class="muted">${esc(t.area)}, ${t.years} years, ${t.devices.join(' and ')}</div>
    <div>${esc(t.about)}</div>
    <div><span class="muted">${s ? esc(s) : 'From'}</span> <span class="price">${money(price(t))}</span></div>
    <div class="row"><button data-a="book" data-id="${t.id}">Book repair</button>
    <button class="alt" data-a="view" data-id="${t.id}">Profile and reviews</button>
    <label class="row"><input type="checkbox" style="width:auto" data-compare="${t.id}" ${picked.has(t.id) ? 'checked' : ''}> Compare</label></div></article>`).join('')
    || '<p>No technician matches. Try another word or choose “All devices”.</p>';
  $('#compareBar').hidden = !picked.size;
  $('#compareBar').innerHTML = `${picked.size} selected <button data-a="compare">Compare prices</button><button class="alt" data-a="clear">Clear</button>`;
}

function compare() {
  const ts = [...picked].map(tech);
  if (ts.length < 2) return toast('Choose at least 2 technicians to compare.');
  const row = (label, fn) => `<tr><th>${label}</th>${ts.map(t => `<td>${fn(t)}</td>`).join('')}</tr>`;
  const prices = SERVICES.map(s => {
    const low = Math.min(...ts.map(t => t.prices[s] || Infinity));
    return `<tr><th>${s}</th>${ts.map(t => `<td class="${t.prices[s] === low ? 'best' : ''}">${t.prices[s] ? money(t.prices[s]) : 'Not offered'}</td>`).join('')}</tr>`;
  }).join('');
  open(`<h2>Compare technicians</h2><div class="scroll"><table>${row('', t => `<b>${esc(t.name)}</b>`)}${row('Rating', stars)}${row('Area', t => esc(t.area))}${row('Years', t => t.years)}${prices}${row('', t => `<button data-a="book" data-id="${t.id}">Book</button>`)}</table></div>`);
}

/* ---------- Profile, contact, booking ---------- */
function view(id) {
  const t = tech(id);
  open(`${head(t)}<p>${esc(t.about)}</p>
  <div class="row"><a class="btn" href="tel:+${t.phone}">Call</a><a class="btn alt" target="_blank" rel="noopener" href="https://wa.me/${t.phone}">WhatsApp</a><button data-a="book" data-id="${t.id}">Book repair</button></div>
  <h3>Prices</h3><table>${Object.entries(t.prices).map(([s, p]) => `<tr><td>${s}</td><td>${money(p)}</td></tr>`).join('')}</table>
  <h3>Send a message</h3><form id="msgForm" data-id="${t.id}">
    <div class="two"><input name="name" placeholder="Your name" required><input name="phone" type="tel" placeholder="Your phone" required></div>
    <textarea name="text" placeholder="What is wrong with your device?" required></textarea><button>Send message</button></form>
  <h3>Customer reviews</h3>${t.reviews.map(r => `<div class="item"><b>${esc(r.name)}</b> <span class="stars">${'★'.repeat(r.stars)}</span><p>${esc(r.text)}</p></div>`).join('') || '<p>No reviews yet.</p>'}`);
}

function book(id) {
  const t = tech(id), s = $('#service').value;
  open(`<h2>Book ${esc(t.name)}</h2><form id="bookForm" data-id="${t.id}">
    <div class="two"><label>Your name<input name="name" required></label><label>Phone<input name="phone" type="tel" required></label></div>
    <div class="two"><label>Device<select name="device">${t.devices.map(d => `<option>${d}</option>`).join('')}</select></label>
    <label>Brand and model<input name="model" placeholder="e.g. Samsung A14" required></label></div>
    <label>Repair<select name="service">${Object.entries(t.prices).map(([k, p]) => `<option value="${k}" ${k === s ? 'selected' : ''}>${k}, ${money(p)}</option>`).join('')}</select></label>
    <div class="two"><label>Date<input name="date" type="date" min="${today()}" required></label><label>Time<input name="time" type="time" min="08:00" max="18:00" required></label></div>
    <label>Describe the problem<textarea name="problem"></textarea></label>
    <button>Request booking</button></form>`);
}

/* ---------- Customer bookings and ratings ---------- */
function renderBookings() {
  $('#bookings').innerHTML = '<h2>My bookings</h2>' + (db.bookings.slice().reverse().map(b => `<div class="item">
    <div class="row"><b>${esc(tech(b.tech).name)}</b><span class="badge ${b.status}">${b.status}</span></div>
    <p>${esc(b.service)} for ${esc(b.model)}, ${esc(b.date)} at ${esc(b.time)}. ${money(b.price)}</p>
    ${b.status === 'Pending' ? `<button class="alt" data-a="status" data-s="Cancelled" data-id="${b.id}">Cancel booking</button>` : ''}
    ${b.status === 'Completed' && !b.rated ? `<button data-a="rate" data-id="${b.id}">Rate this repair</button>` : ''}
    ${b.rated ? '<span class="muted">You rated this repair.</span>' : ''}</div>`).join('')
    || '<p>No bookings yet. <a href="#find">Find a technician</a> to book your first repair.</p>');
}

/* ---------- Technician sign up, sign in, dashboard ---------- */
function profileForm(t = {}) {
  return `<form id="profileForm">
    <div class="two"><label>Business or full name<input name="name" value="${esc(t.name)}" required></label>
    <label>Phone (WhatsApp)<input name="phone" type="tel" value="${esc(t.phone)}" required></label></div>
    <div class="two"><label>Area<input name="area" value="${esc(t.area)}" required></label>
    <label>Years of experience<input name="years" type="number" min="0" max="60" value="${esc(t.years)}" required></label></div>
    <div class="checks">${['Phone','Computer'].map(d => `<label><input type="checkbox" name="devices" value="${d}" ${t.devices?.includes(d) ? 'checked' : ''}>${d} repair</label>`).join('')}</div>
    <label>Profile picture (optional)<input name="photo" type="file" accept="image/*"></label>
    <label>About your work<textarea name="about" maxlength="200" required>${esc(t.about)}</textarea></label>
    <b>Your prices in RWF (leave empty if you don't offer it)</b>
    <div class="two">${SERVICES.map((s, i) => `<label>${s}<input name="p${i}" type="number" min="500" value="${t.prices?.[s] || ''}"></label>`).join('')}</div>
    <label>${t.id ? 'New PIN (leave empty to keep)' : 'Create a 4-digit PIN'}<input name="pin" type="password" pattern="[0-9]{4}" inputmode="numeric" ${t.id ? '' : 'required'}></label>
    <button>${t.id ? 'Save profile' : 'Create profile'}</button></form>`;
}

function renderTech() {
  const me = db.me && tech(db.me);
  if (!me) {
    $('#tech').innerHTML = `<h2>Technician sign in</h2><form id="loginForm"><div class="two"><input name="phone" type="tel" placeholder="Phone" required><input name="pin" type="password" placeholder="PIN" required></div><button>Sign in</button></form>
      <h2>Join FixPoint</h2><p>Create your profile so customers can find you.</p>${profileForm()}`;
    return;
  }
  const jobs = db.bookings.filter(b => b.tech === me.id).reverse();
  const msgs = db.messages.filter(m => m.tech === me.id).reverse();
  const next = (b, s, label, cls = '') => `<button class="${cls}" data-a="status" data-s="${s}" data-id="${b.id}">${label}</button>`;
  $('#tech').innerHTML = `${head(me)}<button class="alt" data-a="logout">Sign out</button> <button class="alt" data-a="delete">Delete account</button>
    <h2>Booking requests</h2>${jobs.map(b => `<div class="item"><div class="row"><b>${esc(b.name)}</b><span class="badge ${b.status}">${b.status}</span></div>
      <p>${esc(b.service)}, ${esc(b.model)}. ${esc(b.date)} at ${esc(b.time)}. ${money(b.price)}</p><p>${esc(b.problem)}</p>
      <div class="row"><a href="tel:+${phoneNum(b.phone)}">${esc(b.phone)}</a>
      ${b.status === 'Pending' ? next(b, 'Accepted', 'Accept') + next(b, 'Declined', 'Decline', 'alt') : ''}
      ${b.status === 'Accepted' ? next(b, 'Completed', 'Mark completed') : ''}</div></div>`).join('') || '<p>No requests yet.</p>'}
    <h2>Messages</h2>${msgs.map(m => `<div class="item"><b>${esc(m.name)}</b> <a href="https://wa.me/${phoneNum(m.phone)}" target="_blank" rel="noopener">Reply on WhatsApp</a><p>${esc(m.text)}</p></div>`).join('') || '<p>No messages yet.</p>'}
    <h2>Edit profile</h2>${profileForm(me)}`;
}

/* Crop the picture to a small square so it fits in browser storage */
async function shrinkPhoto(file) {
  const img = new Image(), url = URL.createObjectURL(file);
  try {
    img.src = url;
    await img.decode();
    const side = Math.min(img.width, img.height), canvas = document.createElement('canvas');
    canvas.width = canvas.height = 240;
    canvas.getContext('2d').drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 240, 240);
    return canvas.toDataURL('image/jpeg', 0.8);
  } finally { URL.revokeObjectURL(url); }
}

/* ---------- Events ---------- */
function route() {
  const page = ['bookings','tech'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'find';
  document.querySelectorAll('main>section').forEach(s => s.classList.toggle('on', s.id === page));
  document.querySelectorAll('nav a').forEach(a => a.classList.toggle('on', a.hash === '#' + page));
  ({find: renderList, bookings: renderBookings, tech: renderTech})[page]();
}

document.addEventListener('click', e => {
  const el = e.target.closest('[data-a]'); if (!el) return;
  const {a, id, s} = el.dataset;
  if (a === 'close') $('#dlg').close();
  if (a === 'view') view(id);
  if (a === 'book') book(id);
  if (a === 'compare') compare();
  if (a === 'clear') { picked.clear(); renderList(); }
  if (a === 'logout') { db.me = null; save(); renderTech(); }
  if (a === 'delete' && confirm('Delete your profile, its bookings and messages? This cannot be undone.')) {
    db.techs = db.techs.filter(t => t.id !== db.me);
    db.bookings = db.bookings.filter(b => b.tech !== db.me);
    db.messages = db.messages.filter(m => m.tech !== db.me);
    picked.delete(db.me);
    db.me = null; save(); renderTech(); toast('Account deleted');
  }
  if (a === 'status') { db.bookings.find(b => b.id === +id).status = s; save(); route(); }
  if (a === 'rate') open(`<h2>Rate your repair</h2><form id="rateForm" data-id="${id}">
    <label>Stars<select name="stars">${[5,4,3,2,1].map(n => `<option value="${n}">${'★'.repeat(n)} (${n})</option>`).join('')}</select></label>
    <label>Your review<textarea name="text" required></textarea></label><button>Post review</button></form>`);
});

document.addEventListener('change', e => {
  const id = +e.target.dataset.compare; if (!id) return;
  if (!e.target.checked) picked.delete(id);
  else if (picked.size < 3) picked.add(id);
  else toast('You can compare up to 3 technicians.');
  renderList();
});

document.addEventListener('submit', async e => {
  e.preventDefault();
  const form = e.target, fd = new FormData(form), f = Object.fromEntries(fd), id = +form.dataset.id;

  if (form.id === 'msgForm') {
    db.messages.push({tech: id, ...f}); save(); form.reset(); toast('Message sent');
  }
  if (form.id === 'bookForm') {
    db.bookings.push({...f, id: Date.now(), tech: id, price: tech(id).prices[f.service], status: 'Pending'});
    save(); $('#dlg').close(); location.hash = 'bookings'; route(); toast('Booking requested');
  }
  if (form.id === 'rateForm') {
    const b = db.bookings.find(x => x.id === id);
    tech(b.tech).reviews.unshift({name: b.name, stars: +f.stars, text: f.text});
    b.rated = true; save(); $('#dlg').close(); renderBookings(); toast('Review posted');
  }
  if (form.id === 'loginForm') {
    const t = db.techs.find(x => x.pin && x.phone === phoneNum(f.phone) && x.pin === f.pin);
    if (!t) return toast('Wrong phone or PIN. Check both and try again.');
    db.me = t.id; save(); renderTech();
  }
  if (form.id === 'profileForm') {
    const me = db.me && tech(db.me), devices = fd.getAll('devices'), phone = phoneNum(f.phone);
    const prices = Object.fromEntries(SERVICES.map((s, i) => [s, +f['p' + i]]).filter(x => x[1]));
    if (!devices.length || !Object.keys(prices).length) return toast('Choose a device type and add at least one price.');
    if (db.techs.some(t => t.phone === phone && t !== me)) return toast('That phone already has a profile. Sign in instead.');
    const data = {name: f.name, area: f.area, about: f.about, years: +f.years, phone, devices, prices, pin: f.pin || me?.pin};
    data.photo = me?.photo;
    const file = fd.get('photo');
    if (file.size) {
      try { data.photo = await shrinkPhoto(file); }
      catch { return toast('That picture could not be opened. Try a JPG or PNG.'); }
    }
    if (me) Object.assign(me, data);
    else { db.me = Date.now(); db.techs.push({...data, id: db.me, reviews: [], verified: false}); }
    save(); renderTech(); scrollTo(0, 0); toast(me ? 'Profile saved' : 'Profile created');
  }
});

$('#service').innerHTML = '<option value="">Any repair</option>' + SERVICES.map(s => `<option>${s}</option>`).join('');
['#q','#device','#service','#sort'].forEach(s => $(s).addEventListener('input', renderList));
addEventListener('hashchange', route);
route();
