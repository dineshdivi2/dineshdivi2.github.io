import {reading, legendFor, detailKey as resolveDetail} from './evidence.js';
// DOM side of the app: loader, notices, mode switch, lens + legend, inspect card, credits.
const $ = (sel) => document.querySelector(sel);

// Period captions, set per site by setModes().
const MODE_CAPTIONS = {};

function el(tag, attrs = {}, children = []) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'text') n.textContent = v;
    else if (k === 'style') {
      // Custom properties (--x) need setProperty; Object.assign ignores them.
      for (const [p, val] of Object.entries(v)) {
        if (p.startsWith('--')) n.style.setProperty(p, val);
        else n.style[p] = val;
      }
    }
    else n.setAttribute(k, v);
  }
  for (const c of [].concat(children)) if (c) n.append(c);
  return n;
}

function safeUrl(url) {
  try {
    const u = new URL(url, location.href);
    return u.protocol === 'http:' || u.protocol === 'https:' ? u.href : null;
  } catch {
    return null;
  }
}

// ---------- loader ----------
export const loader = {
  progress(fraction, text) {
    const fill = $('#loader-fill');
    const root = $('#loader');
    if (fraction == null) {
      fill.classList.add('indeterminate');
      fill.style.width = '';
    } else {
      fill.classList.remove('indeterminate');
      fill.style.width = `${Math.round(Math.min(1, Math.max(0, fraction)) * 100)}%`;
      root.setAttribute('aria-valuenow', String(Math.round(fraction * 100)));
    }
    if (text) $('#loader-status').textContent = text;
  },
  done() {
    $('#loader').classList.add('done');
  },
  fail(message, detail) {
    const root = $('#loader');
    root.classList.add('failed');
    const status = $('#loader-status');
    status.textContent = message;
    if (detail) {
      console.error(detail);
    }
  },
};

// ---------- notices ----------
export function notify(message) {
  const box = $('#notices');
  const close = el('button', { type: 'button', 'aria-label': 'Dismiss' }, '×');
  const n = el('div', { class: 'notice' }, [el('p', { text: message }), close]);
  close.addEventListener('click', () => n.remove());
  box.append(n);
  return n;
}

// ---------- hint ----------
export function dismissHint() {
  const h = $('#hint');
  if (h && !h.classList.contains('gone')) {
    h.classList.add('gone');
  }
}

// ---------- mode switch ----------
// Site wording: page title, header and loader text (from the site's app.json).
export function applySiteText(app, site) {
  const title = app?.title || site?.name || 'Heritage site';
  document.title = app?.pageTitle || title;
  for (const n of document.querySelectorAll('.eyebrow')) n.textContent = app?.eyebrow || '';
  for (const n of document.querySelectorAll('.title h1, .loader-title')) n.textContent = title;
  const sub = $('.loader-sub');
  if (sub) sub.textContent = app?.subtitle || '';
  $('#scene')?.setAttribute('aria-label', `3D view of ${title}. Drag to turn, pinch to zoom, tap to inspect, double-tap to look closer.`);
}

// The period buttons for this site: [{ id, label, caption }]. One period shows no switch.
export function setModes(modes) {
  const group = $('.modes');
  group.replaceChildren();
  for (const k of Object.keys(MODE_CAPTIONS)) delete MODE_CAPTIONS[k];
  for (const m of modes) {
    MODE_CAPTIONS[m.id] = m.caption || '';
    group.append(el('button', { type: 'button', role: 'radio', 'data-mode': m.id, 'aria-checked': 'false', text: m.label || m.id }));
  }
  group.hidden = modes.length < 2;
}

