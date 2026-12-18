// Derive a viewer label without changing the source register or counting
// repetitions of a source as independent evidence.
const mixed = {
  label: 'Mixed',
  color: '#ca94ed',
  meaning: 'A source supports the feature. Its form, location or interpretation includes a model choice or an unresolved question. Open How we know for the breakdown.'
};
export function reading(record) {
  if (record?.confidence !== 'evidenced') return record?.confidence;
  return record.properties?.some(p => ['inferred','disputed','designed'].includes(p.basis))
    ? 'mixed' : 'evidenced';
}
export function legendFor(evidence) {
  const levels = evidence?.confidenceLevels || {};
  return evidence?.elements?.some(e => reading(e)==='mixed' ||
    Object.values(e.details || {}).some(d=>reading(d)==='mixed')) ? {...levels,mixed} : levels;
}

// A location identifies the model slot. A shared record describes its evidence.
export function detailKey(root, code) {
  if (!code || !root?.details) return null;
  if (Object.hasOwn(root.details,code)) return code;
  if (root.id !== 'main-temple') return null;
  if (/^W(?:[1-9]|[1-7][0-9]|80)$/.test(code)) return 'wall';
  if (/^[RL](?:[1-9]|10)[ab]$/.test(code)) return 'bracket';
  return null;
}
export function hitDetail(object, instance) {
  for(let node=object;node;node=node.parent){
    const code=node.userData.details?.[instance] ?? node.userData.detail;
    if(code) return code;
  }
}
