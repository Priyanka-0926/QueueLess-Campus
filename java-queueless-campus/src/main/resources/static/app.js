(function () {
  const PAUSE_REASONS = ['Restocking', 'Break', 'Shift Change', 'Maintenance'];
  const state = {
    data: null,
    role: localStorage.getItem('ql_role') === 'admin' ? 'admin' : 'student',
    tab: localStorage.getItem('ql_role') === 'admin' ? 'overview' : 'services',
    deskFilter: 'all',
    pausingDeskKey: null,
    modalServiceId: null,
    passTicketId: null,
    drawerOpen: false,
    toasts: [],
    seenMilestones: {},
    planResult: null,
    planServiceId: 'admin',
    planCounters: 4,
    planAvgTime: 3.5,
    planDemand: 35,
  };

  function esc(val) {
    return String(val == null ? '' : val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function statusClass(status) {
    if (status === 'Low') return 'status-low';
    if (status === 'Moderate') return 'status-moderate';
    if (status === 'Busy') return 'status-busy';
    return 'status-very';
  }

  function playChime(urgent) {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      const notes = urgent ? [587.33, 880, 1174.66] : [523.25, 659.25];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.12);
        gain.gain.setValueAtTime(0.001, ctx.currentTime + i * 0.12);
        gain.gain.exponentialRampToValueAtTime(0.08, ctx.currentTime + i * 0.12 + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.12 + 0.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + i * 0.12);
        osc.stop(ctx.currentTime + i * 0.12 + 0.38);
      });
      setTimeout(() => ctx.close().catch(() => {}), 900);
    } catch (_) {}
  }

  function pushToast(title, message, type) {
    const id = 't-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6);
    state.toasts.push({ id, title, message, type: type || 'info' });
    if (state.toasts.length > 3) state.toasts.shift();
    renderToasts();
    setTimeout(() => {
      state.toasts = state.toasts.filter((t) => t.id !== id);
      renderToasts();
    }, type === 'turn_now' ? 8000 : 5000);
  }

  function checkTicketMilestones(nextData) {
    const prefs = nextData.notificationPrefs || { notifyFiveMinBefore: true, soundEnabled: false };
    (nextData.myTickets || []).forEach((ticket) => {
      if (!state.seenMilestones[ticket.id]) state.seenMilestones[ticket.id] = {};
      const seen = state.seenMilestones[ticket.id];
      const pos = ticket.currentPosition;
      if ((pos === 1 || pos === 0) && !seen['1']) {
        seen['1'] = true;
        pushToast('Ticket ' + ticket.ticketNumber + ' — Your turn now', 'Proceed to Counter ' + (ticket.counterAssigned || 1) + ' (' + ticket.serviceLocation + ').', 'turn_now');
        if (prefs.soundEnabled) playChime(true);
      } else if (pos === 2 && !seen['2']) {
        seen['2'] = true;
        pushToast('Ticket ' + ticket.ticketNumber + ' — #2 in line', 'About ' + ticket.estimatedWait + ' min remaining. Head toward ' + ticket.serviceLocation + '.', 'warning');
        if (prefs.soundEnabled) playChime(false);
      } else if (pos === 5 && prefs.notifyFiveMinBefore && !seen['5']) {
        seen['5'] = true;
        pushToast('Ticket ' + ticket.ticketNumber + ' — 5 ahead', 'Estimated wait ~' + ticket.estimatedWait + ' min. Get ready to head over.', 'info');
        if (prefs.soundEnabled) playChime(false);
      }
    });
  }

  async function api(path, options) {
    const res = await fetch(path, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
    });
    if (!res.ok) throw new Error('Request failed: ' + res.status);
    const ct = res.headers.get('content-type') || '';
    return ct.includes('application/json') ? res.json() : res.text();
  }

  async function refreshState() {
    try {
      const next = await api('/api/state');
      state.data = next;
      checkTicketMilestones(next);
      render();
    } catch (_) {}
  }

  async function joinQueue(serviceId, label, laneType) {
    const ticket = await api('/api/tickets', {
      method: 'POST',
      body: JSON.stringify({ serviceId, label, laneType }),
    });
    pushToast('Joined queue: ' + ticket.ticketNumber, ticket.serviceName + ' · Position #' + ticket.currentPosition, 'info');
    await refreshState();
  }

  async function leaveQueue(ticketId) {
    await api('/api/tickets/' + encodeURIComponent(ticketId), { method: 'DELETE' });
    await refreshState();
  }

  async function updatePrefs(partial) {
    const next = { ...(state.data.notificationPrefs || { notifyFiveMinBefore: true, soundEnabled: false }), ...partial };
    await api('/api/preferences', { method: 'PUT', body: JSON.stringify(next) });
    await refreshState();
  }

  async function selectLane(laneType) {
    await api('/api/canteen/lane', { method: 'PUT', body: JSON.stringify({ laneType }) });
    await refreshState();
  }

  function renderNav() {
    const studentNav = [
      { id: 'services', label: 'Services', icon: '&#9638;' },
      { id: 'canteen', label: 'Canteen', icon: '&#127869;' },
      { id: 'map', label: 'Map', icon: '&#128205;' },
      { id: 'compare', label: 'Compare', icon: '&#128202;' },
      { id: 'tickets', label: state.data && state.data.activeTicket ? 'My Ticket' : 'My Tickets', icon: '&#127915;', dot: Boolean(state.data && state.data.activeTicket) },
    ];
    const adminNav = [
      { id: 'overview', label: 'Overview', icon: '&#9638;' },
      { id: 'analytics', label: 'Analytics', icon: '&#128200;' },
      { id: 'capacity', label: 'Capacity', icon: '&#9881;' },
      { id: 'insights', label: 'Insights', icon: '&#128161;' },
    ];
    const items = state.role === 'student' ? studentNav : adminNav;
    const desktop = document.getElementById('desktop-nav');
    const mobile = document.getElementById('mobile-nav');
    desktop.innerHTML = items.map((i) => `<button type="button" data-tab="${i.id}" class="${state.tab === i.id ? 'active' : ''}">${esc(i.label)}</button>`).join('');
    mobile.className = 'mobile-bottom-nav' + (state.role === 'admin' ? ' admin' : '');
    const activeTicket = state.data && state.data.activeTicket;
    const urgent = activeTicket && (activeTicket.status === 'called' || activeTicket.currentPosition <= 3);
    mobile.innerHTML = items.map((i) => `
      <button type="button" data-tab="${i.id}" class="${state.tab === i.id ? 'active' : ''}">
        <span class="nav-glyph">${i.icon}${i.dot ? `<span class="nav-badge-dot${urgent ? ' urgent' : ''}"></span>` : ''}</span>
        <span>${esc(i.label)}</span>
      </button>`).join('');

    document.getElementById('role-student').className = state.role === 'student' ? 'active' : '';
    document.getElementById('role-admin').className = state.role === 'admin' ? 'active' : '';
    const unread = (state.data && state.data.notifications || []).filter((n) => !n.read).length;
    document.getElementById('notif-dot').classList.toggle('hidden', unread === 0);

    desktop.querySelectorAll('button').forEach((b) => b.onclick = () => { state.tab = b.dataset.tab; render(); });
    mobile.querySelectorAll('button').forEach((b) => b.onclick = () => { state.tab = b.dataset.tab; render(); });
  }

  function renderActiveTicket(ticket) {
    const s = state.data.services[ticket.serviceId];
    const desks = (s && s.desks) || [];
    const openCount = desks.filter((d) => d.status === 'active').length;
    const pausedDesks = desks.filter((d) => d.status === 'paused');
    const isCalled = ticket.status === 'called' || ticket.currentPosition === 0;
    const isNear = !isCalled && ticket.currentPosition <= 3;
    const pct = Math.min(100, Math.round((Math.max(0, ticket.initialPosition - ticket.currentPosition) / Math.max(1, ticket.initialPosition)) * 100));
    const prefs = state.data.notificationPrefs || { notifyFiveMinBefore: true, soundEnabled: false };

    return `
      <section class="card ${isCalled ? 'urgent' : isNear ? 'near' : ''}" style="margin-bottom:24px">
        <div class="ticket-layout">
          <div>
            <div style="font-size:12px;color:var(--muted);display:flex;gap:8px;align-items:center;flex-wrap:wrap">
              <strong style="color:var(--indigo)">Active Ticket</strong>
              <span>Issued ${esc(ticket.joinTime)}</span>
              ${isCalled ? `<strong style="color:var(--emerald);display:inline-flex;align-items:center;gap:6px"><span class="pulse-dot urgent"></span>Your turn now</strong>` : ''}
              ${isNear ? `<strong style="color:var(--amber);display:inline-flex;align-items:center;gap:6px"><span class="pulse-dot"></span>${ticket.currentPosition === 1 ? 'Next in line' : ticket.currentPosition + ' away'}</strong>` : ''}
            </div>
            <div class="ticket-num mono">${esc(ticket.ticketNumber)} <span style="font-size:14px;font-weight:500;font-family:'Plus Jakarta Sans',sans-serif">${esc(ticket.serviceName)}</span></div>
            <div style="font-size:12px;color:var(--muted)">${esc(ticket.serviceLocation)}</div>
            ${pausedDesks.length ? `<div style="font-size:12px;color:#92400e;margin-top:6px">${openCount === 0 ? 'Counters temporarily paused — wait times will resume shortly.' : pausedDesks.length + ' counter(s) paused — wait time adjusted.'}</div>` : ''}
          </div>
          <div class="ticket-metrics">
            <div><span class="stat-label">Position</span><span class="metric-big mono">${isCalled ? 'Now' : '#' + ticket.currentPosition}</span></div>
            <div><span class="stat-label">Est. Wait</span><span class="metric-big mono">${isCalled ? '0m' : ticket.estimatedWait + 'm'}</span></div>
            <div><span class="stat-label">${ticket.counterAssigned ? 'Counter' : 'Est. Turn'}</span><span class="metric-big mono" style="color:var(--indigo)">${ticket.counterAssigned ? '#' + ticket.counterAssigned : esc(ticket.estimatedTurnTime)}</span></div>
          </div>
          <div class="ticket-qr-wrap">
            <button type="button" class="qr-btn" data-open-pass="${esc(ticket.id)}" aria-label="Show full-screen QR pass">
              <img src="/api/tickets/${encodeURIComponent(ticket.id)}/qr.svg" alt="QR code for ticket ${esc(ticket.ticketNumber)}" />
            </button>
            <div style="display:flex;flex-direction:column;gap:6px">
              <button type="button" class="btn btn-secondary" data-open-pass="${esc(ticket.id)}">Show Full-Screen Pass</button>
              <span style="font-size:11px;color:var(--muted)">Ready for counter scan</span>
            </div>
          </div>
        </div>
        <div style="font-size:12px;display:flex;justify-content:space-between;color:var(--muted)">
          <span>${isCalled ? 'Proceed to Counter ' + (ticket.counterAssigned || 1) + '.' : 'No need to stand in line — we will alert you before your turn.'}</span>
          <span class="mono">${pct}%</span>
        </div>
        <div class="progress-track"><div class="progress-fill ${isCalled ? 'urgent' : isNear ? 'near' : ''}" style="width:${Math.max(4, pct)}%"></div></div>
        <div class="toggle-row">
          <div style="display:flex;gap:16px;flex-wrap:wrap;align-items:center">
            <label class="switch-wrap">
              <button type="button" class="switch-btn ${prefs.notifyFiveMinBefore ? 'on' : ''}" data-toggle-5m aria-checked="${prefs.notifyFiveMinBefore}"></button>
              <span>Notify me 5 mins before turn</span>
            </label>
            <button type="button" class="btn-link" data-toggle-sound>${prefs.soundEnabled ? 'Chime on' : 'Chime off'}</button>
          </div>
          <button type="button" class="btn-danger-link" data-leave="${esc(ticket.id)}">Leave queue</button>
        </div>
      </section>`;
  }

  function renderStudent() {
    const services = Object.values(state.data.services);
    const active = state.data.activeTicket;
    const totalWait = services.reduce((sum, s) => sum + s.queueLength, 0);
    const avgWait = Math.round(services.reduce((sum, s) => sum + s.estimatedWait, 0) / services.length);
    const busyCount = services.filter((s) => s.status === 'Busy' || s.status === 'Very Busy').length;
    const shortest = [...services].sort((a, b) => a.estimatedWait - b.estimatedWait)[0];

    let html = active && state.tab !== 'tickets' ? renderActiveTicket(active) : '';

    if (state.tab === 'services') {
      html += `
        <div class="page-head">
          <div><h1>Where do you need to go?</h1><p>Live wait times across campus. Join a virtual queue and arrive when it's your turn.</p></div>
          <div class="head-stats">
            <div><span class="stat-label">Waiting now</span><span class="stat-value mono">${totalWait}</span></div>
            <div><span class="stat-label">Avg. wait</span><span class="stat-value mono">${avgWait} min</span></div>
            <div><span class="stat-label">Status</span><span class="stat-value" style="color:${busyCount >= 3 ? 'var(--amber)' : 'var(--emerald)'}">${busyCount >= 3 ? 'Busy' : 'Normal'}</span></div>
          </div>
        </div>
        <div class="grid-3">
          ${services.map((s) => {
            const desks = s.desks || [];
            const open = desks.filter((d) => d.status === 'active').length;
            const paused = desks.filter((d) => d.status === 'paused').length;
            const joined = (state.data.myTickets || []).some((t) => t.serviceId === s.id);
            return `
              <div class="card service-card" data-open-service="${esc(s.id)}">
                <div>
                  <div class="service-top">
                    <div><h3>${esc(s.shortName)}</h3><p>${esc(s.location)}</p></div>
                    <span class="status-label ${statusClass(s.status)}"><span class="status-dot"></span>${esc(s.status)}</span>
                  </div>
                  <div class="metrics-row" style="margin:14px 0">
                    <div><span class="stat-label">In queue</span><span class="metric-big mono">${s.queueLength}</span></div>
                    <div><span class="stat-label">Estimated wait</span><span class="metric-big mono">${s.estimatedWait} <small style="font-size:12px;color:var(--muted);font-family:'Plus Jakarta Sans',sans-serif">min</small></span></div>
                  </div>
                  <div class="card-meta">
                    <span>${open} of ${s.maxCounters} open${paused ? ` <strong style="color:var(--amber)">· ${paused} paused</strong>` : ''}</span>
                    <span>Best: ${esc(s.bestTimeWindow.start)}</span>
                  </div>
                </div>
                <div class="card-actions">
                  <button type="button" class="btn-link" data-open-service="${esc(s.id)}">Details &rarr;</button>
                  ${joined ? '<span style="font-size:12px;font-weight:600;color:var(--emerald)">In queue</span>' : `<button type="button" class="btn btn-primary" data-join="${esc(s.id)}">Join Queue</button>`}
                </div>
              </div>`;
          }).join('')}
        </div>`;
    } else if (state.tab === 'canteen') {
      const canteen = state.data.services.canteen;
      const pausedDesks = (canteen.desks || []).filter((d) => d.status === 'paused');
      html += `
        <div class="page-head">
          <div><h1>Campus Dining Canteen</h1><p>${esc(canteen.location)}</p></div>
          <div class="head-stats">
            <div><span class="stat-label">Total Waiting</span><span class="stat-value mono">${canteen.queueLength} people</span></div>
            <div><span class="stat-label">Best Visit Window</span><span class="stat-value" style="color:var(--emerald)">${esc(canteen.bestTimeWindow.start)} – ${esc(canteen.bestTimeWindow.end)}</span></div>
          </div>
        </div>
        ${pausedDesks.length ? `<div class="notice-banner"><strong>${pausedDesks.length} dining counter(s) paused.</strong> Wait times below have updated automatically.</div>` : ''}
        <div class="grid-3" style="margin-bottom:24px">
          ${state.data.canteenLanes.map((lane) => {
            const pref = state.data.selectedCanteenLane === lane.type;
            const label = lane.type === 'express' ? 'Express' : lane.type === 'beverage' ? 'Cafe' : 'Hot Kitchen';
            return `
              <div class="card ${pref ? 'preferred' : ''}" data-select-lane="${esc(lane.type)}" style="display:flex;flex-direction:column;justify-content:space-between;gap:16px;cursor:pointer">
                <div>
                  <div class="card-meta" style="margin-bottom:8px">
                    <span class="status-label ${statusClass(lane.status)}">${lane.activeCounters === 0 ? 'Paused' : esc(lane.status)}</span>
                    <span>${lane.activeCounters} open${lane.pausedCount ? ` · <strong style="color:var(--amber)">${lane.pausedCount} paused</strong>` : ''}</span>
                  </div>
                  <h3 style="margin:0 0 6px;font-size:16px">${esc(lane.name)}</h3>
                  <p style="margin:0;font-size:12px;color:var(--muted)">${esc(lane.description)}</p>
                  ${lane.pauseReasons && lane.pauseReasons.length ? `<p style="margin:6px 0 0;font-size:11px;font-weight:600;color:#92400e">Pause reason: ${esc(lane.pauseReasons.join(', '))}</p>` : ''}
                </div>
                <div>
                  <div class="metrics-row" style="grid-template-columns:repeat(3,1fr);margin-bottom:12px">
                    <div><span class="stat-label">Est. wait</span><strong class="mono">${lane.estimatedWait}m</strong></div>
                    <div><span class="stat-label">Ahead</span><strong class="mono">${lane.queueLength}</strong></div>
                    <div><span class="stat-label">Avg pace</span><strong class="mono">${lane.averageServiceTime}m</strong></div>
                  </div>
                  <button type="button" class="btn ${pref ? 'btn-primary' : 'btn-subtle'} full-width" data-join-lane="${esc(lane.type)}" data-join-label="${esc(label)}">Join ${esc(label)} Queue</button>
                </div>
              </div>`;
          }).join('')}
        </div>
        <div class="card">
          <h3 style="margin:0 0 4px;font-size:16px">Typical Wait Times Today</h3>
          <p style="margin:0;font-size:12px;color:var(--muted)">Average minutes by hour from 8:00 AM to 6:00 PM</p>
          <div class="bars-grid">
            ${canteen.hourlyDemand.map((h) => `
              <div class="bar-col">
                <span class="mono" style="color:var(--text)">${h.waitTime}m</span>
                <div class="bar-track"><div class="bar-fill ${h.level === 'Low' ? 'low' : h.level === 'Busy' ? 'busy' : h.level === 'Very Busy' ? 'very' : ''}" style="height:${Math.max(15, Math.min(100, Math.round((h.waitTime / 26) * 100)))}%"></div></div>
                <span>${esc(h.label)}</span>
              </div>`).join('')}
          </div>
        </div>`;
    } else if (state.tab === 'map') {
      html += `
        <div class="page-head"><div><h1>Campus Map</h1><p>Tap any building marker to view live wait details or join its virtual queue.</p></div></div>
        <div class="map-shell"><div class="map-scroll">
          <svg viewBox="0 0 1000 600" role="img" aria-label="Interactive Campus Queue Map">
            <rect width="1000" height="600" fill="#0B132B"/>
            <ellipse cx="500" cy="300" rx="340" ry="180" fill="#064E3B" opacity="0.35"/>
            <path d="M 120 100 L 880 500 M 880 100 L 120 500 M 500 50 L 500 550 M 50 300 L 950 300" stroke="#334155" stroke-width="14" stroke-linecap="round" opacity="0.45"/>
            <circle cx="500" cy="300" r="22" fill="#1E293B" stroke="#38BDF8" stroke-width="3"/>
            <text x="500" y="340" text-anchor="middle" fill="#94A3B8" font-size="12" font-weight="600">Main Quad</text>
            ${services.map((s) => {
              const cx = s.coordinates.x * 10;
              const cy = s.coordinates.y * 6;
              const color = s.status === 'Low' ? '#10B981' : s.status === 'Moderate' ? '#3B82F6' : s.status === 'Busy' ? '#F59E0B' : '#EF4444';
              return `<g style="cursor:pointer" data-open-service="${esc(s.id)}">
                <circle cx="${cx}" cy="${cy}" r="18" fill="${color}" stroke="#FFFFFF" stroke-width="2.5"/>
                <text x="${cx}" y="${cy + 4}" text-anchor="middle" fill="#FFFFFF" font-size="11" font-family="monospace" font-weight="700">${s.queueLength}</text>
                <rect x="${cx - 58}" y="${cy - 44}" width="116" height="24" rx="6" fill="#0F172A" stroke="${color}" stroke-width="1.5"/>
                <text x="${cx}" y="${cy - 28}" text-anchor="middle" fill="#F8FAFC" font-size="10" font-weight="700">${esc(s.shortName)} · ${s.estimatedWait}m</text>
              </g>`;
            }).join('')}
          </svg>
        </div></div>`;
    } else if (state.tab === 'compare') {
      const sorted = [...services].sort((a, b) => a.estimatedWait - b.estimatedWait);
      html += `
        <div class="page-head"><div><h1>Compare Wait Times</h1><p>Ranked from shortest wait to busiest campus service.</p></div></div>
        <div class="card" style="padding:0;overflow:hidden"><div class="table-wrap">
          <table><thead><tr><th>Service</th><th class="text-right">Queue</th><th class="text-right">Est. Wait</th><th>Status</th><th>Best Window</th><th class="text-right">Action</th></tr></thead>
          <tbody>${sorted.map((s) => `<tr>
            <td><strong>${esc(s.shortName)}</strong><br><span style="font-size:12px;color:var(--muted)">${esc(s.location)}</span></td>
            <td class="text-right mono">${s.queueLength}</td>
            <td class="text-right mono"><strong>${s.estimatedWait} min</strong></td>
            <td class="${statusClass(s.status)}" style="font-size:12px;font-weight:600">${esc(s.status)}</td>
            <td style="font-size:12px;color:var(--muted)">${esc(s.bestTimeWindow.start)} – ${esc(s.bestTimeWindow.end)}</td>
            <td class="text-right"><button type="button" class="btn btn-primary" data-join="${esc(s.id)}">Join</button></td>
          </tr>`).join('')}</tbody></table>
        </div></div>`;
    } else if (state.tab === 'productivity') {
      html += `
        <div class="page-head">
          <div><h1>Use Your Wait Time</h1><p>Quick nearby activities matched to your current estimated wait.</p></div>
          <button type="button" class="btn btn-secondary" data-go-services>&larr; Back to Services</button>
        </div>
        <div class="grid-2">
          ${(state.data.productivitySuggestions || []).map((p) => `
            <div class="card">
              <div class="card-meta" style="margin-bottom:6px">
                <strong style="color:var(--indigo)">${esc(p.category)}</strong>
                <span class="mono">~${p.minTime} min</span>
              </div>
              <h3 style="margin:0 0 6px;font-size:16px">${esc(p.title)}</h3>
              <p style="margin:0 0 8px;font-size:13px;color:var(--muted)">${esc(p.description)}</p>
              <div style="font-size:12px;color:var(--muted)">Location: ${esc(p.locationTag)}</div>
            </div>`).join('')}
        </div>`;
    } else if (state.tab === 'tickets') {
      html += `<div class="page-head"><div><h1>My Tickets</h1><p>Track your position, scannable QR pass, and estimated turn time.</p></div></div>`;
      if (!state.data.myTickets.length) {
        html += `
          <div class="empty-state">
            <h3>No active queue tickets</h3>
            <p>Skip standing in line. Grab a virtual spot and get alerted before your turn.</p>
            <div class="empty-actions">
              <button type="button" class="btn btn-primary" data-open-service="${esc(shortest.id)}">Go to ${esc(shortest.shortName)} (${shortest.estimatedWait}m wait)</button>
              <button type="button" class="btn btn-secondary" data-go-services>Browse All Services</button>
            </div>
          </div>`;
      } else {
        html += state.data.myTickets.map(renderActiveTicket).join('');
      }
    }
    return html;
  }

  function renderAdmin() {
    const services = Object.values(state.data.services);
    const totalWait = services.reduce((s, x) => s + x.queueLength, 0);
    const activeCount = services.filter((x) => x.queueLength > 0).length;
    const avgWait = (services.reduce((s, x) => s + x.estimatedWait, 0) / services.length).toFixed(1);
    const longest = [...services].sort((a, b) => b.estimatedWait - a.estimatedWait)[0];
    const busy = services.filter((x) => x.status === 'Busy' || x.status === 'Very Busy').length;
    const pausedTotal = services.reduce((s, x) => s + (x.desks || []).filter((d) => d.status === 'paused').length, 0);

    let html = `
      <div class="page-head">
        <div><h1>Operations Overview</h1><p>Academic Facilities &amp; Registrar · Dr. Marcus Vance</p></div>
        <button type="button" class="btn btn-primary" id="call-next-global">Call Next Student</button>
      </div>
      <div class="kpi-grid">
        <div class="card"><span class="stat-label">Waiting now</span><span class="metric-big mono">${totalWait}</span></div>
        <div class="card"><span class="stat-label">Average wait</span><span class="metric-big mono">${avgWait}m</span></div>
        <div class="card"><span class="stat-label">Active queues</span><span class="metric-big mono">${activeCount}/${services.length}</span></div>
        <div class="card"><span class="stat-label">Longest queue</span><strong style="display:block;font-size:14px;margin-top:4px">${esc(longest.shortName)}</strong><span class="mono" style="font-size:12px;color:var(--rose)">${longest.estimatedWait} min</span></div>
        <div class="card"><span class="stat-label">Busy services</span><span class="metric-big mono" style="color:var(--rose)">${busy}</span></div>
        <div class="card"><span class="stat-label">Paused desks</span><span class="metric-big mono" style="color:${pausedTotal ? 'var(--amber)' : 'var(--text)'}">${pausedTotal}</span></div>
      </div>`;

    if (state.tab === 'overview') {
      const filtered = state.deskFilter === 'all' ? services : services.filter((s) => s.id === state.deskFilter);
      html += `
        <h2 style="margin:0 0 4px;font-size:16px">Now Serving Desk Controls</h2>
        <p style="margin:0 0 12px;font-size:12px;color:var(--muted)">Call next, record a no-show, or pause a counter. Wait times update across campus immediately.</p>
        <div class="filter-row">
          <button type="button" class="filter-chip ${state.deskFilter === 'all' ? 'active' : ''}" data-filter="all">All Services</button>
          ${services.map((s) => `<button type="button" class="filter-chip ${state.deskFilter === s.id ? 'active' : ''}" data-filter="${esc(s.id)}">${esc(s.shortName)}</button>`).join('')}
        </div>
        <div class="grid-3" style="margin-bottom:28px">
          ${filtered.flatMap((s) => (s.desks || []).map((d) => {
            const key = s.id + '-' + d.deskNumber;
            const paused = d.status === 'paused';
            const picking = state.pausingDeskKey === key;
            return `
              <div class="card ${paused ? 'near' : ''}" style="display:flex;flex-direction:column;justify-content:space-between;gap:14px">
                <div style="display:flex;justify-content:space-between;align-items:flex-start">
                  <div>
                    <div style="font-size:12px;color:var(--muted)"><strong>${esc(s.shortName)}</strong> · Counter ${d.deskNumber}</div>
                    <div class="mono" style="font-size:24px;font-weight:700;margin-top:4px">${esc(d.servingTicket)} <span style="font-size:12px;font-weight:400;color:var(--muted);font-family:'Plus Jakarta Sans',sans-serif">${s.queueLength} waiting</span></div>
                  </div>
                  <span class="status-label ${paused ? 'status-busy' : 'status-low'}"><span class="status-dot"></span>${paused ? 'Paused' : 'Open'}</span>
                </div>
                ${paused ? `
                  <div>
                    <div style="font-size:12px;color:#78350f;margin-bottom:8px">Reason: <strong>${esc(d.pauseReason || 'Break')}</strong>${d.pausedAt ? ' · since ' + esc(d.pausedAt) : ''}</div>
                    <button type="button" class="btn btn-emerald full-width" data-resume="${esc(s.id)}" data-desk="${d.deskNumber}">Resume Counter</button>
                  </div>` : picking ? `
                  <div>
                    <div style="display:flex;justify-content:space-between;align-items:center;font-size:11px;font-weight:600"><span>Select pause reason</span><button type="button" class="btn-link" data-cancel-pause>Cancel</button></div>
                    <div class="reason-grid">${PAUSE_REASONS.map((r) => `<button type="button" class="btn btn-amber" style="padding:6px 8px;font-size:12px;justify-content:flex-start" data-pause-confirm="${esc(s.id)}" data-desk="${d.deskNumber}" data-reason="${esc(r)}">${esc(r)}</button>`).join('')}</div>
                  </div>` : `
                  <div class="desk-actions">
                    <button type="button" class="btn btn-primary" style="flex:1" ${s.queueLength <= 0 ? 'disabled' : ''} data-call="${esc(s.id)}" data-desk="${d.deskNumber}">Call Next</button>
                    <button type="button" class="btn btn-subtle" ${s.queueLength <= 0 ? 'disabled' : ''} data-noshow="${esc(s.id)}" data-desk="${d.deskNumber}">No-Show</button>
                    <button type="button" class="btn btn-amber" data-start-pause="${esc(key)}">Pause</button>
                  </div>`}
              </div>`;
          })).join('')}
        </div>
        <div class="card" style="padding:0;overflow:hidden">
          <div style="padding:16px 20px;border-bottom:1px solid var(--border);display:flex;justify-content:space-between"><strong>Queue Monitor</strong><span style="font-size:12px;color:var(--muted)">Live counter allocation</span></div>
          <div class="desktop-only table-wrap">
            <table><thead><tr><th>Service</th><th class="text-right">Queue</th><th class="text-right">Est. Wait</th><th>Status</th><th class="text-right">Served / No-Show</th><th class="text-right">Counters</th></tr></thead>
            <tbody>${services.map((s) => {
              const open = (s.desks || []).filter((d) => d.status === 'active').length;
              const paused = (s.desks || []).filter((d) => d.status === 'paused').length;
              return `<tr>
                <td><strong>${esc(s.name)}</strong><br><span class="mono" style="font-size:12px;color:var(--muted)">Serving ${esc(s.currentServedTicket)}</span></td>
                <td class="text-right mono">${s.queueLength}</td>
                <td class="text-right mono">${s.estimatedWait} min</td>
                <td class="${statusClass(s.status)}" style="font-size:12px;font-weight:600">${open === 0 && s.queueLength > 0 ? 'All Paused' : esc(s.status)}</td>
                <td class="text-right mono">${s.totalServedToday} / ${s.noShowCount || 0}</td>
                <td class="text-right">
                  <button type="button" class="btn btn-secondary" style="padding:4px 9px" ${s.activeCounters <= 1 ? 'disabled' : ''} data-cap="${esc(s.id)}" data-count="${s.activeCounters - 1}">-</button>
                  <span class="mono" style="display:inline-block;min-width:44px;text-align:center;font-size:12px">${open}/${s.activeCounters}${paused ? ' *' : ''}</span>
                  <button type="button" class="btn btn-secondary" style="padding:4px 9px" data-cap="${esc(s.id)}" data-count="${s.activeCounters + 1}">+</button>
                </td>
              </tr>`;
            }).join('')}</tbody></table>
          </div>
          <div class="mobile-only">
            ${services.map((s) => {
              const open = (s.desks || []).filter((d) => d.status === 'active').length;
              const paused = (s.desks || []).filter((d) => d.status === 'paused').length;
              return `<div style="padding:14px 16px;border-bottom:1px solid #f1f5f9">
                <div style="display:flex;justify-content:space-between;margin-bottom:8px"><div><strong>${esc(s.shortName)}</strong><div class="mono" style="font-size:12px;color:var(--muted)">Serving ${esc(s.currentServedTicket)}</div></div><span class="${statusClass(s.status)}" style="font-size:12px;font-weight:600">${esc(s.status)}</span></div>
                <div style="display:flex;justify-content:space-between;font-size:12px;color:var(--muted)"><span>Queue: <strong class="mono">${s.queueLength}</strong></span><span>Wait: <strong class="mono">${s.estimatedWait}m</strong></span><span>Open: <strong class="mono">${open}/${s.activeCounters}</strong>${paused ? ' (' + paused + ' paused)' : ''}</span></div>
              </div>`;
            }).join('')}
          </div>
        </div>`;
    } else if (state.tab === 'analytics') {
      html += `<div class="card" style="padding:0;overflow:hidden"><div class="table-wrap"><table><thead><tr><th>Service</th><th>Peak Window</th><th class="text-right">Max Queue</th><th class="text-right">Avg Wait</th><th>Severity</th><th>Primary Cause</th></tr></thead><tbody>${state.data.bottlenecks.map((b) => `<tr><td><strong>${esc(b.serviceName)}</strong></td><td>${esc(b.peakHour)}</td><td class="text-right mono">${b.maxQueueToday}</td><td class="text-right mono">${b.avgWaitToday}m</td><td><strong>${esc(b.bottleneckSeverity)}</strong></td><td style="font-size:12px;color:var(--muted)">${esc(b.primaryCause)}</td></tr>`).join('')}</tbody></table></div></div>`;
    } else if (state.tab === 'capacity') {
      html += `
        <div class="grid-2">
          <div class="card">
            <h3 style="margin:0 0 12px">Capacity Planning</h3>
            <label style="display:block;font-size:12px;margin-bottom:10px">Service
              <select id="plan-service" style="width:100%;padding:8px;border:1px solid var(--border-strong);border-radius:8px;margin-top:4px">${services.map((s) => `<option value="${esc(s.id)}" ${state.planServiceId === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select>
            </label>
            <label style="display:block;font-size:12px;margin-bottom:10px">Planned open counters: <strong class="mono">${state.planCounters}</strong>
              <input id="plan-counters" type="range" min="1" max="8" value="${state.planCounters}" style="width:100%" />
            </label>
            <label style="display:block;font-size:12px;margin-bottom:10px">Target service pace (min/student): <strong class="mono">${state.planAvgTime}</strong>
              <input id="plan-time" type="range" min="0.8" max="6" step="0.1" value="${state.planAvgTime}" style="width:100%" />
            </label>
            <button type="button" class="btn btn-primary full-width" id="run-plan">Calculate Projected Wait</button>
          </div>
          <div class="card">
            <h3 style="margin:0 0 12px">Projected Impact</h3>
            ${state.planResult ? `
              <div class="metrics-row" style="margin-bottom:12px">
                <div><span class="stat-label">Current Wait</span><span class="metric-big mono">${state.planResult.currentWait}m</span></div>
                <div><span class="stat-label">Projected Wait</span><span class="metric-big mono" style="color:var(--emerald)">${state.planResult.simulatedWait}m</span></div>
              </div>
              <p style="margin:0 0 8px;font-size:13px"><strong>Time Saved:</strong> ${state.planResult.savedMinutes} min (${state.planResult.percentReduction}% reduction)</p>
              <p style="margin:0;font-size:13px;color:var(--muted)">${esc(state.planResult.feasibilityAssessment)}</p>` : '<p style="color:var(--muted);font-size:13px">Adjust counters and pace, then calculate to preview wait-time impact.</p>'}
          </div>
        </div>`;
    } else if (state.tab === 'insights') {
      html += `<div class="grid-2">${state.data.aiInsights.map((i) => `<div class="card"><div style="display:flex;justify-content:space-between;gap:8px"><h3 style="margin:0;font-size:15px">${esc(i.title)}</h3>${i.impactMinutes ? `<strong class="mono" style="color:var(--emerald);font-size:12px">-${i.impactMinutes}m</strong>` : ''}</div><p style="font-size:13px;color:var(--muted);margin:8px 0">${esc(i.message)}</p><p style="font-size:12px;color:var(--indigo);font-weight:600;margin:0">${esc(i.actionableRecommendation)}</p></div>`).join('')}</div>`;
    }
    return html;
  }

  function renderModals() {
    const root = document.getElementById('modal-root');
    if (state.passTicketId && state.data) {
      const t = state.data.myTickets.find((x) => x.id === state.passTicketId);
      if (t) {
        const isCalled = t.status === 'called' || t.currentPosition === 0;
        const isNear = !isCalled && t.currentPosition <= 3;
        root.innerHTML = `<div class="backdrop" id="modal-bg"><div class="modal pass-modal">
          <div class="pass-banner ${isCalled ? 'urgent' : isNear ? 'near' : ''}"><span>QueueLess Campus Pass</span><button type="button" id="modal-close" style="background:none;border:0;color:inherit;font-size:18px;cursor:pointer">&times;</button></div>
          <div class="pass-body">
            <div style="font-size:12px;color:var(--muted)">${esc(t.serviceName)}</div>
            <div class="mono" style="font-size:44px;font-weight:700;line-height:1.1;margin:6px 0">${esc(t.ticketNumber)}</div>
            <div style="font-size:12px;color:var(--muted)">${esc(t.serviceLocation)}</div>
            <div class="pass-qr"><img src="/api/tickets/${encodeURIComponent(t.id)}/qr.svg" alt="QR Pass" /></div>
            <div style="font-size:13px;font-weight:600;margin-bottom:16px">${isCalled ? 'Proceed to Counter ' + (t.counterAssigned || 1) : 'Position #' + t.currentPosition + ' · Est. wait ' + t.estimatedWait + ' min'}</div>
            <button type="button" class="btn btn-primary full-width" id="modal-done" style="background:#0f172a">Done</button>
          </div>
        </div></div>`;
        document.getElementById('modal-bg').onclick = (e) => { if (e.target.id === 'modal-bg') { state.passTicketId = null; renderModals(); } };
        document.getElementById('modal-close').onclick = () => { state.passTicketId = null; renderModals(); };
        document.getElementById('modal-done').onclick = () => { state.passTicketId = null; renderModals(); };
        return;
      }
    }

    if (state.modalServiceId && state.data) {
      const s = state.data.services[state.modalServiceId];
      const existing = state.data.myTickets.find((t) => t.serviceId === s.id);
      const open = (s.desks || []).filter((d) => d.status === 'active').length;
      root.innerHTML = `<div class="backdrop" id="modal-bg"><div class="modal">
        <div class="modal-head"><div><div style="font-size:12px;color:var(--muted)">${esc(s.category)} · ${esc(s.buildingCode)}</div><h2 style="margin:2px 0 4px;font-size:20px">${esc(s.name)}</h2><div style="font-size:12px;color:var(--muted)">${esc(s.location)}</div></div><button type="button" id="modal-close" style="background:none;border:0;font-size:20px;cursor:pointer">&times;</button></div>
        <div class="modal-body">
          <div class="metrics-row" style="grid-template-columns:repeat(4,1fr);margin-bottom:16px">
            <div><span class="stat-label">In queue</span><strong class="mono">${s.queueLength}</strong></div>
            <div><span class="stat-label">Est. wait</span><strong class="mono">${s.estimatedWait}m</strong></div>
            <div><span class="stat-label">Open</span><strong class="mono">${open}/${s.maxCounters}</strong></div>
            <div><span class="stat-label">Pace</span><strong class="mono">${s.averageServiceTime}m</strong></div>
          </div>
          <p style="font-size:13px;color:var(--muted);margin:0 0 16px">${esc(s.aiExplanation)} (${esc(s.confidence)} confidence)</p>
          ${s.id === 'canteen' && !existing ? `<div style="display:flex;flex-direction:column;gap:8px">${state.data.canteenLanes.map((l) => `<button type="button" class="card" style="padding:12px;text-align:left;cursor:pointer;display:flex;justify-content:space-between;align-items:center;border-color:${state.data.selectedCanteenLane === l.type ? 'var(--indigo)' : 'var(--border)'}" data-modal-lane="${esc(l.type)}"><div><strong style="font-size:13px;display:block">${esc(l.name)}</strong><span style="font-size:12px;color:var(--muted)">${l.queueLength} ahead · ${l.activeCounters} open</span></div><strong class="mono">${l.estimatedWait}m</strong></button>`).join('')}</div>` : ''}
        </div>
        <div class="modal-foot">
          <button type="button" class="btn btn-secondary" id="modal-cancel">Close</button>
          ${existing ? `<button type="button" class="btn btn-amber" id="modal-leave">Leave Queue</button>` : `<button type="button" class="btn btn-primary" id="modal-join">Join Virtual Queue</button>`}
        </div>
      </div></div>`;
      document.getElementById('modal-bg').onclick = (e) => { if (e.target.id === 'modal-bg') { state.modalServiceId = null; renderModals(); } };
      document.getElementById('modal-close').onclick = () => { state.modalServiceId = null; renderModals(); };
      document.getElementById('modal-cancel').onclick = () => { state.modalServiceId = null; renderModals(); };
      root.querySelectorAll('[data-modal-lane]').forEach((b) => b.onclick = async () => { await selectLane(b.dataset.modalLane); });
      const joinBtn = document.getElementById('modal-join');
      if (joinBtn) joinBtn.onclick = async () => {
        const lt = state.data.selectedCanteenLane;
        const lbl = lt === 'express' ? 'Express' : lt === 'beverage' ? 'Cafe' : 'Hot Kitchen';
        await joinQueue(s.id, s.id === 'canteen' ? lbl : undefined, s.id === 'canteen' ? lt : undefined);
        state.modalServiceId = null;
        renderModals();
      };
      const leaveBtn = document.getElementById('modal-leave');
      if (leaveBtn && existing) leaveBtn.onclick = async () => { await leaveQueue(existing.id); state.modalServiceId = null; renderModals(); };
      return;
    }
    root.innerHTML = '';
  }

  function renderDrawer() {
    const root = document.getElementById('drawer-root');
    if (!state.drawerOpen || !state.data) { root.innerHTML = ''; return; }
    root.innerHTML = `<div class="drawer-backdrop" id="drawer-bg"><div class="drawer">
      <div class="modal-head"><h3 style="margin:0;font-size:16px">Notifications</h3><button type="button" id="drawer-close" style="background:none;border:0;font-size:20px;cursor:pointer">&times;</button></div>
      <div style="padding:10px 18px;border-bottom:1px solid var(--border);display:flex;justify-content:space-between">
        <button type="button" class="btn-link" id="mark-read">Mark all read</button>
        <button type="button" class="btn-danger-link" id="clear-notif">Clear all</button>
      </div>
      <div class="drawer-list">${state.data.notifications.length ? state.data.notifications.map((n) => `<div class="notif-item ${n.read ? '' : 'unread'}"><h4>${esc(n.title)}</h4><p>${esc(n.message)}</p></div>`).join('') : '<div style="padding:32px;text-align:center;color:var(--muted);font-size:13px">No notifications</div>'}</div>
    </div></div>`;
    document.getElementById('drawer-bg').onclick = (e) => { if (e.target.id === 'drawer-bg') { state.drawerOpen = false; renderDrawer(); } };
    document.getElementById('drawer-close').onclick = () => { state.drawerOpen = false; renderDrawer(); };
    document.getElementById('mark-read').onclick = async () => { await api('/api/notifications/read-all', { method: 'POST' }); await refreshState(); };
    document.getElementById('clear-notif').onclick = async () => { await api('/api/notifications', { method: 'DELETE' }); await refreshState(); };
  }

  function renderToasts() {
    const root = document.getElementById('toast-stack');
    root.innerHTML = state.toasts.map((t) => `<div class="toast ${esc(t.type)}"><div><h4>${esc(t.title)}</h4><p>${esc(t.message)}</p></div><button type="button" data-dismiss="${esc(t.id)}" style="background:none;border:0;font-size:16px;cursor:pointer">&times;</button></div>`).join('');
    root.querySelectorAll('[data-dismiss]').forEach((b) => b.onclick = () => { state.toasts = state.toasts.filter((t) => t.id !== b.dataset.dismiss); renderToasts(); });
  }

  function bindEvents() {
    const root = document.getElementById('app-root');
    root.querySelectorAll('[data-join]').forEach((b) => b.onclick = (e) => { e.stopPropagation(); joinQueue(b.dataset.join); });
    root.querySelectorAll('[data-join-lane]').forEach((b) => b.onclick = (e) => { e.stopPropagation(); joinQueue('canteen', b.dataset.joinLabel, b.dataset.joinLane); });
    root.querySelectorAll('[data-select-lane]').forEach((el) => el.onclick = () => selectLane(el.dataset.selectLane));
    root.querySelectorAll('[data-open-service]').forEach((el) => el.onclick = (e) => { e.stopPropagation(); state.modalServiceId = el.dataset.openService; renderModals(); });
    root.querySelectorAll('[data-open-pass]').forEach((el) => el.onclick = () => { state.passTicketId = el.dataset.openPass; renderModals(); });
    root.querySelectorAll('[data-leave]').forEach((el) => el.onclick = () => leaveQueue(el.dataset.leave));
    root.querySelectorAll('[data-go-services]').forEach((el) => el.onclick = () => { state.tab = 'services'; render(); });
    root.querySelectorAll('[data-go-productivity]').forEach((el) => el.onclick = () => { state.tab = 'productivity'; render(); });
    root.querySelectorAll('[data-toggle-5m]').forEach((el) => el.onclick = () => updatePrefs({ notifyFiveMinBefore: !state.data.notificationPrefs.notifyFiveMinBefore }));
    root.querySelectorAll('[data-toggle-sound]').forEach((el) => el.onclick = () => updatePrefs({ soundEnabled: !state.data.notificationPrefs.soundEnabled }));
    root.querySelectorAll('[data-filter]').forEach((el) => el.onclick = () => { state.deskFilter = el.dataset.filter; render(); });
    root.querySelectorAll('[data-start-pause]').forEach((el) => el.onclick = () => { state.pausingDeskKey = el.dataset.startPause; render(); });
    root.querySelectorAll('[data-cancel-pause]').forEach((el) => el.onclick = () => { state.pausingDeskKey = null; render(); });
    root.querySelectorAll('[data-pause-confirm]').forEach((el) => el.onclick = async () => {
      await api('/api/admin/services/' + el.dataset.pauseConfirm + '/desks/' + el.dataset.desk + '/pause', { method: 'POST', body: JSON.stringify({ reason: el.dataset.reason }) });
      state.pausingDeskKey = null;
      await refreshState();
    });
    root.querySelectorAll('[data-resume]').forEach((el) => el.onclick = async () => {
      await api('/api/admin/services/' + el.dataset.resume + '/desks/' + el.dataset.desk + '/resume', { method: 'POST' });
      await refreshState();
    });
    root.querySelectorAll('[data-call]').forEach((el) => el.onclick = async () => {
      await api('/api/admin/services/' + el.dataset.call + '/advance', { method: 'POST', body: JSON.stringify({ deskNumber: Number(el.dataset.desk) }) });
      await refreshState();
    });
    root.querySelectorAll('[data-noshow]').forEach((el) => el.onclick = async () => {
      await api('/api/admin/services/' + el.dataset.noshow + '/desks/' + el.dataset.desk + '/no-show', { method: 'POST' });
      await refreshState();
    });
    root.querySelectorAll('[data-cap]').forEach((el) => el.onclick = async () => {
      await api('/api/admin/services/' + el.dataset.cap + '/capacity', { method: 'PUT', body: JSON.stringify({ activeCounters: Number(el.dataset.count) }) });
      await refreshState();
    });
    const callGlobal = document.getElementById('call-next-global');
    if (callGlobal) callGlobal.onclick = async () => {
      const target = (state.data.activeTicket && state.data.activeTicket.serviceId) || 'admin';
      await api('/api/admin/services/' + target + '/advance', { method: 'POST' });
      await refreshState();
    };
    const planSvc = document.getElementById('plan-service');
    if (planSvc) planSvc.onchange = () => { state.planServiceId = planSvc.value; };
    const planCnt = document.getElementById('plan-counters');
    if (planCnt) planCnt.oninput = () => { state.planCounters = Number(planCnt.value); render(); };
    const planTime = document.getElementById('plan-time');
    if (planTime) planTime.oninput = () => { state.planAvgTime = Number(planTime.value); render(); };
    const runPlan = document.getElementById('run-plan');
    if (runPlan) runPlan.onclick = async () => {
      state.planResult = await api('/api/admin/capacity-plan', {
        method: 'POST',
        body: JSON.stringify({ serviceId: state.planServiceId, newCounters: state.planCounters, newAvgServiceTime: state.planAvgTime, expectedDemandRate: state.planDemand }),
      });
      render();
    };
  }

  function render() {
    if (!state.data) return;
    renderNav();
    document.getElementById('app-root').innerHTML = state.role === 'student' ? renderStudent() : renderAdmin();
    bindEvents();
    renderModals();
    renderDrawer();
    renderToasts();
  }

  document.getElementById('brand-btn').onclick = () => { state.tab = state.role === 'student' ? 'services' : 'overview'; render(); };
  document.getElementById('role-student').onclick = () => { state.role = 'student'; state.tab = 'services'; localStorage.setItem('ql_role', 'student'); render(); };
  document.getElementById('role-admin').onclick = () => { state.role = 'admin'; state.tab = 'overview'; localStorage.setItem('ql_role', 'admin'); render(); };
  document.getElementById('notif-btn').onclick = () => { state.drawerOpen = true; renderDrawer(); };
  document.getElementById('foot-services').onclick = () => { state.role = 'student'; state.tab = 'services'; render(); };
  document.getElementById('foot-map').onclick = () => { state.role = 'student'; state.tab = 'map'; render(); };
  document.getElementById('foot-admin').onclick = () => { state.role = 'admin'; state.tab = 'overview'; render(); };

  refreshState();
  setInterval(refreshState, 5000);
})();