// The site chooser in the header: picking another site reloads the page on it.
export function bindSitePicker(sites, currentId) {
  const pick = $('#site-pick');
  if (!pick) return;
  pick.replaceChildren();
  for (const s of sites) {
    const o = el('option', { value: s.id, text: s.name || s.id });
    if (s.id === currentId) o.selected = true;
    pick.append(o);
  }
  pick.append(el('option', { value: '', text: 'Back to Full Glory' }));
  pick.hidden = false;
  pick.addEventListener('change', () => {
    if (!pick.value) { location.assign('./'); return; }
    const u = new URL(location.href);
    u.searchParams.set('site', pick.value);
    for (const key of ['cam','time','view','note']) u.searchParams.delete(key);
    u.hash = '';
    location.href = u.href;
  });
}

export function bindModes(onChange) {
  const buttons = [...document.querySelectorAll('.modes [data-mode]')];
  const set = (mode) => {
    for (const b of buttons) b.setAttribute('aria-checked', String(b.dataset.mode === mode));
    $('#mode-caption').textContent = MODE_CAPTIONS[mode] || '';
  };
  for (const b of buttons) {
    b.addEventListener('click', () => {
      set(b.dataset.mode);
      onChange(b.dataset.mode);
    });
  }
  // Arrow keys move within the radio group.
  $('.modes').addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const i = buttons.findIndex((b) => b.getAttribute('aria-checked') === 'true');
    const next = buttons[(i + (e.key === 'ArrowRight' ? 1 : buttons.length - 1)) % buttons.length];
    next.focus();
    next.click();
    e.preventDefault();
  });
  return { set };
}

// ---------- evidence lens + legend ----------
// With the lens on, the legend is one compact row of chips. Tapping a chip shows that level's
// meaning in a short note under the row; tapping it again (or another chip) hides or swaps it.
export function bindLens(levels, onChange) {
  const btn = $('#lens');
  const legend = $('#legend');
  const list = $('#legend-list');
  const note = $('#legend-note');
  const chips = [];
  let shown = null;

  function showMeaning(key) {
    shown = shown === key ? null : key;
    for (const c of chips) c.btn.setAttribute('aria-expanded', String(c.key === shown));
    const lvl = shown ? levels[shown] : null;
    note.hidden = !lvl;
    if (lvl) {
      note.replaceChildren(el('strong', { text: `${lvl.label || shown}: ` }), lvl.meaning || 'No description in the evidence file.');
    }
  }

  list.replaceChildren();
  for (const [key, lvl] of Object.entries(levels || {})) {
    const b = el('button', {
      type: 'button',
      class: 'legend-chip',
      'aria-expanded': 'false',
      'aria-controls': 'legend-note',
      style: { '--chip': lvl.color || '#888' },
    }, [el('i', { 'aria-hidden': 'true' }), document.createTextNode(lvl.label || key)]);
    b.addEventListener('click', () => showMeaning(key));
    chips.push({ key, btn: b });
    list.append(el('li', {}, b));
  }
  let on = false;
  const set = (v) => {
    on = v;
    btn.setAttribute('aria-pressed', String(on));
    legend.hidden = !on || !chips.length;
    if (!on && shown) showMeaning(shown); // collapse the note
  };
  btn.addEventListener('click', () => {
    set(!on);
    onChange(on);
  });
  return { set, get on() { return on; } };
}

