// Keep Defense: records.js
// The Records screen: lifetime stats, achievements and the scoreboard.

function renderAch(tab = 'ach') {
  const fmt = n => n.toLocaleString('en-US');
  document.querySelectorAll('[data-rt]').forEach(b => b.classList.toggle('on', b.dataset.rt === tab));
  if (tab === 'ach') {
    $('achSub').textContent =
      `${ACHS.size} of ${ACH.length} achievements unlocked. Your lifetime record on this computer:`;
    $('recBody').innerHTML = `<div class="stats">${[
      ['Raiders slain', ST.kills],
      ['Raiders flung', ST.flung],
      ['Nights survived', ST.nights],
      ['Best night', ST.best],
      ['Bosses slain', ST.bosses],
      ['Spells cast', ST.spells],
      ['Gold earned', ST.gold],
      ['Fires put out', ST.doused],
      ['Games played', ST.games],
    ]
      .map(([l, v]) => `<div class="st"><b>${fmt(v)}</b><span>${l}</span></div>`)
      .join('')}</div>
  <div class="ach">${ACH.map(a => `<div class="a${ACHS.has(a[0]) ? ' on' : ''}"><b>${a[1]}</b><span>${a[2]}</span></div>`).join('')}</div>`;
  } else {
    const sc = store.get('scores', []);
    $('achSub').textContent =
      'Your ten best runs. Score: 10 per raider slain, 100 per night, 500 per boss; ×0.75 on Easy, ×1.5 on Hard.';
    $('recBody').innerHTML = sc.length
      ? `<table class="sb"><thead><tr><th>#</th><th class="num">Score</th><th class="num">Nights</th><th class="num">Slain</th><th>Mode</th><th>Keep</th><th>Ending</th><th>Date</th></tr></thead><tbody>${sc.map((e, i) => `<tr class="${i ? '' : 'top'}"><td>${i + 1}</td><td class="num">${fmt(+e.s || 0)}</td><td class="num">${+e.n || 0}</td><td class="num">${fmt(+e.k || 0)}</td><td>${(DIFF[e.d] || DIFF.normal).name}${e.e ? ' · Endless' : ''}</td><td>${String(e.st || '').replace(/[<>&"]/g, '')}</td><td>${e.v ? 'Victory' : 'Fell'}</td><td>${String(e.dt || '').replace(/[<>&"]/g, '')}</td></tr>`).join('')}</tbody></table>`
      : '<p class="lead">No runs recorded yet. Fall or triumph, and your run is written here.</p>';
  }
}
document.querySelectorAll('[data-rt]').forEach(b => (b.onclick = () => renderAch(b.dataset.rt)));
$('bAch').onclick = () => {
  renderAch();
  backTo = 'pMenu';
  show('pAch');
};
