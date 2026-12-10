(() => {
  const initialEvents = [
    { title: 'Easy morning miles', category: 'Running', when: 'Tomorrow, 7:00 AM', venue: 'Lalbagh West Gate', host: 'Aditi', status: 'joined' },
    { title: 'Sunday by the lake', category: 'Cycling', when: 'Sun, 6:30 AM', venue: 'Ulsoor Lake promenade', host: 'Rohan', status: '' },
    { title: 'Rally & refreshments', category: 'Badminton', when: 'Sat, 4:00 PM', venue: 'Indiranagar community courts', host: 'Maya', status: '' }
  ];
  const storeKey = 'fitmate.activities.v1';
  let events;
  try { events = JSON.parse(localStorage.getItem(storeKey)) || initialEvents; } catch { events = initialEvents; }
  const grid = document.querySelector('#activityGrid');
  const dialog = document.querySelector('#eventDialog');
  const toast = document.querySelector('#toast');
  let toastTimer;
  function save() { try { localStorage.setItem(storeKey, JSON.stringify(events)); } catch { /* UI still works for this visit */ } }
  function notify(message) {
    toast.innerHTML = message;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2700);
  }
  function render() {
    grid.querySelectorAll('[data-generated="true"]').forEach(card => card.remove());
    events.forEach((event, index) => {
      const original = [...grid.querySelectorAll('.activity-card')].find(card => card.querySelector('h3')?.textContent === event.title);
      if (original) {
        const button = original.querySelector('.join-button');
        if (event.status === 'joined') { button.classList.add('joined'); button.innerHTML = 'You’re on the list <span>✓</span>'; }
        else if (event.status === 'requested') { button.classList.add('joined'); button.innerHTML = 'Request sent <span>✓</span>'; }
        return;
      }
      const card = document.createElement('article');
      card.className = 'activity-card'; card.dataset.category = event.category; card.dataset.generated = 'true';
      const colors = ['#d1dfd2,#a8c6ae,#728e70', '#e1d7c2,#d4c39d,#8b9870', '#d8e5d6,#b8d1bf,#7b9780'];
      const color = colors[index % colors.length];
      card.innerHTML = `<div class="activity-photo" style="background:linear-gradient(150deg,${color})"><span class="photo-label">YOUR COMMUNITY</span><span class="photo-weather">☀ Public meetup</span></div><div class="activity-info"><div class="activity-title-row"><span class="activity-emoji cycle-emoji">✳</span><span class="activity-category">${escapeHtml(event.category.toUpperCase())}</span><span class="activity-distance">◉ Nearby</span></div><h3>${escapeHtml(event.title)}</h3><p class="host-line"><span class="avatar avatar-small host-b">S</span> You are hosting <span class="host-separator">·</span> <span>All levels</span></p><div class="activity-meta"><span>◷ <b>${escapeHtml(event.when)}</b></span><span>♧ <b>0 joining</b></span></div><button class="join-button joined" disabled>You're hosting <span>✓</span></button></div>`;
      grid.prepend(card);
    });
  }
  function escapeHtml(value) { const div = document.createElement('div'); div.textContent = String(value); return div.innerHTML; }
  render();
  document.querySelector('#createButton').addEventListener('click', () => dialog.showModal());
  document.querySelector('#discoverButton').addEventListener('click', () => { document.querySelector('.section-heading').scrollIntoView({ behavior: 'smooth' }); });
  document.querySelector('#eventForm').addEventListener('submit', event => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const date = data.get('date');
    const time = data.get('time');
    const parsed = new Date(`${date}T${time}`);
    if (Number.isNaN(parsed.valueOf()) || parsed <= new Date()) { notify('Pick a date and time in the future to create your activity.'); return; }
    const title = String(data.get('title')).trim();
    if (events.some(item => item.title.toLowerCase() === title.toLowerCase())) { notify('You already have an activity with that title.'); return; }
    events.push({ title, category: data.get('category'), when: parsed.toLocaleString(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }), venue: data.get('venue'), host: 'Samira', joinMode: data.get('joinMode'), status: 'host' });
    save(); render(); dialog.close(); event.currentTarget.reset(); notify('Your activity is on the board. <b>Invite your people!</b>');
  });
  grid.addEventListener('click', event => {
    const button = event.target.closest('.join-button');
    if (!button || button.disabled) return;
    const card = button.closest('.activity-card');
    const item = events.find(entry => entry.title === card.querySelector('h3').textContent);
    if (!item) return;
    if (item.status === 'joined' || item.status === 'requested') {
      item.status = ''; save(); render();
      button.classList.remove('joined'); button.innerHTML = 'Join this activity <span>→</span>';
      notify('You left this activity. You can join again anytime.');
    } else {
      item.status = item.joinMode === 'Ask me first' ? 'requested' : 'joined'; save(); render();
      notify(item.status === 'requested' ? 'Request sent to the organizer. <b>We’ll let you know!</b>' : 'You’re in! <b>See you there, Samira.</b>');
    }
  });
  document.querySelectorAll('[data-page]').forEach(link => link.addEventListener('click', event => {
    const page = link.dataset.page;
    if (page === 'explore') {
      event.preventDefault();
      document.querySelectorAll('.nav-item').forEach(item => item.classList.toggle('active', item.dataset.page === 'explore'));
      document.querySelector('#breadcrumbPage').textContent = 'Explore';
      document.querySelector('.section-heading h2').textContent = 'Explore activities';
      document.querySelector('#activityGrid').scrollIntoView({ behavior: 'smooth', block: 'start' });
      notify('Showing nearby activities. Create one to bring your community together.');
    } else if (page === 'my-activities') {
      event.preventDefault();
      document.querySelectorAll('.nav-item').forEach(item => item.classList.toggle('active', item.dataset.page === 'my-activities'));
      document.querySelector('#breadcrumbPage').textContent = 'My activities';
      document.querySelector('.section-heading h2').textContent = 'Your activities';
      grid.querySelectorAll('.activity-card').forEach(card => { const item = events.find(entry => entry.title === card.querySelector('h3')?.textContent); card.hidden = !item || !['joined', 'requested', 'host'].includes(item.status); });
      if (![...grid.querySelectorAll('.activity-card')].some(card => !card.hidden)) notify('No activities yet. Find a plan that sounds good.');
      document.querySelector('.section-heading').scrollIntoView({ behavior: 'smooth' });
    } else if (page === 'home') {
      event.preventDefault(); location.hash = 'home';
      document.querySelectorAll('.nav-item').forEach(item => item.classList.toggle('active', item.dataset.page === 'home'));
      document.querySelector('#breadcrumbPage').textContent = 'Home';
      document.querySelector('.section-heading h2').textContent = 'Find your kind of fun';
      grid.querySelectorAll('.activity-card').forEach(card => card.hidden = false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }));
  document.querySelector('#notificationsButton').addEventListener('click', () => notify('You’re all caught up. <b>See you out there!</b>'));
  document.querySelector('#profileButton').addEventListener('click', () => notify('Profile settings are coming soon.'));
  document.querySelector('[data-page="achievements"]').addEventListener('click', event => { event.preventDefault(); notify('Your next achievement starts with showing up.'); });
})();