// ---------- inspect card ----------
// canLook(id) says whether "Look closer" can fly to that element now (visible in this period, not
// in AR); onLook(id) does it.
export function createCard({ evidence, restorationElements, site, onClose, canLook, onLook }) {
  const card = $('#card');
  const lookBtn = $('#card-look');
  const levels = legendFor(evidence);
  const byId = new Map((evidence?.elements || []).map((e) => [e.id, e]));
  let openId = null;

  $('#card-close').addEventListener('click', () => close());
  lookBtn?.addEventListener('click', () => {
    if (openId && canLook?.(openId)) onLook?.(openId);
  });
  function refreshLook() {
    if (lookBtn) lookBtn.hidden = !openId || !canLook?.(openId);
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && openId) close();
  });

  function entryFor(id) {
    if (byId.has(id)) return byId.get(id);
    const el2 = restorationElements?.find((e) => e.id === id);
    if (id === 'scan') {
      return {
        id: 'scan',
        title: 'Scanned stone',
        confidence: 'scanned',
        summary: 'This is the monument as it survives today, captured by drone photogrammetry.',
        caveat: evidence ? '' : 'The evidence file did not load, so no further detail is available.',
        sources: site?.source?.url ? [{ label: `${authorName(site.source.author)}, ${site.source.license}`, url: site.source.url }] : [],
      };
    }
    // No entry: say so plainly rather than show nothing or guess a confidence level.
    return {
      id,
      missing: true,
      title: el2?.label || id,
      confidence: null,
      summary: evidence
        ? `The evidence file has no entry for this part of the restoration (id "${id}"), so its sources and confidence cannot be shown. Treat it as unsourced.`
        : 'The evidence file did not load, so the sources and confidence for this part cannot be shown.',
      caveat: '',
      sources: [],
    };
  }

  // Optional extras on group entries (people, animals). Not in SPEC, so read defensively:
  // count (number or text) and assumptions (text or list of texts).
  function factsFor(e) {
    const out = [];
    if (e.count != null && e.count !== '') out.push(['Number shown', String(e.count)]);
    const a = e.assumptions;
    const list = Array.isArray(a) ? a.filter((x) => typeof x === 'string' && x) : typeof a === 'string' && a ? [a] : [];
    return { rows: out, assumptions: list };
  }

  function open(id, detail) {
    const root = entryFor(id);
    const detailKey = resolveDetail(root, detail);
    const part = root.details?.[detailKey];
    const e = part ? { ...root, ...part, title: part.title + (detailKey !== detail ? ' · '+detail : ''),
      sources: part.sources || root.sources, assumptions: part.assumptions || [] } : root;
    openId = id;
    const lvl = e.missing
      ? { label: 'No evidence entry', color: '#9c8f7a' }
      : levels[reading(e)] || { label: e.confidence || 'Unknown', color: '#9c8f7a' };

    const chip = $('#card-chip');
    chip.replaceChildren(el('i', { 'aria-hidden': 'true' }), document.createTextNode(lvl.label || e.confidence));
    chip.style.setProperty('--chip', lvl.color || '#9c8f7a');
    card.style.setProperty('--card-accent', lvl.color || 'var(--ochre)');
    card.classList.toggle('missing', !!e.missing);

    $('#card-title').textContent = e.title || id;
    $('#card-summary').textContent = e.summary || '';
    $('#card-summary').hidden = !e.summary;

    // A close-up may have no property breakdown of its own. Identify any
    // parent information explicitly so a screen never inherits a temple's claims.
    const panel = $('#card-properties');
    const parentOnly = part && !part.properties;
    const rows = (parentOnly ? root : e).properties;
    const listNode = panel.querySelector('dl');
    panel.open = false;
    panel.hidden = !Array.isArray(rows) || !rows.length;
    listNode.replaceChildren();
    if (!panel.hidden) {
      const labels = { observed:'Observed', documented:'Documented', inferred:'Inferred',
        designed:'Design choice', disputed:'Disputed' };
      const uncertain = rows.some(row => row.basis === 'disputed');
      const heading = parentOnly ? 'Evidence for ' + root.title : 'How we know';
      panel.querySelector('summary').textContent = heading + (uncertain ? ' · Some details disputed' : '');
      for (const row of rows) {
        listNode.append(el('dt', {}, [el('strong', {text: row.label}),
          el('span', {text: labels[row.basis] || 'Unclassified'})]),
          el('dd', {}, [el('span', {text: row.value}),
            row.reason && el('p', {text: row.reason}),
            row.alternative && el('p', {}, [el('strong', {text: 'Another reading '}),row.alternative]),
            el('small', {text: row.source})]));
      }
    }

    const facts = $('#card-facts');
    facts.replaceChildren();
    const f = factsFor(e);
    for (const [k, v] of f.rows) facts.append(el('p', { class: 'fact' }, [el('span', { class: 'label', text: k }), el('span', { text: v })]));
    if (f.assumptions.length) {
      facts.append(el('p', { class: 'label', text: f.assumptions.length > 1 ? 'Assumptions' : 'Assumption' }));
      facts.append(el('ul', { class: 'assumptions' }, f.assumptions.map((t) => el('li', { text: t }))));
    }
    facts.hidden = !facts.children.length;

    $('#card-caveat').textContent = e.caveat || '';
    $('#card-caveat-wrap').hidden = !e.caveat;

    const levelNote = $('#card-level');
    levelNote.replaceChildren();
    if (!e.missing && lvl.meaning) {
      levelNote.append(el('p', { class: 'label', text: `What "${lvl.label}" means` }), el('p', { text: lvl.meaning }));
    }
    levelNote.hidden = !levelNote.children.length;

    const sources = $('#card-sources');
    sources.replaceChildren();
    // Full-size vector studies open independently, so phone users can zoom
    // without losing the current camera, period or source card.
    const plates = [];
    if (id==='rebuilt-platform' || id==='stair-procession')
      plates.push(['REGISTRATION','Compare the scan and model sections']);
    if (['timber-pavilion','arena-enclosure','captains','rebuilt-platform'].includes(id))
      plates.push(['COURT_A','Plan A · Hall on the summit'],['COURT_B','Plan B · Hall location open']);
    if (['timber-pavilion','cloth-hangings','elephant-pillars'].includes(id))
      plates.push(['SECTION','Section · How the hall is supported']);
    if (plates.length) {
      sources.append(el('p',{class:'label',text:'Reconstruction studies'}));
      for (const [file,label] of plates) sources.append(el('a',{
        class:'study-link',href:'./docs/HAMPI_'+file+'.svg'+(window.HAMPI_VERSION_QUERY||''),
        target:'_blank',rel:'noopener noreferrer',text:label+' ↗'
      }));
    }
    const list = Array.isArray(e.sources) ? e.sources : [];
    if (list.length) sources.append(el('p', { class: 'label', text: list.length > 1 ? 'Sources' : 'Source' }));
    for (const s of list) {
      const href = safeUrl(s.url);
      const cite = el('p', { class: 'cite' });
      if (href) cite.append(el('a', { href, target: '_blank', rel: 'noopener noreferrer', text: s.label || 'Source' }));
      else cite.textContent = s.label || '';
      const credit = [s.author,s.date,s.licence].filter(Boolean).join(' · ');
      sources.append(el('div', { class: 'source' }, [
        s.quote ? el('blockquote', { text: s.quote }) : null,
        s.note ? el('p', { text: s.note }) : null, cite,
        credit ? el('small', { text: credit }) : null,
      ]));
    }

    card.hidden = false;
    card.querySelector('.card-body').scrollTop = 0;
    refreshLook();
  }

  function close() {
    if (!openId) return;
    openId = null;
    card.hidden = true;
    refreshLook();
    onClose?.();
  }

  // Screen width the card covers on the right when it sits beside the view (wide screens), in
  // CSS px; 0 when it is a bottom sheet or closed. offsetLeft ignores the slide-in transform.
  function coverRight() {
    if (!openId || !window.matchMedia('(min-width: 900px)').matches) return 0;
    return Math.max(0, window.innerWidth - card.offsetLeft);
  }

  return { open, close, refreshLook, coverRight, get openId() { return openId; } };
}

