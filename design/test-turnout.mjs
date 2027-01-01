import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {simulator} from '../dist/core/incident.mjs';

const read = path => readFileSync('dist/' + path, 'utf8');
const files = ['icons.js', 'locations.js', 'maps/turnout.js', 'interface/turnout.js'];
for (const [page, app] of [['index.html','app.js'], ['house.html','interface/exercise.mjs']]) {
  const html = read(page);
  // When a cached copy exists, load matching versions of the new UI and its entry point.
  const version = html.match(/href="interface\/turnout\.css(\?v=[\w.-]+)"/)?.[1];
  assert(version);
  let last = -1;
  for(const source of [...files, app]) {
    const position = html.indexOf('src="'+source+(source === 'icons.js' ? '' : version)+'"');
    assert(position > last, page+' must load '+source+' in order');
    last = position;
  }
}
const {Turnout, ResponseView, calls, turnoutLines} =
  Function([...files, 'incidents.js', 'engine.js'].map(read).join('\n') +
    '\nreturn {Turnout, ResponseView, calls, turnoutLines};')();

// Midnight in NZ is still the previous UTC day. Do not derive a new date on resume.
const started = Date.parse('2026-12-31T11:30:00Z');
assert.match(Turnout.reference(started), /^#F\d{7}$/);
assert.notEqual(Turnout.reference(started), Turnout.reference(started+1));
let count = 0;
function check({lines, kind, time, crew = 3, live = false}) {
  const options = {lines, kind, time, crew, live, started};
  const html = Turnout.render(options);
  assert.equal(html, Turnout.render(JSON.parse(JSON.stringify(options))));
  assert.match(html, /Information Only/);
  assert.match(html, /aria-selected="true" aria-controls="details-panel"/);
  assert(html.includes('Attendees ('+crew+')'));
  assert.equal(html.match(/<li>/g)?.length, crew);
  assert.match(html, /id="attendees-panel" [^>]*hidden/);
  const [units, type, place, cross, description] = lines;
  const details = html.split('id="details-panel"')[1].split('id="attendees-panel"')[0];
  let pos = -1;
  for (const part of ['01 Jan 2027 – '+time, units.toUpperCase(),
      kind === 'medical' ? 'AMB – MEDFR' : type.toUpperCase(),
      place.toUpperCase(), 'XStr '+cross.slice(5).toUpperCase(),
      description.toUpperCase(), Turnout.reference(started)]) {
    const next = details.indexOf(part, pos + 1);
    assert(next > pos, 'Wrong or missing turnout field '+part);
    pos = next;
  }
  const map = html.split('class="turnout-streets"')[1].split('</svg>')[0];
  for (const label of [place.split(',')[0].replace(/^\d+\s+/, ''), cross.slice(5)]) {
    assert(map.includes('>'+label.toUpperCase()+'</text>'));
  }
  assert.doesNotMatch(html, /(?:href|src)="https?:|<iframe|<image |undefined|NaN|id="plate"/);
  assert(html.includes(live ? 'data-run="premap"' : 'data-do="turnoutmap"'));
  assert(html.includes(live ? 'data-run="read"' : 'data-do="speak"'));
  assert(html.includes(live ? 'data-run="timeline"' : 'data-do="timeline"'));
  count++;
}
for (const wild of [false, true]) {
  const model = simulator(wild);
  for (const site of Object.keys(model.scene.maps)) {
    for (const crew of [3,5]) {
      const s = model.create({site, crew:'Officer + '+crew, start:'02:14'});
      const stateBefore = JSON.stringify(s);
      check({lines:s.dispatch.split('\n'), kind:wild?'wild':'home', crew, time:s.cfg.start, live:true});
      const banner = ResponseView.stationHeader(model.clock(s),wild,'On station');
      assert.match(banner, /appliance-bay.webp/);
      assert(banner.includes('cab-'+(wild?'rural':'town')+'-night.webp'));
      assert.equal(JSON.stringify(s), stateBefore);
      model.act(s,{kind:'mobile',checked:true});
      const cab = ResponseView.dispatch(s.phase,model.clock(s),wild,s.cfg.sky,s.site.address,s.ops.approach,'','');
      assert.match(cab,/cab-view/);
      assert.doesNotMatch(cab,/turnout-screen|Information Only/);
    }
  }
}
for (const call of calls) check({lines:turnoutLines(call), kind:call.id, time:call.time});
const escaped = Turnout.render({started, time:'00:02', lines:[
  '771', 'A & B', '10 <Test>, Venue', 'XStr <East>', '<tag> "caller"'
]});
assert.doesNotMatch(escaped, /<(test|east|tag)>/i);
assert.match(escaped, /&lt;TAG&gt; &quot;CALLER&quot;/);
console.log('Passed '+count+' exercise callouts, NZ dates, map labels, crew sizes, resume and escaping.');
