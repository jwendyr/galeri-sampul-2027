const $ = (id) => document.getElementById(id);
const pagesize = 36;
const query = new URLSearchParams(location.search);
const number = new Intl.NumberFormat('id-ID');
let books = [];
let matches = [];
let shown = 0;
let motifs = {};
let benchmarks = {};

const styles = [
  [/poetry|verse/i, 'Ruang negatif lapang dan metafora visual tunggal. Gunakan garis seperti cetak tinggi atau sapuan tinta dengan ritme tenang.', 'hitam tinta, krem, dan merah oksida'],
  [/detective|crime|mystery|thriller/i, 'Potongan cahaya diagonal mengapit satu petunjuk atau benda yang kehilangan konteks. Bangun ketegangan melalui bayangan dan ruang kosong.', 'biru malam, gading, dan amber'],
  [/horror|supernatural|gothic/i, 'Bangun ketegangan melalui siluet, pencahayaan redup, dan satu detail yang sedikit ganjil. Gunakan guratan seperti ukiran.', 'arang, krem kusam, dan merah anggur'],
  [/science fiction|science|astronomy/i, 'Bentuk diagramatik atau orbit tipis mengarahkan mata ke satu elemen konseptual. Gunakan tekstur cetak halus.', 'biru tinta, gading, dan tembaga'],
  [/animal|nature|botan|garden/i, 'Figur hewan atau bentuk alam sebagai fokus, dengan detail tumbuhan seperlunya. Gunakan garis organik dan lapisan warna terbatas.', 'hijau lumut, krim, dan oker'],
  [/fairy|myth|legend|fantas/i, 'Adegan tunggal dengan siluet kuat dan kedalaman seperti cetak balok. Biarkan satu unsur fantastik menjadi pusat perhatian.', 'biru batu, kuning madu, dan krem'],
  [/adventure|nautical|voyage|travel/i, 'Bangun arah gerak melalui garis lanskap atau jalur pada peta. Letakkan satu figur kecil atau benda penanda untuk memberi skala.', 'biru laut, pasir, dan merah bata'],
  [/philosophy|religion|self.help|economics|psychology/i, 'Gunakan metafora abstrak yang mudah dibaca, seperti hubungan dua bentuk, kontras, keseimbangan, atau pengulangan. Tipografi menjadi jangkar komposisi.', 'hijau gelap, tulang, dan tembaga kusam'],
  [/history|historical|biography|memoir/i, 'Satu detail benda atau arsitektur yang sesuai zaman. Bangun komposisi seperti katalog museum dengan hierarki informasi jelas.', 'sepia, biru asap, dan krem'],
];
const defaults = ['Pilih satu motif inti dari sinopsis atau bab yang telah diperiksa dan buat komposisi terpusat. Gunakan bentuk besar yang masih terbaca pada ukuran thumbnail.', 'biru tinta, krem, dan jingga tanah'];
function benchmark(b) {
  if (b.edition || b.interior) return null;
  const exact = {
    'tao te ching':'tao',
    'the communist manifesto':'manifesto',
    'the call of cthulhu':'cthulhu',
  }[b.title.trim().toLowerCase()];
  if (exact) return benchmarks[exact];
  const genre = b.genre;
  if (b.group === 'anak') {
    if (/detective|mystery|crime/i.test(genre)) return benchmarks.kidsMystery;
    if (/fantas|myth|fairy/i.test(genre)) return benchmarks.fantasy;
    if (/animal/i.test(genre)) return benchmarks.animal;
    if (/nature|botan|garden/i.test(genre)) return benchmarks.nature;
    return benchmarks.child;
  }
  if (/philosophy|religion|self.help|economics/i.test(genre)) return benchmarks.philosophy;
  if (/horror|supernatural|gothic/i.test(genre)) return benchmarks.gothic;
  if (/detective|mystery|crime/i.test(genre)) return benchmarks.mystery;
  return benchmarks.general;
}
function prompt(b) {
  const key = b.group + '-' + b.number;
  const [direction, palette] = styles.find(([pattern]) => pattern.test(b.genre))?.slice(1) || defaults;
  const audience = b.group === 'anak'
    ? 'Untuk lini anak: gunakan ekspresi, bentuk, dan skala yang mudah dikenali. Jaga nada sesuai isi dan usia yang nanti dikonfirmasi.'
    : 'Untuk lini dewasa/umum: gunakan tipografi editorial dengan kontras yang tenang dan detail ilustrasi secukupnya.';
  const source = b.edition ? 'Pakai scan sebagai acuan unsur historis dan pertahankan karakter karya. Rancang ulang komposisi cover.'
    : b.interior ? 'Gunakan ilustrasi interior terpilih sebagai dasar cover. Pertahankan tokoh, garis, dan suasana sumber. Perluas latar untuk ruang judul sambil menjaga fokus ilustrasi.'
    : 'Dasarkan detail pada teks atau ilustrasi historis yang telah diperiksa.';
  return [
    `Desain sampul depan edisi read-along 2027 untuk “${b.title}” karya ${b.author}.`,
    motifs[key] ? 'Motif utama: ' + motifs[key] : direction,
    `Palet: ${palette}. ${audience}`,
    source + ' Buat artwork full-bleed dengan ruang kosong untuk judul dan nama penulis. Tanpa teks generatif, logo penerbit, lencana tren, atau kemiripan dengan cover modern tertentu.',
    'Komposisi vertikal 2:3 untuk proof, dengan elemen penting jauh dari garis potong. Tambahkan judul serta nama penulis pada tahap layout. Periksa keterbacaan pada thumbnail marketplace dan buat proof cetak sebelum menetapkan ukuran akhir.',
    ...(benchmark(b) ? ['Uji desain: ' + benchmark(b).lesson] : []),
  ].join('\n\n');
}
function el(tag, label, cls) {
  const node = document.createElement(tag);
  if (label) node.textContent = label;
  if (cls) node.className = cls;
  return node;
}
function anchor(label, url) {
  const a = el('a', label); a.href = url;
  return a;
}
function image(b) {
  const img = el('img');
  img.src = (b.edition || b.interior).image;
  img.alt = (b.edition ? 'Sampul ' : 'Ilustrasi interior ') + b.title;
  img.loading = 'lazy';
  return img;
}
function coverState(b) {
  return b.edition ? 'verified' : b.interior ? 'interior' : b.candidates.length ? 'candidate' : 'missing';
}
function coverLabel(b) {
  return ({verified:'Sampul arsip ditinjau',interior:'Ilustrasi interior untuk cover',candidate:'Kandidat scan edisi',missing:b.checked?'Sampul belum ditemukan':'Sampul belum ditelusuri'})[coverState(b)];
}
function archiveUrl(id) {
  return 'https://archive.org/details/' + encodeURIComponent(id) + '/page/n0/mode/1up';
}
function addLink(list, name, url) {
  if (!url) return;
  const item = el('li');
  item.append(anchor(name, url)); list.append(item);
}
function show(b) {
  const content = $('contents'); content.replaceChildren();
  const title = el('h2', b.title); title.id = 'book-title';
  content.append(title, el('p', b.author + (b.genre ? ' · ' + b.genre : ''), 'meta'));
  content.append(el('h3', 'Sampul dan edisi'));
  if (b.edition) {
    content.append(image(b), el('p', [b.edition.year, b.edition.publisher].filter(Boolean).join(' · ')));
    content.append(anchor('Buka halaman sampul di arsip', b.edition.source));
  } else if (b.interior) {
    content.append(image(b), el('p', 'Ilustrasi interior untuk konsep cover', 'meta'));
    if (b.interior.caption) content.append(el('p', b.interior.caption));
    const sourceLinks = el('ul');
    addLink(sourceLinks, 'Buka ilustrasi sumber', b.interior.imageSource);
    addLink(sourceLinks, 'Buka buku sumber', b.interior.source);
    content.append(sourceLinks);
  } else {
    content.append(el('p', coverLabel(b)));
  }
  const editions = el('ul');
  for (const c of b.candidates) {
    addLink(editions, [c.title, c.year, c.publisher].filter(Boolean).join(' · '), archiveUrl(c.archive));
  }
  if (editions.children.length) content.append(editions);
  if (!b.edition && !b.interior && b.candidates.some(c => Number(c.year) > 0 && Number(c.year) <= 1929)) {
    const peek = el('button', 'Lihat halaman awal kandidat');
    peek.type = 'button';
    peek.addEventListener('click', () => {
      const candidate = b.candidates.find(c => Number(c.year) > 0 && Number(c.year) <= 1929);
      const preview = el('img');
      preview.alt = 'Halaman awal scan kandidat untuk ' + b.title;
      preview.referrerPolicy = 'no-referrer';
      const help = el('p', 'Halaman awal kandidat · periksa apakah ini sampul dan edisi yang tepat.', 'meta');
      preview.addEventListener('error', () => {
        preview.replaceWith(el('p', 'Pratinjau gagal dimuat. Buka scan melalui tautan arsip di atas.'));
      });
      peek.replaceWith(help, preview);
      preview.src = 'https://archive.org/download/' + encodeURIComponent(candidate.archive) + '/page/n0.jpg';
    }, {once: true});
    content.append(peek);
  }
  const lookup = new URL('https://archive.org/search');
  lookup.searchParams.set('query', `mediatype:texts AND title:"${b.title.replaceAll('"','')}" AND creator:"${b.author.replaceAll('"','')}"`);
  if (!b.edition) content.append(anchor('Cari scan edisi lain di Internet Archive', lookup.href));
  const comp = benchmark(b);
  if (comp) {
    const reference = el('section', '', 'benchmark');
    reference.append(el('h3', 'Pembanding desain cover'));
    const cover = el('img');
    cover.src = 'https://images.penguinrandomhouse.com/cover/' + comp.isbn;
    cover.loading = 'lazy';
    cover.alt = 'Cover pembanding: ' + comp.title;
    cover.addEventListener('error', () => cover.remove());
    reference.append(cover, el('p', comp.title + ' · ' + comp.publisher + ' · ISBN ' + comp.isbn));
    reference.append(el('p', 'Halaman penerbit/distributor menampilkan label Best Seller. Angka penjualan edisi dan peringkat lintas penerbit belum tersedia.', 'meta'));
    reference.append(el('p', comp.lesson), anchor('Buka sampul dan detail edisi pembanding', comp.url));
    content.append(reference);
  }
  content.append(el('h3', 'Teks dan audio read-along'));
  const links = el('ul');
  addLink(links, 'Baca teks sumber', b.text);
  if (b.recordedText !== b.text) addLink(links, 'Buka edisi teks yang dirujuk rekaman', b.recordedText);
  addLink(links, 'Dengarkan rekaman di LibriVox', b.audio);
  addLink(links, 'RSS audio per bagian', b.feed);
  const pairing = b.pair.startsWith('Same PG source') ? 'CSV mencatat sumber Gutenberg yang sama.'
    : b.pair.startsWith('Work match') ? 'Karya cocok menurut metadata. Edisi teks rekaman bisa berbeda.'
    : 'Pencocokan teks–audio belum tercatat.';
  content.append(links, el('p', pairing, 'meta'));
  if (b.translator) content.append(el('p', 'Penerjemah rekaman: ' + b.translator, 'meta'));
  content.append(el('p','Cocokkan penerjemah, pembagian bab, dan isi teks sebelum menyelaraskan audio.','meta'));
  content.append(el('h3','Konsep prompt sampul'));
  content.append(el('p', motifs[b.group + '-' + b.number] ? 'Motif khusus judul pilot' : 'Draf berdasarkan judul dan genre', 'meta'));
  const copy = el('button','Salin prompt'); copy.type = 'button';
  const pre = el('pre',prompt(b));
  copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(pre.textContent); copy.textContent = 'Tersalin'; }
    catch { getSelection().selectAllChildren(pre); copy.textContent = 'Teks dipilih'; }
  });
  content.append(pre, copy);
  if (!$('detail').open) $('detail').showModal();
  const next = new URL(location.href); next.searchParams.set('buku',b.id); history.replaceState(null,'',next);
}
function append() {
  const batch = matches.slice(shown,shown+pagesize);
  for (const b of batch) {
    const card = el('article', '', 'card');
    const visual = el('div', '', 'visual');
    visual.append(b.edition || b.interior ? image(b) : el('span',coverLabel(b)));
    const info = el('section');
    const open = el('button','Lihat detail'); open.type = 'button'; open.addEventListener('click',() => show(b));
    info.append(el('h2',b.title),el('p',b.author,'meta'));
    if (b.interior && !b.edition) info.append(el('p',coverLabel(b),'meta'));
    info.append(open);
    card.append(visual,info);
    $('books').append(card);
  }
  shown += batch.length;
  $('more').hidden = shown >= matches.length;
}
function search() {
  const terms = $('query').value.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  matches = books.filter(b =>
    (!$('group').value || b.group === $('group').value)
    && (!$('cover').value || ($('cover').value === 'benchmark' ? benchmark(b) : coverState(b) === $('cover').value))
    && terms.every(t => b.key.includes(t)));
  $('books').replaceChildren(); shown = 0;
  $('status').textContent = `${number.format(matches.length)} judul · ${number.format(matches.filter(b=>b.edition).length)} sampul ditinjau · ${number.format(matches.filter(b=>!b.edition && b.interior).length)} ilustrasi interior`;
  append();
}
async function start() {
  const responses = await Promise.all([fetch('catalog.json'),fetch('motifs.json'),fetch('benchmarks.json')]);
  if (!responses.every(r=>r.ok)) throw new Error('Data unavailable');
  [books,motifs,benchmarks] = await Promise.all(responses.map(r=>r.json()));
  books.forEach(b=>b.key=[b.title,b.author,b.genre].join(' ').toLocaleLowerCase());
  books.sort((a,b)=>a.number-b.number || a.group.localeCompare(b.group));
  $('featured').append(...books.filter(b=>b.edition).slice(0,4).map(image));
  $('query').addEventListener('input',search);
  $('filters').addEventListener('change',search);
  $('filters').addEventListener('submit',e=>{e.preventDefault();search();});
  $('more').addEventListener('click',append);
  $('detail').addEventListener('close',()=>{
    const next=new URL(location.href); next.searchParams.delete('buku'); history.replaceState(null,'',next);
  });
  search();
  const requested = books.find(b=>b.id===query.get('buku'));
  if (requested) show(requested);
}
start().catch(()=>{$('status').textContent='Katalog belum bisa dimuat. Muat ulang halaman.';});