// ---------- quick views menu ----------
// views: [{ key, label }]. onChoose(key). setState(key, 'ok' | 'hidden') disables views whose
// elements are not shown in the current period, with a one-line note saying so.
export function bindViews(views, onChoose) {
  const btn = $('#views-btn');
  const menu = $('#views-menu');
  const list = $('#views-list');
  const note = $('#views-note');
  const items = new Map();
  const route = $('#route');
  let current = views[0]?.key;
  function stops() { return views.filter(v => items.get(v.key)?.getAttribute('aria-disabled') === 'false'); }
  function paint() {
    const available = stops();
    route.hidden = available.length < 2;
    if (!available.some(v => v.key === current)) current = available[0]?.key;
    const i = available.findIndex(v => v.key === current);
    if (i < 0) return;
    $('#stop small').textContent = 'View  ' + String(i+1).padStart(2,'0') + '  /  ' + String(available.length).padStart(2,'0');
    $('#stop strong').textContent = available[i].label;
    for (const [k,b] of items) b.setAttribute('aria-current',String(k === current));
  }
  for (const [id,d] of [['#prev',-1],['#next',1]]) $(id).onclick = () => {
    const a = stops();
    const next = a[(a.findIndex(v=>v.key === current)+d+a.length)%a.length];
    items.get(next?.key)?.click();
  };
  $('#stop').onclick = () => btn.click();
  $('#reset-view').addEventListener('click',()=>{current=views[0]?.key;paint();});
  list.replaceChildren();
  for (const v of views) {
    const b = el('button', { type: 'button', role: 'menuitem', class: 'views-item', 'data-view': v.key, text: v.label });
    b.addEventListener('click', () => {
      if (b.getAttribute('aria-disabled') === 'true') return;
      set(false);
      current = v.key; paint();
      onChoose(v.key);
    });
    items.set(v.key, b);
    list.append(b);
  }
  let open = false;
  function set(v) {
    open = v;
    menu.hidden = !open;
    btn.setAttribute('aria-expanded', String(open));
  }
  btn.addEventListener('click', () => {
    set(!open);
    if (open) list.querySelector('[aria-disabled="false"]')?.focus({ preventScroll: true });
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && open) { set(false); btn.focus(); }
  });
  // Any press outside the menu closes it (including on the 3D view).
  document.addEventListener('pointerdown', (e) => {
    if (open && e.target instanceof Node && !menu.contains(e.target) && !btn.contains(e.target)) set(false);
  }, true);

  function setState(key, state) {
    const b = items.get(key);
    if (!b) return;
    const off = state === 'hidden';
    b.setAttribute('aria-disabled', String(off));
    paint();
    b.title = off ? 'Not shown in this period' : '';
    note.hidden = ![...items.values()].some((x) => x.getAttribute('aria-disabled') === 'true');
  }
  for (const k of items.keys()) setState(k, 'ok');
  return { get current(){return current;}, restore(key){current=key;paint();}, setState, choose: key => items.get(key)?.click(), close: () => set(false), get open() { return open; } };
}

