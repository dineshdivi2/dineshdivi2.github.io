// The field guide needs no renderer, model download or external modules.
import * as ui from './app/ui.js';
import { ambience } from './app/ambience.js';

async function read(path) {
  const response = await fetch(path, {cache:'no-cache'});
  if (!response.ok) throw new Error(path + ' ' + response.status);
  return response.json();
}
const catalog = await read('sites/index.json');
const wanted = new URLSearchParams(location.search).get('site');
const id = catalog.sites.find(s => s.id === wanted)?.id ?? catalog.default;
const base = 'sites/' + id + '/';
const [site, app] = await Promise.all(['site.json','app.json'].map(file => read(base + file)));
ui.applySiteText(app, site);
ui.bindSitePicker(catalog.sites, id);
ui.setCredits(site, app);
const evidence = await read(base + (app.evidence || 'evidence.json'));
ui.stillGuide(app, site, evidence, base);
ambience();
