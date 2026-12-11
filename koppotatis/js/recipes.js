// Receptboken. Lägg till fler recept genom att kopiera ett block nedan.
// cat: 'snacks' | 'tillbehor' | 'huvudratt'
// varieties: sorterna som passar bäst (id:n från js/varieties.js)
import { esc } from './common.js';
import { VAR } from './varieties.js';

export const CATS = { snacks: 'Snacks & pommes', tillbehor: 'Tillbehör', huvudratt: 'Huvudrätt' };

export const RECIPES = [
  {
    id: 'ugnspommes', title: 'Krispiga ugnspommes', cat: 'snacks', time: '45 min', servings: 4, potato: '1 kg stora potatisar',
    varieties: ['kingedward', 'asterix'],
    intro: 'Pommes utan frityr. Blötläggningen gör dem krispiga.',
    ingredients: ['1 kg stora potatisar', '2 msk rapsolja', '1 tsk flingsalt', '½ tsk paprikapulver (valfritt)'],
    steps: ['Sätt ugnen på 225 °C.', 'Skär potatisen i stavar, ca 1 cm tjocka. Skalet kan sitta kvar.', 'Lägg stavarna i kallt vatten i 20 minuter och torka dem riktigt torra med en handduk.', 'Vänd stavarna i olja och lägg ut dem i ett lager på en plåt med bakplåtspapper.', 'Baka i 30–35 minuter. Vänd efter halva tiden.', 'Salta direkt när de kommer ut.'],
  },
  {
    id: 'chips', title: 'Hemgjorda potatischips', cat: 'snacks', time: '40 min', servings: 4, potato: '500 g fasta potatisar',
    varieties: ['asterix', 'queenanne'],
    intro: 'Tunna skivor bakade i ugn. Använd gärna mandolin.',
    ingredients: ['500 g fasta potatisar', '1 msk olivolja', 'Flingsalt', 'Rosmarin eller dill (valfritt)'],
    steps: ['Sätt ugnen på 175 °C.', 'Skiva potatisen så tunt du kan, helst 1–2 mm.', 'Skölj skivorna i kallt vatten och torka dem helt torra.', 'Pensla eller vänd skivorna i lite olja och lägg ut dem i ett lager på bakplåtspapper.', 'Baka 20–30 minuter tills de är gyllene. Håll koll – tunna skivor blir klara fortare.', 'Salta och låt svalna på plåten så blir de krispiga.'],
  },
  {
    id: 'mos', title: 'Klassiskt potatismos', cat: 'tillbehor', time: '30 min', servings: 4, potato: '1 kg mjöliga potatisar',
    varieties: ['kingedward', 'asterix'],
    intro: 'Mjöliga potatisar ger det fluffigaste moset.',
    ingredients: ['1 kg mjöliga potatisar', '2 dl mjölk', '50 g smör', 'Salt', 'Vitpeppar', 'En nypa muskot'],
    steps: ['Skala och dela potatisen i bitar.', 'Koka i saltat vatten tills den är mjuk, ca 15–20 minuter.', 'Häll av vattnet och låt potatisen ånga av en minut.', 'Värm mjölken och smöret.', 'Mosa potatisen och rör ner mjölken lite i taget.', 'Smaka av med salt, vitpeppar och muskot.'],
  },
  {
    id: 'hasselback', title: 'Hasselbackspotatis', cat: 'tillbehor', time: '60 min', servings: 4, potato: '12 medelstora potatisar',
    varieties: ['asterix', 'kingedward'],
    intro: 'Lägg potatisen i en slev när du skär, så går kniven inte igenom.',
    ingredients: ['12 medelstora potatisar', '50 g smör', '2 msk ströbröd', 'Salt'],
    steps: ['Sätt ugnen på 225 °C.', 'Skala potatisen och skär tunna skåror tätt, nästan hela vägen ner.', 'Lägg potatisen i en smord form, pensla med smält smör och salta.', 'Baka i ca 30 minuter.', 'Pensla igen, strö över ströbröd och baka 20–25 minuter till.'],
  },
  {
    id: 'gratang', title: 'Krämig potatisgratäng', cat: 'tillbehor', time: '75 min', servings: 6, potato: '1,2 kg fasta potatisar',
    varieties: ['queenanne', 'rocket'],
    intro: 'Passar till det mesta och går bra att värma dagen efter.',
    ingredients: ['1,2 kg fasta potatisar', '3 dl grädde', '2 dl mjölk', '2 vitlöksklyftor', '1 tsk salt', 'Svartpeppar', '1 dl riven ost'],
    steps: ['Sätt ugnen på 200 °C.', 'Skala och skiva potatisen tunt.', 'Värm grädde, mjölk, pressad vitlök, salt och peppar.', 'Varva potatisen i en smord form och häll över gräddblandningen.', 'Strö över osten och baka i ca 50–60 minuter tills potatisen är mjuk.'],
  },
  {
    id: 'raggmunk', title: 'Raggmunk med fläsk', cat: 'huvudratt', time: '40 min', servings: 4, potato: '1 kg potatis',
    varieties: ['kingedward', 'asterix'],
    intro: 'Riven rå potatis stekt krispig. Serveras med stekt fläsk och lingon.',
    ingredients: ['1 kg potatis', '3 ägg', '3 dl mjölk', '2 dl vetemjöl', '1 tsk salt', 'Smör till stekning', 'Stekt fläsk och lingon till servering'],
    steps: ['Vispa ihop ägg, mjölk, mjöl och salt till en smet.', 'Skala och riv potatisen grovt. Krama ur vätskan.', 'Blanda potatisen med smeten.', 'Stek tunna kakor i rikligt med smör, några minuter per sida, tills de är gyllene och krispiga.', 'Servera med stekt fläsk och lingon.'],
  },
  {
    id: 'potatissallad', title: 'Potatissallad med dill och senap', cat: 'tillbehor', time: '30 min', servings: 4, potato: '800 g fasta potatisar',
    varieties: ['rocket', 'queenanne'],
    intro: 'Fasta potatisar håller formen. Blanda medan potatisen är ljummen så tar den åt sig smaken.',
    ingredients: ['800 g fasta potatisar', '1 rödlök', '1 knippe dill', '2 msk grovkornig senap', '1 msk vitvinsvinäger', '4 msk rapsolja', 'Salt och svartpeppar'],
    steps: ['Koka potatisen med skal i saltat vatten tills den är mjuk, ca 15–20 minuter.', 'Vispa ihop senap, vinäger och olja. Smaka av med salt och peppar.', 'Skiva rödlöken tunt och hacka dillen.', 'Dela potatisen i bitar medan den är ljummen.', 'Vänd ner dressing, lök och dill. Servera ljummen eller kall.'],
  },
];