// ---------- credits / AR note ----------
export function authorName(author) {
  return String(author || 'Perspectiv').split(' (')[0].trim();
}

const ODBL_URL = 'https://opendatacommons.org/licenses/odbl/';

export function setCredits(site, app) {
  const credits = $('#credit-geo');
  document.addEventListener('pointerdown', (e) => {
    if (credits.open && !credits.contains(e.target)) credits.open = false;
  });
  document.addEventListener('keydown', (e) => {
    if (credits.open && e.key === 'Escape') {
      credits.open = false;
      credits.querySelector('summary').focus();
    }
  });
  const src = site?.source || {};
  const span = $('#credit-scan');
  span.replaceChildren();
  span.append(`Scan: ${authorName(src.author)}, ${src.license || 'CC BY 4.0'}`);
  const href = safeUrl(src.url);
  if (href) {
    span.append(' · ');
    span.append(el('a', { href, target: '_blank', rel: 'noopener noreferrer', text: 'source' }));
  }

  // Scale and north: one short line (expandable) so it does not eat the 3D view on a phone.
  // The expanded wording is site.scaleNote verbatim.
  const note = $('#credit-geo-note');
  if (note) {
    note.replaceChildren(`${site?.scaleNote || 'Scale and north have not been checked for this site.'} `);
    note.append('Regional relief uses modern ',
        el('a', {href:'https://registry.opendata.aws/terrain-tiles/',target:'_blank',rel:'noopener noreferrer',text:'Mapzen Terrain Tiles'}),
        ' (SRTM terrain data courtesy of the U.S. Geological Survey). Slopes are blended into the court. Planting is illustrative. ');
    const map = app?.mapLink;
    const mapHref = map && safeUrl(map.url);
    if (mapHref) {
      note.append(
        el('a', { href: mapHref, target: '_blank', rel: 'noopener noreferrer', text: map.label || 'OpenStreetMap' }),
        ' · ',
        el('a', { href: ODBL_URL, target: '_blank', rel: 'noopener noreferrer', text: 'ODbL' }),
      );
    }
  }
}

