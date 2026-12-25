(() => {
  'use strict';
  const people = JSON.parse(document.getElementById('gene-data').textContent);
  const byId = new Map(people.map(person => [person.id, person]));
  const $ = id => document.getElementById(id);
  const cards = [...document.querySelectorAll('.gene-person')];
  let branch = 'all';
  const search = $('gene-search');
  const filter = () => {
    const query = search.value.toLowerCase().trim().replaceAll('ё', 'е');
    let visible = 0;
    cards.forEach(card => {
      card.hidden = (branch !== 'all' && card.dataset.branch !== branch) || !card.dataset.name.toLowerCase().replaceAll('ё', 'е').includes(query);
      if (!card.hidden) visible++;
    });
    $('gene-empty').hidden = visible !== 0;
  };
  $('gene-search-label').hidden = false;
  $('gene-filters').hidden = false;
  search.addEventListener('input', filter);
  const filters = [...document.querySelectorAll('[data-branch][aria-pressed]')];
  filters.forEach(button => button.addEventListener('click', () => {
    branch = button.dataset.branch;
    filters.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
    filter();
  }));
  function openPerson(id) {
    const person = $('person-' + id);
    if (!person) return;
    search.value = ''; branch = 'all';
    filters.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.branch === 'all')));
    filter(); person.open = true;
  }
  function onHash() {
    if (location.hash.startsWith('#person-')) openPerson(location.hash.slice(8));
  }
  window.addEventListener('hashchange', onHash);
  document.querySelectorAll('a[href^="#person-"]').forEach(a => a.addEventListener('click', () => openPerson(a.hash.slice(8))));
  onHash();
  if (!window.f3 || !window.d3) return;
  try {
    const data = people.map(person => ({id:person.id,data:{gender:person.gender,name:person.name,maiden:person.maiden_name ? "урожд. "+person.maiden_name : "",years:person.years || person.role,branch:person.branch,status:person.status || ''},rels:{parents:[...person.parents],children:[],spouses:[...(person.spouses || [])]}}));
    const graph = new Map(data.map(person => [person.id,person]));
    data.forEach(person => {
      person.rels.parents.forEach(pid => graph.get(pid).rels.children.push(person.id));
      person.rels.spouses.forEach(sid => { const spouse = graph.get(sid); if (spouse && !spouse.rels.spouses.includes(person.id)) spouse.rels.spouses.push(person.id); });
      if (person.rels.parents.length === 2) {
        const [p1,p2] = person.rels.parents.map(id=>graph.get(id));
        if (!p1.rels.spouses.includes(p2.id)) p1.rels.spouses.push(p2.id);
        if (!p2.rels.spouses.includes(p1.id)) p2.rels.spouses.push(p1.id);
      }
    });
    const chartEl = $('FamilyChart');
    chartEl.hidden = false;
    const chart = window.f3.createChart(chartEl,data).setCardXSpacing(240).setCardYSpacing(145).setAncestryDepth(4).setProgenyDepth(4).setShowSiblingsOfMain(true).setSingleParentEmptyCard(false).setTransitionTime(250);
    const card = chart.setCardHtml().setStyle('rect').setCardDim({w:220,h:92}).setCardDisplay([['name'],['maiden'],['years']]);
    const select = $('gene-focus');
    const panel = $('gene-selected');
    function focus(id) {
      const p=byId.get(id); if(!p) return;
      chart.updateMainId(id).updateTree({tree_position:'fit'});
      select.value=id;
      const info=document.createElement('div'); const strong=document.createElement('strong'); strong.textContent=p.name; const span=document.createElement('span');span.textContent=p.role+(p.years?' · '+p.years:'');info.append(strong); if(p.maiden_name){const maiden=document.createElement('span');maiden.className='gene-maiden';maiden.textContent='Девичья: '+p.maiden_name+(p.former_surnames?.length?' · ранее: '+p.former_surnames.join(', '):''); info.append(maiden,document.createElement('br'));} info.append(span);
      const a=document.createElement('a');a.textContent='Биография ↓';a.href='#person-'+p.id;a.addEventListener('click',()=>openPerson(p.id));panel.replaceChildren(info,a);panel.hidden=false;
    }
    card.setOnCardClick((event,datum)=>focus(datum.data.id));
    chart.updateMainId('yaroslav').updateTree({initial:true,tree_position:'fit'});
    focus('yaroslav');
    $('gene-controls').hidden=false; $('gene-chart-help').hidden=false; $('gene-fallback').hidden=true;
    select.addEventListener('change',()=>focus(select.value));
    $('gene-reset').addEventListener('click',()=>focus('yaroslav'));
    document.querySelectorAll('.gene-focus-person').forEach(button=>{
      button.hidden=false;button.addEventListener('click',()=>{focus(button.dataset.person);$('tree').scrollIntoView({behavior:'smooth'});});
    });
  } catch(error) {
    $('FamilyChart').hidden=true; $('gene-fallback').hidden=false;
    console.warn('Family tree visualization unavailable',error);
  }
})();
