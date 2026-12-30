/* Banarkivet på nedladdningssidan: sök bland alla banor och se en liten karta över dem.

   Banorna som hämtas i programmet läses ur lander.json i golfsimulator-releases, så nya och rättade banor kommer med
   av sig själva. De som följer med installationsfilen står i foljer-med.json. Bilderna är programmets egna och ligger
   för sig i grenen banbilder, ritade av tests/bilder_alla.gd. Hålens lägen kommer från mobilsidans kartor, r/banor, vars
   format står i tools/courses/maps.py i kodrepot. En bana utan bild får en enklare karta, ritad ur samma fil. */
(() => {
  const ARCHIVE = "https://raw.githubusercontent.com/stekbring/golfsimulator-releases/main/banor2/lander.json";
  const PICTURES = "https://raw.githubusercontent.com/stekbring/stekbring.github.io/banbilder/";
  const FEW = 10, MORE = 30;
  const $ = id => document.getElementById(id);
  const plain = text => text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ø/g, "o").replace(/æ/g, "ae").replace(/ß/g, "ss");
  const whole = n => n.toLocaleString(region());
  const by = (a, b) => new Intl.Collator(lang).compare(a, b);

  // Länderna står på svenska i listorna. De som heter likadant på engelska är inte med.
  const ENGLISH = {
    "Amerikanska Jungfruöarna": "US Virgin Islands", Australien: "Australia", Belgien: "Belgium", Brasilien: "Brazil",
    Bulgarien: "Bulgaria", Cypern: "Cyprus", Danmark: "Denmark", "Dominikanska republiken": "Dominican Republic",
    Estland: "Estonia", Filippinerna: "Philippines", Frankrike: "France", "Franska Polynesien": "French Polynesia",
    "Förenade Arabemiraten": "United Arab Emirates", Indien: "India", Indonesien: "Indonesia", Irland: "Ireland",
    Island: "Iceland", Italien: "Italy", Kanada: "Canada", Kina: "China", Kroatien: "Croatia", Lettland: "Latvia",
    Litauen: "Lithuania", Luxemburg: "Luxembourg", Mexiko: "Mexico", Nederländerna: "Netherlands",
    Nordcypern: "Northern Cyprus", Nordkorea: "North Korea", Norge: "Norway", "Nya Kaledonien": "New Caledonia",
    "Nya Zeeland": "New Zealand", "Papua Nya Guinea": "Papua New Guinea", Polen: "Poland", Ryssland: "Russia",
    Schweiz: "Switzerland", Slovakien: "Slovakia", Slovenien: "Slovenia", Spanien: "Spain",
    Storbritannien: "United Kingdom", Sverige: "Sweden", Sydafrika: "South Africa", Sydkorea: "South Korea",
    Tjeckien: "Czechia", "Trinidad och Tobago": "Trinidad and Tobago", Turkiet: "Turkey", Tyskland: "Germany",
    Ungern: "Hungary", Österrike: "Austria",
  };
  const landName = one => say(one, ENGLISH[one] || one);

  let courses = [], found = [], shown = 0, loading, complete = false;

  function make(tag, text, className) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  // ---- Listan ----

  const course = ([name, lat, lon, par, length], country, club, more) => ({ name, lat, lon, par, length, country, club: club || "", date: 0, ...more });

  async function read(address) {
    const answer = await fetch(address, { cache: "no-cache" });
    if (!answer.ok) throw new Error(`${address}: svar ${answer.status}`);
    return answer.json();
  }

  async function load() {
    const [own, archive] = await Promise.allSettled([read("foljer-med.json"), read(ARCHIVE)]);
    const all = new Map();
    const add = one => {
      const key = `${one.name} ${one.lat.toFixed(3)} ${one.lon.toFixed(3)}`, old = all.get(key);
      if (!old) all.set(key, one);
      else if (one.date > old.date) all.set(key, { ...one, included: old.included, known: old.known });   // rättad i efterhand
    };
    if (own.value) for (const row of own.value) add(course(row, row[5], row[6], { included: true, known: row[7] === 1 }));
    if (archive.value) for (const file of archive.value) for (const part of file.parts) for (const row of part.courses) add(course(row, part.country, row[6], { size: row[5], date: row[7] || 0 }));
    for (const failed of [own, archive]) if (failed.reason) console.warn("Banarkivet:", failed.reason);
    courses = [...all.values()];
    if (!courses.length) throw new Error("inga banor");
    for (const one of courses) {
      one.words = " " + plain(`${one.name} ${one.club} ${one.country} ${ENGLISH[one.country] || ""}`).replace(/[^a-z0-9]+/g, " ") + " ";
      one.title = plain(one.name);
    }
    courses.sort((a, b) => !!b.known - !!a.known || by(a.name, b.name));
    complete = !!(own.value && archive.value);
    $("part").hidden = complete;
    showCountries();
  }

  /** Länderna i listan och siffrorna överst, på det valda språket. */
  function showCountries() {
    const countries = new Map(), select = $("country"), chosen = select.value;
    for (const one of courses) countries.set(one.country, (countries.get(one.country) || 0) + 1);
    select.replaceChildren(select.options[0], ...[...countries].sort((a, b) => by(landName(a[0]), landName(b[0])))
      .map(([name, n]) => Object.assign(make("option", `${landName(name)} (${whole(n)})`), { value: name })));
    select.value = chosen;
    if (!complete) return;
    $("n-all").textContent = whole(courses.length);
    $("n-countries").textContent = countries.size;
    $("n-sweden").textContent = whole(countries.get("Sverige") || 0);
  }

  /** Hämtar listan en gång, när man närmar sig den. */
  function start() {
    loading ??= load().then(search, error => {
      console.warn("Banarkivet:", error);
      $("found").textContent = say("Listan gick inte att hämta just nu. Ladda om sidan för att försöka igen.", "The list could not be loaded right now. Reload the page to try again.");
    });
  }

  function search() {
    if (!courses.length) return;
    const words = plain($("search").value).replace(/[^a-z0-9]+/g, " ").trim(), parts = words.split(" ").filter(Boolean), country = $("country").value;
    found = courses.filter(one => (!country || one.country === country) && parts.every(part => one.words.includes(part)));
    if (parts.length) {
      // Namn som börjar så går före, sedan ord som börjar så, sedan resten.
      const rank = one => one.title.startsWith(words) ? 0 : parts.every(part => one.words.includes(" " + part)) ? 1 : 2;
      found = found.map(one => [rank(one), one]).sort((a, b) => a[0] - b[0]).map(pair => pair[1]);
    }
    $("found").textContent = found.length ? `${whole(found.length)} ${say("av", "of")} ${whole(courses.length)} ${say("banor", "courses")}`
      : say("Ingen bana hittades. Prova en del av namnet eller ett annat land. Banor vars hål inte är ritade på OpenStreetMap finns inte med.",
        "No course found. Try part of the name or another country. Courses whose holes are not drawn on OpenStreetMap are not included.");
    shown = 0;
    $("courses").replaceChildren();
    more(FEW);
  }

  function more(count) {
    const next = found.slice(shown, shown + count).map(row);
    $("courses").append(...next);
    shown += next.length;
    $("more").hidden = shown >= found.length;
    return next[0];
  }

  function row(one) {
    const details = make("details", "", "fold course"), head = make("summary");
    head.append(make("span", one.name, "label"), make("span", landName(one.country), "land"), make("span", `Par ${one.par}`, "par"), make("span", `${whole(one.length)} m`, "length"));
    details.append(head);
    details.addEventListener("toggle", () => { if (details.open && details.children.length === 1) details.append(about(one)); });
    return details;
  }

  function about(one) {
    const box = make("div", "", "about"), picture = make("div", "", "map"), facts = make("dl");
    const fact = (name, value) => { const line = make("div"), dd = make("dd"); dd.append(value); line.append(make("dt", name), dd); facts.append(line); return line; };
    if (one.club && one.club !== one.name) fact(say("Klubb", "Club"), one.club);
    fact(say("Land", "Country"), landName(one.country));
    fact("Par", String(one.par));
    fact(say("Längd", "Length"), `${whole(one.length)} m`);
    const holes = fact(say("Hål", "Holes"), "18");
    fact(say("I programmet", "In the program"), one.included ? say("Följer med", "Included") : `${say("Hämtas gratis", "Free download")}, ${one.size < 1e6 ? whole(Math.max(1, Math.round(one.size / 1000))) + " kB" : (one.size / 1e6).toLocaleString(region(), { maximumFractionDigits: 1 }) + " MB"}`);
    const link = make("a", say("Visa på karta", "Show on map"));
    link.href = `https://www.openstreetmap.org/?mlat=${one.lat}&mlon=${one.lon}#map=15/${one.lat}/${one.lon}`;
    link.target = "_blank";
    link.rel = "noopener";
    fact(say("Plats", "Location"), link);
    const canvas = make("canvas");
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", say(`${one.name} ovanifrån med hålens nummer`, `${one.name} from above with hole numbers`));
    const open = make("button", "", "open");
    open.type = "button";
    open.setAttribute("aria-label", say(`Visa ${one.name} i stor bild`, `Show a large picture of ${one.name}`));
    open.append(canvas);
    picture.append(open);
    box.append(picture, facts);
    loadCard(one).then(card => { if (card) box.append(scorecard(card)); }).catch(error => console.warn("Scorekortet:", error));
    Promise.all([loadLand(one), loadPicture(one)]).then(([land, photo]) => {
      const greens = greensOf(land);
      if (greens.length === 9) holes.lastChild.textContent = say("9, spelas två varv", "9, played twice");
      drawCourse(canvas, land, greens, photo, canvas.clientWidth);
      open.addEventListener("click", () => showLarge(one, land, greens, photo));
      picture.append(make("small", photo ? "© OpenStreetMap contributors" : say("Förenklad karta. I programmet visas banan med riktig grafik.", "Simplified map. The program shows the course with real graphics.") + " © OpenStreetMap contributors"));
    }).catch(error => { console.warn("Kartan:", error); picture.remove(); holes.remove(); });
    return box;
  }

  // ---- Scorekortet ----

  const TEES = { Svart: ["#0b0f10", "Black"], Vit: ["#fff", "White"], Gul: ["#f3cf3f", "Yellow"], Blå: ["#4f8fdc", "Blue"], Röd: ["#d8483c", "Red"], Orange: ["#ee8b32", "Orange"], Grön: ["#4fa04c", "Green"] };

  /** Programmets egna längder, index, banvärde och slope, från tests/scorekort_alla.gd. Null när banan har rättats men inte scorekortet. */
  async function loadCard(one) {
    const name = numberOf(one).toString(16).padStart(8, "0"), row = (await read(`kort/${name.slice(0, 2)}.json`))[name];
    if (!row || row[0] < one.date) return null;
    const [, par, index, ownIndex, ownTees, tees, major] = row;
    return { par: [...par].map(Number), index, ownIndex, ownTees, major, tees: tees.map(([name, lengths, rating, slope, real]) => ({ name, lengths, rating, slope, real })) };
  }

  /** Som ett tryckt scorekort: första nio och sista nio bredvid varandra, med banvärde och slope sist. */
  function scorecard(card) {
    const box = make("section", "", card.tees.length > 3 ? "card many" : "card"), halves = make("div", "", "halves");
    const sum = (list, from, to) => list.slice(from, to).reduce((a, b) => a + b, 0);
    const tint = (cell, tee) => {   // kolumnen har teens färg
      if (tee) { cell.className = "tee"; cell.style.setProperty("--tee", (TEES[tee.name] || ["transparent"])[0]); }
      return cell;
    };
    const line = (tag, name, values, className) => {
      const tr = make("tr", "", className), th = make("th", name);
      th.scope = "row";
      tr.append(th, ...values.map((value, i) => tint(make(tag, value), card.tees[i])));
      return tr;
    };
    const half = from => {
      const table = make("table"), head = make("thead"), body = make("tbody"), foot = make("tfoot"), titles = make("tr");
      const column = (text, more) => { const th = make("th"); th.scope = "col"; if (more) th.append(more); th.append(text); titles.append(th); return th; };
      column(say("Hål", "Hole"));
      for (const tee of card.tees) {
        const [color, english] = TEES[tee.name] || ["transparent", tee.name], dot = make("i");
        dot.style.background = color;
        tint(column(say(tee.name, english), dot), tee);
      }
      column("Par");
      column("Index");
      head.append(titles);
      for (let i = from; i < from + 9; i++) body.append(line("td", String(i + 1), [...card.tees.map(tee => String(tee.lengths[i])), String(card.par[i]), String(card.index[i])]));
      const total = (name, a, b) => line("td", name, [...card.tees.map(tee => String(sum(tee.lengths, a, b))), String(sum(card.par, a, b)), ""]);
      foot.append(from ? total(say("In", "In"), 9, 18) : total(say("Ut", "Out"), 0, 9));
      if (from) {
        foot.append(total(say("Totalt", "Total"), 0, 18));
        foot.append(line("td", say("Banvärde", "Rating"), [...card.tees.map(tee => tee.rating.toLocaleString(region(), { minimumFractionDigits: 1 })), "", ""], "rating"));
        foot.append(line("td", "Slope", [...card.tees.map(tee => String(tee.slope)), "", ""], "rating"));
      }
      table.append(head, body, foot);
      table.setAttribute("aria-label", from ? say("Scorekort, hål 10 till 18", "Scorecard, holes 10 to 18") : say("Scorekort, hål 1 till 9", "Scorecard, holes 1 to 9"));
      return table;
    };
    halves.append(half(0), half(9));
    box.append(make("h4", say("Scorekort, meter", "Scorecard, metres")), halves, make("small", cardNote(card)));
    return box;
  }

  /** Var uppgifterna kommer ifrån, med samma rader som under kortet i programmet. */
  function cardNote(card) {
    const names = tees => tees.map(tee => say(tee.name, (TEES[tee.name] || [, tee.name])[1])).join("/");
    const rating = [say("banvärde", "rating"), "slope"], lines = [];
    const line = (title, parts) => lines.push(`${title}: ${parts.length > 1 ? parts.slice(0, -1).join(", ") + say(" och ", " and ") + parts.at(-1) : parts[0]}`);
    if (card.ownTees) {
      const guessed = card.tees.filter(tee => !tee.real);
      line(say("Från klubben", "From the club"), [say("längder", "lengths"), "par", "index", ...rating]);
      if (guessed.length) line(say("Uppskattat", "Estimated"), [say("banvärde och slope från ", "rating and slope from ") + names(guessed)]);
      return lines.join("\n");
    }
    const known = ["par", say("längden från ", "the length from ") + names(card.tees.slice(0, 1))], index = card.ownIndex ? ["index"] : [];
    if (card.major) line(say("Från tävlingen ", "From the tournament in ") + card.major, known);
    if (!card.major || index.length) line(say("Från kartan", "From the map"), [...(card.major ? [] : known), ...index]);
    line(say("Uppskattat", "Estimated"), [say("längden från ", "the length from ") + names(card.tees.slice(1)), ...(index.length ? [] : ["index"]), ...rating]);
    return lines.join("\n");
  }

  // ---- Stor bild ----

  /** Kartan så stor som skärmen tillåter. Klick, kryss och Esc stänger. */
  function showLarge(one, land, greens, photo) {
    const dialog = $("large"), canvas = $("large-map");
    $("large-name").textContent = one.name;
    $("large-facts").textContent = `Par ${one.par} · ${whole(one.length)} m`;
    dialog.showModal();
    document.documentElement.style.overflow = "hidden";
    const fit = () => {
      const room = $("large-room"), tall = shapeOf(land).tall;
      drawCourse(canvas, land, greens, photo, Math.floor(Math.min(room.clientWidth * (room.clientHeight > room.clientWidth ? 2 : 1), room.clientHeight / tall)));
      room.scrollLeft = (room.scrollWidth - room.clientWidth) / 2;   // på en stående mobil fyller kartan höjden och dras i sidled
    };
    fit();
    addEventListener("resize", fit);
    dialog.addEventListener("close", () => { removeEventListener("resize", fit); document.documentElement.style.overflow = ""; }, { once: true });
  }

  $("large").addEventListener("click", () => $("large").close());

  // ---- Kartan ----

  const FAIRWAY = 3, GREEN = 5, TEE = 6, BUNKER = 7, WATER = 8, PATH = 9, HOUSE = 10;
  const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

  /** Banans nummer, samma som number_of i maps.py. */
  function numberOf(one) {
    let out = 0x811C9DC5;
    for (const byte of new TextEncoder().encode(`${one.name}|${Math.floor(one.lat * 1000 + .5)}|${Math.floor(one.lon * 1000 + .5)}`)) out = Math.imul(out ^ byte, 0x01000193) >>> 0;
    return out;
  }

  /** Programmets bild av banan, eller null om den inte finns. */
  function loadPicture(one) {
    return new Promise(done => {
      const name = numberOf(one).toString(16).padStart(8, "0"), image = new Image();
      image.onload = () => done(image);
      image.onerror = () => done(null);
      image.src = `${PICTURES}${name.slice(0, 2)}/${name}.webp`;
    });
  }

  async function loadLand(one) {
    const wanted = numberOf(one), answer = await fetch(`r/banor/${LETTERS[wanted >>> 27]}${LETTERS[wanted >>> 22 & 31]}.bin`);
    if (!answer.ok) throw new Error(`svar ${answer.status}`);
    const all = new DataView(await answer.arrayBuffer()), count = all.getUint16(0, true);
    for (let i = 0, at = 2 + count * 8; i < count; i++) {
      const size = all.getUint32(6 + i * 8, true);
      if (all.getUint32(2 + i * 8, true) === wanted) {
        const packed = new Blob([new Uint8Array(all.buffer, at, size)]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
        return parse(new Uint8Array(await new Response(packed).arrayBuffer()));
      }
      at += size;
    }
    throw new Error("banan finns inte");
  }

  function parse(bytes) {
    let at = 0, x = 0, z = 0;
    const number = () => { let out = 0, step = 1, byte; do { byte = bytes[at++]; out += (byte & 127) * step; step *= 128; } while (byte > 127); return out; };
    const signed = () => { const n = number(); return n % 2 ? -(n + 1) / 2 : n / 2; };
    const point = () => { x += signed(); z += signed(); return [x / 2, z / 2]; };
    const list = each => Array.from({ length: number() }, each);
    const areas = list(() => ({ kind: number(), rings: list(() => list(point)) }));
    x = z = 0;
    const lines = list(() => ({ kind: number(), points: list(point) }));
    x = z = 0;
    const trees = list(() => { const kind = number(), [tx, tz] = point(); return [tx, tz, number() / 2, kind]; }).filter(tree => tree[3] < 2);
    const columns = number(), rows = number();
    if (columns && rows) {
      const left = signed(), top = signed();
      for (let i = 0; i < columns * rows; i++) if (bytes[at + i]) trees.push([left + (i % columns + .5) * 5, top + (Math.floor(i / columns) + .5) * 5, 3.2, 0]);
    }
    return { areas, holes: lines.filter(line => line.kind === 0).map(line => line.points), trees };
  }

  /** Hålen med samma green slås ihop, som när nio hål spelas två varv. */
  function greensOf(land) {
    const greens = [];
    land.holes.forEach((points, i) => {
      const [x, z] = points[points.length - 1], same = greens.find(green => Math.hypot(green.x - x, green.z - z) < 12);
      if (same) same.numbers.push(i + 1); else greens.push({ x, z, points, numbers: [i + 1] });
    });
    return greens;
  }

  /** Punkten halvvägs längs hålet. */
  function middle(points) {
    const steps = points.slice(1).map((p, i) => Math.hypot(p[0] - points[i][0], p[1] - points[i][1]));
    let left = steps.reduce((a, b) => a + b, 0) / 2;
    for (let i = 0; i < steps.length; i++) {
      if (left <= steps[i] && steps[i]) return [0, 1].map(k => points[i][k] + (points[i + 1][k] - points[i][k]) * left / steps[i]);
      left -= steps[i];
    }
    return points[0];
  }

  /** Rutan runt hålen: mitten, bredden i meter och höjden i andel av bredden. Densamma som i bilder_alla.gd. */
  function shapeOf(land) {
    const spots = land.holes.flat(), xs = spots.map(p => p[0]), zs = spots.map(p => p[1]), edge = 60;
    const left = Math.min(...xs), right = Math.max(...xs), top = Math.min(...zs), bottom = Math.max(...zs);
    const wide = right - left + 2 * edge, high = bottom - top + 2 * edge, tall = Math.max(.55, Math.min(1.15, high / wide));
    return { x: (left + right) / 2, z: (top + bottom) / 2, tall, wide: Math.max(wide, high / tall) };
  }

  function drawCourse(canvas, land, greens, photo, width) {
    const shape = shapeOf(land), w = Math.max(240, width), h = Math.round(w * shape.tall), scale = w / shape.wide, sharp = 2;
    canvas.width = w * sharp; canvas.height = h * sharp;
    canvas.style.aspectRatio = `${w} / ${h}`;
    if (canvas.id) canvas.style.width = `${w}px`;
    const c = canvas.getContext("2d"), place = ([x, z]) => [w / 2 + (x - shape.x) * scale, h / 2 + (z - shape.z) * scale];
    c.scale(sharp, sharp);
    c.imageSmoothingQuality = "high";
    if (photo) c.drawImage(photo, 0, 0, w, h);
    else drawMap(c, land, place, scale, w, h);
    drawNumbers(c, greens, place, w);
  }

  function drawMap(c, land, place, scale, w, h) {
    c.lineJoin = c.lineCap = "round";
    c.fillStyle = "#315838"; c.fillRect(0, 0, w, h);
    const trace = points => points.forEach((point, i) => c[i ? "lineTo" : "moveTo"](...place(point)));
    const each = (kind, act) => { for (const area of land.areas) if (area.kind === kind) { c.beginPath(); for (const ring of area.rings) { trace(ring); c.closePath(); } act(); } };
    const line = (color, meters) => () => { c.strokeStyle = color; c.lineWidth = meters * scale; c.stroke(); };
    const fill = color => () => { c.fillStyle = color; c.fill("evenodd"); };
    c.strokeStyle = "#3b6c43"; c.lineWidth = 48 * scale;
    for (const points of land.holes) { c.beginPath(); trace(points); c.stroke(); }
    for (const kind of [FAIRWAY, GREEN]) each(kind, line("#3b6c43", 40));
    each(FAIRWAY, line("#477f45", 5));
    each(FAIRWAY, fill("#599650"));
    each(PATH, fill("#a49f92"));
    each(WATER, fill("#3f7fb0"));
    each(TEE, fill("#72ad60"));
    each(GREEN, line("#6fb35f", 3));
    each(GREEN, fill("#a5dd86"));
    each(BUNKER, fill("#efe0b0"));
    for (const [kind, color] of [[1, "#1b3b25"], [0, "#1f4427"]]) {
      c.fillStyle = color; c.beginPath();
      for (const tree of land.trees) if (tree[3] === kind) { const [x, y] = place(tree), r = Math.max(tree[2] * scale, .7); c.moveTo(x + r, y); c.arc(x, y, r, 0, 7); }
      c.fill();
    }
    each(HOUSE, fill("#a8503f"));
  }

  function drawNumbers(c, greens, place, w) {
    const size = w < 480 ? 9 : w < 800 ? 13 : 16;   // skyltarnas radie
    c.font = `${size * 1.45}px "Galleriet stor", Georgia, serif`; c.textAlign = "center"; c.textBaseline = "middle";
    const taken = [];
    for (const green of greens) {
      let [x, y] = place(middle(green.points));
      for (let tries = 0; tries < 6 && taken.some(t => Math.hypot(t[0] - x, t[1] - y) < size * 1.9); tries++) y += size * .7;
      taken.push([x, y]);
      c.fillStyle = "rgb(8 16 20 / .72)"; c.beginPath(); c.arc(x, y, size, 0, 7); c.fill();
      c.fillStyle = "#fff"; c.fillText(green.numbers[0], x, y + 1);
    }
  }

  // ---- Sidan ----

  $("archive").hidden = false;
  addEventListener("newlanguage", () => { if (courses.length) { showCountries(); search(); } });
  $("search").addEventListener("input", () => { start(); search(); });
  $("country").addEventListener("change", search);
  $("more").addEventListener("click", () => more(MORE)?.querySelector("summary").focus({ preventScroll: true }));
  $("archive").addEventListener("focusin", start, { once: true });
  new IntersectionObserver((seen, watcher) => { if (seen.some(one => one.isIntersecting)) { watcher.disconnect(); start(); } }, { rootMargin: "700px" }).observe($("archive"));
})();