// ---------- debug line (?debug) ----------
export function debugLine() {
  const p = $('#debug');
  if (!p) return null;
  p.hidden = false;
  return (text) => { p.textContent = text; };
}

export function setArAvailability(supported) {
  $('#ar-enter').hidden = !supported;
  const note = $('#ar-note');
  note.hidden = supported;
  if (!supported) note.textContent = 'AR needs Chrome on an ARCore Android phone over HTTPS.';
}

// Height of UI covering the top and bottom of the screen, for camera framing.
export function measureInsets() {
  if (document.body.classList.contains('clean')) return { top: 0, bottom: 0 };
  const top = document.querySelector('.top')?.getBoundingClientRect();
  const dock = $('#dock')?.getBoundingClientRect();
  // Ignore the legend: it comes and goes and should not move the camera.
  const legend = $('#legend');
  const legendH = legend && !legend.hidden ? legend.getBoundingClientRect().height + 12 : 0;
  return {
    top: top ? Math.max(0, top.bottom) : 0,
    bottom: dock ? Math.max(0, window.innerHeight - dock.top - legendH) : 0,
  };
}

// Browsers without WebGL can read the same field notes with fixed renders.
export function stillGuide(app, site, evidence, base) {
  const card = createCard({site, evidence});
  document.body.classList.add('stills');
  const hint = $('#hint');
  hint.textContent = 'Field guide · Use the arrows to explore';
  const seen = new Set(app.modes.map(m => m.id));
  let mode = seen.has(location.hash.slice(1)) ? location.hash.slice(1) : 'glory';
  let entries, index;
  setModes(app.modes);
  const modes = bindModes(select);
  const picker=document.createElement('select');
  picker.id='note-picker';
  picker.setAttribute('aria-label','Browse field notes');
  $('#route').before(picker);
  picker.onchange=()=>show(Number(picker.value));
  function show(i) {
    card.close();
    index = (i + entries.length) % entries.length;
    picker.value=String(index);
    const item=entries[index];
    $('#stop small').textContent = 'Field notes   ' + (index+1) + ' / ' + entries.length;
    const url = new URL(location.href);
    url.hash = mode;
    url.searchParams.set('view',item.key);
    url.searchParams.set('note',item.id);
    history.replaceState(null, '', url);
    archiveView(base,item.key,()=>card.close());
    const study=['royal','pushkarni','hundred','mirror','parrot'].includes(item.key);
    document.body.classList.toggle('model-study',study);
    document.body.style.backgroundImage = 'url("' + base + item.still + '.webp'+(window.HAMPI_VERSION_QUERY||'')+'")';
    $('#stop strong').textContent = item.title;
    $('#mode-caption').textContent = (study ? 'Model study · ' : '') + item.summary;
  }
  function select(m) {
    mode = m;
    modes.set(mode);
    const records=evidence.elements.filter(e=>e.modes.includes(mode)&&e.id!=='inscriptions');
    entries=[];
    function add(key,source,still,title,caption){
      const [id,detail]=source.split('/');
      const root=records.find(e=>e.id===id);
      if(!root)return;
      const record=root.details?.[detail] || root;
      entries.push({key,id,detail,still,title:title||record.title,summary:caption||record.summary});
    }
    if(mode==='today')add('today','scan','today');
    else {
      if(mode==='festival')add('festival','arena-enclosure','festival','Festival night','Follow the arena from the first dance to the arrival of the elephants.');
      for(const v of app.quickViews){
        if(v.liveOnly || (v.period||'glory')!==mode)continue;
        add(v.key,v.source,v.key==='site'?mode:v.key,v.label,v.caption);
      }
      // All screen codes are from the source register, looking west from
      // the doorway. Use separate frames even for geometric screens.
      const temple=records.find(e=>e.id==='main-temple');
      if(temple){
        for(const side of ['R','L'])for(let i=2;i<=10;i++){
          const code=side+i;
          add(code,'main-temple/'+code,code);
        }
        for(const key of ['north','south','wall'])add(key,'main-temple/'+key,key);
        add('tank','tank','tank');
      }
      const context=mode==='festival'?{
        'festival-torches':'festival',wrestlers:'performances','elephant-pillars':'festival',
        'timber-pavilion':'festival','stair-procession':'festival','rebuilt-platform':'festival',
        'velvet-scaffolds':'horse-circuits',guard:'cars',captains:'horse-circuits'
      }:{'cloth-hangings':'hall','cloth-shrine-room':'dais','velvet-scaffolds':'veranda',
        guard:'west',brahmans:'offering','other-buildings':'gatewalk',trees:'pillar','arcade-floor':'arcade',landscape:'glory'};
      for(const e of records){
        if(entries.some(v=>v.id===e.id&&!v.detail))continue;
        add(e.id,e.id,context[e.id]||mode,e.title,'Context view · '+e.summary);
      }
    }
    picker.replaceChildren(...entries.map((item,i)=>new Option((i+1)+' · '+item.title,i)));
    const params=new URLSearchParams(location.search);
    const view=params.get('view');
    let start=entries.findIndex(e=>e.key===view);
    if(start<0)start=entries.findIndex(e=>e.id===params.get('note'));
    show(Math.max(0,start));
  }
  $('#route').hidden = false;
  $('#stop').setAttribute('aria-label','Read sources');
  $('#prev').onclick = () => show(index-1);
  $('#next').onclick = () => show(index+1);
  $('#stop').onclick = () => card.open(entries[index].id,entries[index].detail);
  $('#lens').textContent = 'Read sources';
  $('#lens').removeAttribute('aria-pressed');
  $('#lens').onclick = $('#stop').onclick;
  select(mode);
  loader.done();
}