export const byId = (id) => RECIPES.find((r) => r.id === id);

// "King Edward, Asterix" som små märken
export function varietyChips(r, label = true) {
  const v = (r.varieties || []).filter((id) => VAR[id]);
  if (!v.length) return '';
  return `<div class="var-chips small">${label ? '<span class="muted">Passar bäst:</span>' : ''}${v.map((id) => `<span class="var-chip">${esc(VAR[id].name)}</span>`).join('')}</div>`;
}

export function recipeArt(r, base = '') {
  const bg = { snacks: '#E7C77D', tillbehor: '#D6C4A0', huvudratt: '#C99B7A' }[r.cat] || '#DCCBA2';
  return `<div class="art" style="background:${bg}"><img src="${base}img/logo-O.webp" alt="" width="80" height="84"></div>`;
}

// Fyller en <dialog> med ett recept
export function showRecipe(dlg, r, extraHtml = '') {
  dlg.innerHTML = `<div class="dlg-body">
    <div class="row" style="justify-content:space-between;align-items:flex-start">
      <div class="stack" style="gap:4px"><span class="kicker">${esc(CATS[r.cat])}</span><h2 style="font-size:30px">${esc(r.title)}</h2></div>
      <button class="icon-btn" data-close aria-label="Stäng">×</button>
    </div>
    <p>${esc(r.intro)}</p>
    ${varietyChips(r)}
    <div class="row small"><span class="badge">${esc(r.time)}</span><span class="badge">${r.servings} portioner</span><span class="badge">${esc(r.potato)}</span></div>
    <h3>Du behöver</h3><ul style="margin:0;padding-left:20px">${r.ingredients.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>
    <h3>Gör så här</h3><ol style="margin:0;padding-left:22px;display:flex;flex-direction:column;gap:6px">${r.steps.map((i) => `<li>${esc(i)}</li>`).join('')}</ol>
    ${extraHtml}
  </div>`;
  dlg.querySelector('[data-close]').onclick = () => dlg.close();
  dlg.showModal();
}
