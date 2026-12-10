/* JobTrack: estimates -> jobs -> invoices for trades and contractors, with a client view. Demo app by Summit IT Services. */
(function () {
  const C = () => window.Core;
  const uid = () => C().rid(8);
  const STAGES = [['lead', 'Lead', 'gray'], ['sent', 'Estimate sent', 'blue'], ['approved', 'Approved', 'amber'], ['progress', 'In progress', 'amber'], ['done', 'Done · invoiced', 'blue'], ['paid', 'Paid', 'green']];
  const stage = k => STAGES.find(s => s[0] === k) || STAGES[0];
  const sub = j => j.items.reduce((s, i) => s + i.qty * i.price, 0);
  const tot = j => sub(j) * (1 + (j.tax || 0) / 100);

  function blank() { return { jobs: [], next: 1001, tax: 0 }; }
  function seed() {
    const t = Date.now(), D = n => t - n * 864e5;
    const J = (num, client, email, address, title, st, items, notes, extra) => Object.assign({ id: uid(), num: 'Q-' + num, client, email, address, title, stage: st, items, tax: 0, created: D(20),
      notes: notes.map(n => ({ t: n[0], ts: D(n[1]), by: n[2] || 'Alpine Renovation' })), photos: [] }, extra || {});
    return { next: 1048, tax: 0, jobs: [
      J(1041, 'Jordan Lee', 'jordan@demo', 'Frisco, CO', 'Bathroom remodel: walk-in shower', 'progress',
        [{ d: 'Demo existing tub & tile', qty: 1, price: 1200 }, { d: 'Tile walk-in shower (materials + labour)', qty: 1, price: 6800 }, { d: 'New vanity & fixtures', qty: 1, price: 2150 }, { d: 'Paint & trim', qty: 1, price: 650 }],
        [['Estimate sent', 18], ['Approved by Jordan Lee (signed)', 16, 'Jordan Lee'], ['Demo complete, subfloor in good shape', 9], ['Shower pan installed, tile starts Monday', 2]],
        { approvedAt: D(16), approvedBy: 'Jordan Lee', photos: ['img/remodel1.jpg', 'img/remodel2.jpg'] }),
      J(1044, 'Pat Morgan', 'pat@demo', 'Breckenridge, CO', 'Kitchen backsplash + under-cabinet lights', 'sent',
        [{ d: 'Subway tile backsplash, 32 sq ft', qty: 32, price: 38 }, { d: 'LED under-cabinet lighting', qty: 1, price: 540 }], [['Estimate sent', 3]]),
      J(1045, 'Riverside HOA', 'hoa@demo', 'Dillon, CO', 'Deck repair, 4 units', 'approved',
        [{ d: 'Replace rotted joists', qty: 4, price: 850 }, { d: 'Composite decking', qty: 4, price: 1900 }], [['Estimate sent', 10], ['Approved by board vote', 4]], { approvedAt: D(4), approvedBy: 'HOA board' }),
      J(1046, 'Sam Ortiz', 'sam@demo', 'Silverthorne, CO', 'Basement egress window', 'lead', [{ d: 'Site visit & measure', qty: 1, price: 0 }], [['New lead from website form', 1]]),
      J(1039, 'Chris & Dana Park', 'park@demo', 'Keystone, CO', 'Interior paint, whole condo', 'done',
        [{ d: 'Walls & ceilings, 1,400 sq ft', qty: 1, price: 4900 }, { d: 'Trim & doors', qty: 1, price: 1100 }], [['Job complete, invoice sent', 5]], { approvedAt: D(30), approvedBy: 'Dana Park' }),
      J(1036, 'Mountain Air Rentals', 'mar@demo', 'Frisco, CO', 'Hot tub deck stairs', 'paid',
        [{ d: 'New stair stringers & treads', qty: 1, price: 2300 }], [['Paid in full, thank you!', 12]], { approvedAt: D(40), approvedBy: 'Mountain Air Rentals' })
    ] };
  }
  const E = s => C().esc(s);
  const isOwner = u => u.role === 'owner';
  const myJobs = u => C().data().jobs.filter(j => isOwner(u) || j.email === u.email);

  // ---------------------------------------------------------------- owner: pipeline
  function pipeline(main, arg, u) {
    const js = myJobs(u);
    const val = ks => js.filter(j => ks.includes(j.stage)).reduce((s, j) => s + tot(j), 0);
    main.innerHTML = '<div class="row-between" style="border:0;padding:0 0 10px"><h1 style="margin:0">Pipeline</h1><button class="btn" id="nj">' + C().icon('plus', 18) + ' New estimate</button></div>' +
      '<div class="stats4">' + [[C().money(val(['sent'])), 'waiting on approval'], [C().money(val(['approved', 'progress'])), 'approved work'], [C().money(val(['done'])), 'invoiced, unpaid'], [C().money(val(['paid'])), 'paid']].map(s => '<div class="stat"><b>' + s[0] + '</b><span>' + s[1] + '</span></div>').join('') + '</div>' +
      '<div class="kan">' + STAGES.map(s => { const c = js.filter(j => j.stage === s[0]);
        return '<div class="lane"><div class="lh"><b>' + s[1] + '</b><span class="muted small">' + c.length + '</span></div>' + c.map(j => '<a class="kc" href="#/job/' + j.id + '"><span class="muted small">' + j.num + '</span><b>' + E(j.title) + '</b><span class="small">' + E(j.client) + '</span><span class="amt">' + C().money(tot(j)) + '</span></a>').join('') + '</div>'; }).join('') + '</div>';
    main.querySelector('#nj').onclick = newJob;
  }
  function newJob() {
    C().modal('<h2>New estimate</h2><form class="form" id="nf"><label>Job title<input name="title" required placeholder="e.g. Bathroom remodel"></label><div class="two"><label>Client name<input name="client" required></label><label>Client email<input name="email" type="email" required></label></div>' +
      '<label>Address / town<input name="address" placeholder="Frisco, CO"></label><b class="small">Line items</b><div id="li"></div><button type="button" class="btn ghost sm" id="al">+ Add line</button>' +
      '<div class="row-between"><span class="muted">Total</span><b id="nt">$0</b></div><button class="btn block">Create estimate</button></form>', (s, close) => {
      const li = s.querySelector('#li'), add = () => { const r = document.createElement('div'); r.className = 'lirow'; r.innerHTML = '<input placeholder="Description" class="d"><input type="number" class="q" value="1" min="0" step="any" aria-label="Quantity"><input type="number" class="p" placeholder="Price" min="0" step="any" aria-label="Unit price">'; li.appendChild(r); };
      const sum = () => { let t = 0; li.querySelectorAll('.lirow').forEach(r => t += (+r.querySelector('.q').value || 0) * (+r.querySelector('.p').value || 0)); s.querySelector('#nt').textContent = C().money(t); };
      add(); add(); s.querySelector('#al').onclick = add; li.addEventListener('input', sum);
      s.querySelector('#nf').onsubmit = e => { e.preventDefault(); const f = e.target;
        const items = [...li.querySelectorAll('.lirow')].map(r => ({ d: r.querySelector('.d').value.trim(), qty: +r.querySelector('.q').value || 0, price: +r.querySelector('.p').value || 0 })).filter(i => i.d);
        let id; C().save(d => { id = uid(); d.jobs.push({ id, num: 'Q-' + d.next++, title: f.title.value.trim(), client: f.client.value.trim(), email: f.email.value.trim().toLowerCase(), address: f.address.value.trim(),
          stage: 'lead', items, tax: d.tax, created: Date.now(), notes: [{ t: 'Estimate drafted', ts: Date.now(), by: C().org().name }], photos: [] }); });
        close(); C().go('job/' + id); };
    });
  }

  // ---------------------------------------------------------------- job detail (owner + client)
  function job(main, id, u) {
    const j = C().data().jobs.find(x => x.id === id && (isOwner(u) || x.email === u.email));
    if (!j) { main.innerHTML = '<div class="empty">Project not found. <a href="#/">Back</a></div>'; return; }
    const st = stage(j.stage), own = isOwner(u), idx = STAGES.findIndex(s => s[0] === j.stage);
    const items = '<table class="tbl"><tr><th>Item</th><th>Qty</th><th>Price</th><th>Amount</th></tr>' + j.items.map(i => '<tr><td>' + E(i.d) + '</td><td>' + i.qty + '</td><td>' + C().money(i.price) + '</td><td>' + C().money(i.qty * i.price) + '</td></tr>').join('') +
      '<tr class="t"><td colspan="3">Total</td><td>' + C().money(tot(j)) + '</td></tr></table>';
    let act = '';
    if (own) act = { lead: '<button class="btn" data-st="sent">Send estimate to client</button>', sent: '<span class="muted small">Waiting for ' + E(j.client) + ' to approve. </span><button class="btn ghost sm" data-st="approved">Mark approved (by phone)</button>',
      approved: '<button class="btn" data-st="progress">Start the job</button>', progress: '<button class="btn" data-st="done">Finish &amp; send invoice</button>', done: '<button class="btn ok" data-st="paid">Record payment</button>', paid: '<span class="chip green">Paid in full</span>' }[j.stage];
    else act = { sent: '<button class="btn" id="apv">Review &amp; approve estimate</button> <button class="btn ghost" id="q">Ask a question</button>', done: '<button class="btn ok" id="pay">Pay invoice ' + C().money(tot(j)) + '</button>',
      paid: '<span class="chip green">Paid, thank you!</span>' }[j.stage] || '';
    main.innerHTML = '<a href="#/" class="muted small noprint">&larr; ' + (own ? 'Pipeline' : 'My projects') + '</a><div class="row-between" style="border:0"><div><span class="muted small">' + j.num + ' · ' + E(j.address) + '</span><h1 style="margin:4px 0">' + E(j.title) + '</h1><span class="muted">' + E(j.client) + '</span></div><span class="chip ' + st[2] + '">' + st[1] + '</span></div>' +
      '<div class="steps">' + STAGES.map((s, k) => '<span class="' + (k <= idx ? 'on' : '') + '">' + s[1] + '</span>').join('') + '</div>' +
      '<div class="card noprint">' + act + '</div><div class="card"><h3>' + C().icon('file', 18) + ' ' + (idx >= 4 ? 'Invoice' : 'Estimate') + '</h3>' + items +
      (j.approvedBy ? '<p class="muted small">Approved by <b>' + E(j.approvedBy) + '</b> on ' + C().day(j.approvedAt) + '</p>' : '') + '<button class="btn ghost sm noprint" onclick="print()">' + C().icon('download', 16) + ' Print / save PDF</button></div>' +
      '<div class="card"><h3>' + C().icon('camera', 18) + ' Progress photos</h3><div class="thumbs">' + (j.photos.map(p => '<img src="' + E(p) + '" alt="Progress photo">').join('') || '<p class="muted small">No photos yet.</p>') + '</div>' +
      (own ? '<label class="btn ghost sm noprint" style="margin-top:10px">' + C().icon('camera', 16) + ' Add photo<input type="file" accept="image/*" capture="environment" id="ph" hidden></label>' : '') + '</div>' +
      '<div class="card"><h3>' + C().icon('clock', 18) + ' Updates</h3>' + j.notes.slice().reverse().map(n => '<div class="row-between"><span>' + E(n.t) + '<br><span class="muted small">' + E(n.by) + '</span></span><span class="muted small">' + C().day(n.ts) + '</span></div>').join('') +
      '<form id="nf" class="form noprint" style="grid-template-columns:1fr auto;margin-top:8px"><input name="t" placeholder="' + (own ? 'Post an update for the client' : 'Message the contractor') + '"><button class="btn ghost">Post</button></form></div>';
    const note = (t, by) => C().save(d => d.jobs.find(x => x.id === id).notes.push({ t, ts: Date.now(), by: by || u.name }));
    main.querySelectorAll('[data-st]').forEach(b => b.onclick = () => { const to = b.dataset.st;
      C().save(d => { const x = d.jobs.find(q => q.id === id); x.stage = to; if (to === 'approved' && !x.approvedBy) { x.approvedBy = x.client + ' (by phone)'; x.approvedAt = Date.now(); } });
      note({ sent: 'Estimate sent to ' + j.email, approved: 'Marked approved', progress: 'Work started', done: 'Job complete, invoice sent', paid: 'Payment recorded' }[to], C().org().name);
      C().toast({ sent: 'Estimate emailed to ' + j.client + ' with a link to approve.', progress: 'Started. The client sees updates in their app.', done: 'Invoice sent. Reminders go out automatically after 7 days.', paid: 'Payment recorded.' }[to] || 'Updated', 4200); C().render(); });
    const ap = main.querySelector('#apv');
    if (ap) ap.onclick = () => C().modal('<h2>Approve estimate</h2><p class="muted">' + E(j.title) + ' · <b>' + C().money(tot(j)) + '</b></p><form class="form" id="sg"><label>Type your full name to sign<input name="n" required value=""></label><label class="check" style="border:0"><input type="checkbox" required> <span>I approve this estimate and its terms.</span></label><button class="btn block ok">Approve &amp; sign</button></form>', (s, close) => {
      s.querySelector('#sg').onsubmit = e => { e.preventDefault(); const n = e.target.n.value.trim(); C().save(d => { const x = d.jobs.find(q => q.id === id); x.stage = 'approved'; x.approvedBy = n; x.approvedAt = Date.now(); }); note('Approved by ' + n + ' (signed in app)', n); close(); C().toast('Approved. The contractor has been notified.'); C().render(); };
    });
    const q = main.querySelector('#q'); if (q) q.onclick = () => main.querySelector('#nf input').focus();
    const pay = main.querySelector('#pay'); if (pay) pay.onclick = () => { if (!confirm('Demo payment: in a live build this opens a secure card / bank payment (e.g. Stripe). Mark as paid?')) return;
      C().save(d => { d.jobs.find(x => x.id === id).stage = 'paid'; }); note('Paid online by ' + u.name, u.name); C().toast('Payment received, thank you!'); C().render(); };
    const ph = main.querySelector('#ph'); if (ph) ph.onchange = async () => { if (!ph.files[0]) return; const src = await C().photo(ph.files[0], 800); C().save(d => d.jobs.find(x => x.id === id).photos.push(src)); note('New progress photo'); C().render(); };
    main.querySelector('#nf').onsubmit = e => { e.preventDefault(); const t = e.target.t.value.trim(); if (!t) return; note(t); C().toast(own ? 'Update posted. The client gets a text.' : 'Message sent.'); C().render(); };
  }

  // ---------------------------------------------------------------- client: my projects
  function projects(main, arg, u) {
    const js = myJobs(u);
    main.innerHTML = '<h1>My projects</h1><p class="muted">With ' + E(C().org().name) + '</p><div class="list">' + (js.map(j => { const s = stage(j.stage);
      return '<a class="item" href="#/job/' + j.id + '"><div class="grow"><b>' + E(j.title) + '</b><span class="muted small">' + j.num + ' · ' + C().money(tot(j)) + '</span></div><span class="chip ' + s[2] + '">' + s[1] + '</span></a>'; }).join('') ||
      '<div class="empty">No projects under ' + E(u.email) + ' yet. When your contractor sends an estimate to this email, it appears here.</div>') + '</div>';
  }

  // ---------------------------------------------------------------- owner: reports
  function reports(main, arg, u) {
    const js = myJobs(u), won = js.filter(j => ['approved', 'progress', 'done', 'paid'].includes(j.stage)), sent = js.filter(j => j.stage !== 'lead');
    const avg = won.length ? won.reduce((s, j) => s + tot(j), 0) / won.length : 0;
    const maxv = Math.max.apply(null, STAGES.map(s => js.filter(j => j.stage === s[0]).reduce((a, j) => a + tot(j), 0)).concat([1]));
    main.innerHTML = '<h1>Reports</h1><div class="stats4">' + [[sent.length ? Math.round(100 * won.length / sent.length) + '%' : '–', 'estimates won'], [C().money(avg), 'average job'], [js.length, 'jobs tracked'],
      [C().money(js.filter(j => j.stage === 'done').reduce((s, j) => s + tot(j), 0)), 'to collect']].map(s => '<div class="stat"><b>' + s[0] + '</b><span>' + s[1] + '</span></div>').join('') + '</div>' +
      '<div class="card"><h3>Value by stage</h3>' + STAGES.map(s => { const v = js.filter(j => j.stage === s[0]).reduce((a, j) => a + tot(j), 0);
        return '<div style="margin:10px 0"><div class="row-between" style="border:0;padding:0 0 4px"><span>' + s[1] + '</span><b>' + C().money(v) + '</b></div><div class="bar"><i style="width:' + (100 * v / maxv) + '%"></i></div></div>'; }).join('') + '</div>' +
      '<div class="card"><h3>' + C().icon('users', 18) + ' Client logins</h3><p class="muted small">Send clients your business code <code>' + C().org().code + '</code>. When they sign up with the email on their estimate, they see only their own projects.</p></div>';
  }

  window.APP = {
    id: 'jobtrack', name: 'JobTrack', logo: 'tool', idPrefix: 'JT', orgPrefix: 'JB', demoName: 'Alpine Renovation Co. (demo)',
    tagline: 'Estimates, jobs, photos and invoices for contractors, with a login for every client.',
    roles: [{ key: 'owner', label: 'Contractor / owner', short: 'the contractor' }, { key: 'client', label: 'Client', short: 'a client', joins: true }],
    demoUsers: [{ id: 'JT-DEMOO', name: 'Ben Alvarez', email: 'owner@demo', role: 'owner' }, { id: 'JT-DEMOC', name: 'Jordan Lee', email: 'jordan@demo', role: 'client' }],
    blank, seed,
    tabs(role) {
      const jt = { key: 'job', label: 'Job', hidden: true, parent: '', render: job };
      return role === 'owner'
        ? [{ key: '', label: 'Pipeline', icon: 'board', render: pipeline }, { key: 'reports', label: 'Reports', icon: 'chart', render: reports }, jt]
        : [{ key: '', label: 'Projects', icon: 'home', render: projects }, jt];
    }
  };
})();