// Use a fixed render for each pairing so the historical view cannot be
// mistaken for a registered overlay when the visitor orbits the model.
const plates={
  gate:['gate-c1855-tripe','East gateway','Linnaeus Tripe · c. 1855 · Getty 84.XM.632.11 · CC0','Count the tiers above the passage. The earlier exterior view records the outline better than the finish.'],
  pillar:['lamp-pillar-1854-tripe','Lamp pillar','Linnaeus Tripe · 1854 · Getty 84.XM.632.2 · CC0','Compare the shaft and capital. The photograph and survey leave the precise location uncertain.'],
  rear:['tower-c1870-kitlv-92157','The lost tower','Unknown photographer · c. 1870 · Leiden University Library, KITLV 92157 · Public domain','Compare the projecting courses and the attached shrine. The viewpoint is approximate. The identification, hidden faces and colour remain uncertain.']
};
export function archiveView(base,key,beforeOpen){
  const button=$('#archive-open');
  const pair=base.includes('belur-chennakeshava') && plates[key==='tower'?'rear':key];
  button.hidden=!pair;
  if(!pair)return;
  button.onclick=()=>{
    beforeOpen?.();
    const [file,title,credit,text]=pair;
    $('#archive-title').textContent=title;
    $('#archive-text').textContent=text;
    $('#archive-credit').textContent=credit;
    const photo=$('#archive-photo'), render=$('#archive-render');
    photo.alt=title+' in the historical photograph';
    photo.src=base+'sources/'+file+'.jpg';
    render.alt=title+' in the proposed reconstruction';
    render.src=base+(key==='tower'?'rear':key)+'.webp'+(window.HAMPI_VERSION_QUERY||'');
    $('#archive').showModal();
  };
}
