'use strict';
// Both exercise engines supply the same five-line message. Switching between
// details and attendees never re-renders the officer's decision form.
const Turnout = (() => {
  const esc = value => String(value).replace(/[&<>"']/g,
    c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
  const date = new Intl.DateTimeFormat('en-NZ', {
    timeZone:'Pacific/Auckland', day:'2-digit', month:'short', year:'numeric'
  });
  // The exercise start is retained on resume. Use its NZ date and the scenario
  // clock, even if an officer spends a long time reviewing the message.
  const reference = started => '#F' + String(Number(started) % 10000000).padStart(7, '0');
  Object.assign(icons, {
    turnoutHome:'<path d="m2 11 10-9 10 9M5 9v12h5v-7h4v7h5V9"/>',
    turnoutLog:'<rect x="3" y="5" width="18" height="16" rx="1"/><path d="M7 2v6m10-6v6M3 11h18M8 16h.2m4 0h.2m4 0h.2"/>',
    turnoutBell:'<path fill="currentColor" d="M5 17h14l-2-3V9A5 5 0 0 0 7 9v5Zm6 3q1 2 2 0ZM12 3V2"/><path d="M5 4Q2 6 2 10m17-6q3 2 3 6"/>',
    turnoutMessage:'<path d="M3 4h18v14H8l-5 4zM7 8h10M7 11h10M7 14h7"/>',
    turnoutPerson:'<circle cx="12" cy="7" r="4"/><path d="M3 20v-2c0-5 18-5 18 0v2z"/>',
    turnoutMap:'<path d="M3 5l6-3 6 3 6-3v17l-6 3-6-3-6 3zM9 2v17M15 5v17"/>'
  });

  function render({lines, started, time, kind, crew = 3, live = false}) {
    const [appliances, type, address, cross, report] = lines;
    const ref = reference(started);
    const log = live ? 'data-run="timeline"' : 'data-do="timeline"';
    const map = live ? 'data-run="premap"' : 'data-do="turnoutmap"';
    const listen = live ? 'data-run="read"' : 'data-do="speak" data-read="event"';
    const members = Array.from({length:crew}, (_, i) => i ? 'Firefighter '+i : 'Driver');
    const tab = (id, label, selected) => `<button type="button" role="tab" id="${id}-tab"
      aria-selected="${selected}" aria-controls="${id}-panel" tabindex="${selected ? 0 : -1}"><span>${label}</span></button>`;
    return `<section class="turnout-screen" aria-label="Exercise turnout" data-location="turnout">
      <div class="turnout-status">Information Only <small>Exercise</small></div>
      <div class="turnout-tabs" role="tablist" aria-label="Callout information">
        ${tab('details', 'Details', true)}
        ${tab('attendees', 'Attendees (' + members.length + ')', false)}
      </div>
      <div class="turnout-copy" id="details-panel" role="tabpanel" aria-labelledby="details-tab">
        <div>${esc(date.format(started))} – ${esc(time.slice(0,5))}</div>
        <div class="turnout-units">${esc(appliances.toUpperCase())}</div>
        <div>${esc(kind === 'medical' ? 'AMB – MEDFR' : type.toUpperCase())}</div>
        <div>${esc(address.toUpperCase())}</div>
        <div>XStr ${esc(cross.replace(/^XStr\s+/i, '').toUpperCase())}</div>
        <div>${esc(report.toUpperCase())} <button type="button" class="turnout-ref" ${log}
          aria-label="Open incident log for ${ref}" aria-haspopup="dialog">${ref}</button></div>
      </div>
      <div class="turnout-copy" id="attendees-panel" role="tabpanel" aria-labelledby="attendees-tab" tabindex="0" hidden>
        <div>First appliance · ${esc(appliances.split(/\s{2,}/)[0])}</div>
        <div class="turnout-note">Crew with you, excluding the officer</div>
        <ul>${members.map(member => `<li>${icon('turnoutPerson',18)}${member}</li>`).join('')}</ul>
      </div>
      <button type="button" class="turnout-map" ${map} aria-haspopup="dialog"
        aria-label="Open ${live ? 'scene' : 'exercise'} map for ${esc(address)}, ${esc(cross)}">
        ${turnoutMap(lines,kind)}
        <span class="turnout-key">${icon('pin',17)} Exercise map</span>
        <span class="turnout-expand">${icon('turnoutMap',21)}</span>
      </button>
      <div class="turnout-tools" role="group" aria-label="Turnout controls">
        <button type="button" data-turnout="station" title="Go to turnout decisions" aria-label="Station and turnout decisions">${icon('turnoutHome',23)}Station</button>
        <button type="button" ${log} aria-haspopup="dialog" aria-label="Incident log">${icon('turnoutLog',23)}Log</button>
        <button type="button" data-turnout="details" aria-pressed="true">
          <span class="turnout-bell">${icon('turnoutBell',24)}<span>1</span></span>Incidents</button>
        <button type="button" ${listen} title="Listen to callout">${icon('turnoutMessage',23)}Listen</button>
        <button type="button" data-turnout="attendees" aria-pressed="false">
          <span class="turnout-person">${icon('turnoutPerson',23)}</span>Crew</button>
      </div>
    </section>`;
  }

  function selectTab(screen, current, focus) {
    for (const tab of screen.querySelectorAll('[role=tab]')) {
      const active = tab === current;
      tab.tabIndex = active ? 0 : -1;
      tab.setAttribute('aria-selected', active);
      screen.querySelector('#' + tab.getAttribute('aria-controls')).hidden = !active;
      screen.querySelector('[data-turnout="' + tab.id.split('-')[0] + '"]').setAttribute('aria-pressed', active);
    }
    if (focus) current.focus();
  }

  function bind(root) {
    root.addEventListener('click', event => {
      const button = event.target.closest('.turnout-screen button');
      if (!button) return;
      const screen = button.closest('.turnout-screen');
      const action = button.dataset.turnout;
      if (action === 'station') {
        const station = root.querySelector('.turnout-station');
        station.focus({preventScroll:true});
        station.scrollIntoView({block:'start'});
      } else if (action) {
        selectTab(screen, screen.querySelector('#'+action+'-tab'), true);
      } else if (button.matches('[role=tab]')) {
        selectTab(screen, button, false);
      }
    });
    root.addEventListener('keydown', event => {
      const tab = event.target.closest('.turnout-tabs [role=tab]');
      if (!tab || !['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
      event.preventDefault();
      const [first,last] = tab.parentNode.children;
      const next = event.key === 'Home' ? first : event.key === 'End' ? last : tab === first ? last : first;
      selectTab(tab.closest('.turnout-screen'), next, true);
    });
  }
  return {render, bind, reference};
})();
