// Gambar penjelas sederhana untuk bagian yang terlalu kecil dilihat di model: nefron, alveoli, vili usus, neuron, dan sel darah.
// Digambar dengan SVG supaya ringan dan tajam di semua layar.
import { Teks } from './Teks.tsx'

type InsetId = 'nefron' | 'alveoli' | 'vili' | 'neuron' | 'darah'

export const INSET_FOR: Record<string, InsetId[]> = {
  ginjal: ['nefron'],
  paru: ['alveoli'], bronkus: ['alveoli'], trakea: ['alveoli'],
  'usus-halus': ['vili'],
  otak: ['neuron'], 'lobus-frontal': ['neuron'], 'lobus-parietal': ['neuron'], 'lobus-temporal': ['neuron'], 'lobus-oksipital': ['neuron'], serebelum: ['neuron'], 'batang-otak': ['neuron'],
  'sumsum-tulang-belakang': ['neuron'], 'saraf-optik': ['neuron'], 'saraf-vagus': ['neuron'], 'pleksus-brakialis': ['neuron'], 'saraf-skiatik': ['neuron'],
  jantung: ['darah'], aorta: ['darah'], 'vena-kava': ['darah'], 'arteri-karotis': ['darah'], 'arteri-femoralis': ['darah'], limpa: ['darah'], 'kelenjar-getah-bening': ['darah'],
}

const INFO: Record<InsetId, { judul: string; teks: string; label: string[] }> = {
  nefron: {
    judul: 'Nefron, saringan terkecil ginjal',
    teks: 'Setiap ginjal punya sekitar 1 juta nefron. Darah disaring di gumpalan pembuluh kapiler (glomerulus), lalu cairan hasil saringan berjalan di saluran berkelok. Di sepanjang saluran, air, gula, dan garam yang masih berguna diserap kembali, dan sisanya menjadi urine.',
    label: ['Glomerulus, tempat darah disaring', 'Saluran berkelok, tempat zat berguna diserap kembali', 'Lengkung Henle, pengatur kepekatan urine', 'Saluran pengumpul menuju pelvis ginjal'],
  },
  alveoli: {
    judul: 'Alveoli, kantong udara paru-paru',
    teks: 'Ujung saluran napas terkecil berakhir di kantong udara bernama alveoli, sekitar 300 juta di kedua paru. Dindingnya sangat tipis dan dililit pembuluh kapiler, sehingga oksigen mudah masuk ke darah dan karbon dioksida keluar.',
    label: ['Bronkiolus, saluran udara terkecil', 'Alveoli, kantong udara', 'Kapiler darah yang melilit', 'Oksigen masuk, karbon dioksida keluar'],
  },
  vili: {
    judul: 'Vili, jonjot usus halus',
    teks: 'Dinding usus halus penuh tonjolan kecil seperti jari bernama vili, tingginya sekitar 0,5 sampai 1 mm. Vili memperluas permukaan sehingga zat makanan cepat terserap ke pembuluh darah dan pembuluh limfa di dalamnya.',
    label: ['Vili, tonjolan seperti jari', 'Sel penyerap di permukaan', 'Kapiler darah untuk gula dan protein', 'Pembuluh limfa untuk lemak'],
  },
  neuron: {
    judul: 'Neuron, sel saraf',
    teks: 'Neuron menerima sinyal lewat dendrit, mengolahnya di badan sel, lalu mengirimkannya lewat akson. Selubung mielin di akson membuat sinyal melompat dan melaju sampai lebih dari 100 meter per detik. Di ujung akson, sinyal diteruskan ke sel berikutnya lewat zat kimia di sinapsis.',
    label: ['Dendrit, penerima sinyal', 'Badan sel dengan inti', 'Akson berselubung mielin', 'Ujung akson dan sinapsis'],
  },
  darah: {
    judul: 'Sel-sel darah',
    teks: 'Sel darah merah membawa oksigen dan jumlahnya paling banyak, sekitar 4 sampai 6 juta di setiap mikroliter darah. Sel darah putih melawan kuman, sekitar 4.000 sampai 11.000 per mikroliter. Keping darah atau trombosit membantu darah membeku saat ada luka, sekitar 150.000 sampai 450.000 per mikroliter.',
    label: ['Sel darah merah, cakram cekung tanpa inti', 'Sel darah putih, lebih besar dan berinti', 'Trombosit, keping kecil pembeku darah'],
  },
}

function Gambar({ id }: { id: InsetId }) {
  const ink = '#f3e6da', red = '#e0574e', blue = '#6f8fe8', yel = '#f2c94c', pink = '#e8a3a0', grn = '#86c98a'
  const t = { fill: ink, fontSize: 11, fontFamily: 'inherit' } as const
  if (id === 'nefron') return (
    <svg viewBox="0 0 300 180" role="img" aria-label="Gambar nefron">
      <path d="M40 40 q30 -25 60 0" stroke={red} strokeWidth="5" fill="none" />
      <circle cx="70" cy="45" r="20" fill="none" stroke={ink} strokeWidth="2" />
      <path d="M62 40 q8 -12 16 0 q-8 12 -16 0" fill={red} />
      <path d="M90 45 q30 0 30 20 q0 20 30 20 q30 0 20 -25 q-10 -25 30 -25" stroke={yel} strokeWidth="5" fill="none" />
      <path d="M150 85 v60 q0 15 15 15 q15 0 15 -15 v-60" stroke={yel} strokeWidth="5" fill="none" />
      <path d="M200 35 q25 0 25 25 v100" stroke={yel} strokeWidth="5" fill="none" />
      <path d="M240 20 v150" stroke="#c9a46a" strokeWidth="8" fill="none" />
      <text x="38" y="49" {...t}>1</text><text x="110" y="35" {...t}>2</text><text x="185" y="150" {...t}>3</text><text x="250" y="100" {...t}>4</text>
    </svg>
  )
  if (id === 'alveoli') return (
    <svg viewBox="0 0 300 180" role="img" aria-label="Gambar alveoli">
      <path d="M20 90 h70" stroke={pink} strokeWidth="12" fill="none" strokeLinecap="round" />
      {[[120, 60], [150, 95], [120, 125], [170, 50], [185, 125]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="24" fill="#f1b9b4" stroke={pink} strokeWidth="2" />)}
      <path d="M95 90 L120 60 M95 90 L120 125 M95 90 L150 95" stroke={pink} strokeWidth="6" />
      <path d="M100 40 q40 -20 70 -5 q40 20 60 60 q10 40 -30 60 q-40 20 -90 10" stroke={red} strokeWidth="3" fill="none" />
      <path d="M110 150 q50 20 90 -10" stroke={blue} strokeWidth="3" fill="none" />
      <text x="40" y="80" {...t}>1</text><text x="197" y="44" {...t}>2</text><text x="235" y="95" {...t}>3</text><text x="250" y="150" {...t}>4</text>
      <path d="M240 140 l14 0 l-4 -4 M254 140 l-4 4" stroke={ink} fill="none" />
    </svg>
  )
  if (id === 'vili') return (
    <svg viewBox="0 0 300 180" role="img" aria-label="Gambar vili usus">
      <rect x="10" y="140" width="280" height="30" fill="#d9928a" />
      {[30, 80, 130, 180, 230].map((x) => (
        <g key={x}>
          <path d={`M${x} 140 v-80 q0 -25 20 -25 q20 0 20 25 v80`} fill="#efb0a6" stroke={pink} strokeWidth="2" />
          <path d={`M${x + 8} 140 v-75 q12 -15 24 0 v75`} stroke={red} strokeWidth="2" fill="none" />
          <path d={`M${x + 20} 140 v-80`} stroke={grn} strokeWidth="2" />
        </g>
      ))}
      <text x="56" y="28" {...t}>1</text><text x="12" y="100" {...t}>2</text><text x="262" y="120" {...t}>3</text><text x="262" y="70" {...t}>4</text>
    </svg>
  )
  if (id === 'neuron') return (
    <svg viewBox="0 0 300 180" role="img" aria-label="Gambar neuron">
      {[[-40, -30], [-45, 10], [-30, 40], [-10, -45], [0, 45]].map(([dx, dy], i) => <path key={i} d={`M60 90 l${dx} ${dy} l${dx / 3} ${dy / 3 + 8}`} stroke={yel} strokeWidth="3" fill="none" />)}
      <circle cx="60" cy="90" r="18" fill={yel} />
      <circle cx="60" cy="90" r="6" fill="#8a6a1c" />
      <path d="M78 90 H250" stroke={yel} strokeWidth="3" />
      {[95, 130, 165, 200].map((x) => <rect key={x} x={x} y="83" width="28" height="14" rx="7" fill="#f7e2a0" />)}
      {[-18, 0, 18].map((dy) => <circle key={dy} cx="265" cy={90 + dy} r="6" fill={yel} />)}
      <path d="M250 90 L262 72 M250 90 L262 90 M250 90 L262 108" stroke={yel} strokeWidth="2" />
      <text x="10" y="40" {...t}>1</text><text x="52" y="125" {...t}>2</text><text x="150" y="75" {...t}>3</text><text x="278" y="60" {...t}>4</text>
    </svg>
  )
  return (
    <svg viewBox="0 0 300 180" role="img" aria-label="Gambar sel darah">
      {[[50, 60], [95, 110], [60, 135], [130, 55]].map(([x, y], i) => (
        <g key={i}><ellipse cx={x} cy={y} rx="26" ry="22" fill={red} /><ellipse cx={x} cy={y} rx="11" ry="9" fill="#b83a33" /></g>
      ))}
      <circle cx="205" cy="80" r="34" fill="#e9e1f2" />
      <path d="M188 70 q10 -15 22 0 q12 15 0 25 q-15 8 -22 -8" fill="#8f7fc4" />
      {[[200, 145], [225, 135], [245, 150], [180, 150]].map(([x, y], i) => <ellipse key={i} cx={x} cy={y} rx="7" ry="4" fill="#d7b46a" />)}
      <text x="20" y="20" {...t}>1</text><text x="245" y="45" {...t}>2</text><text x="265" y="160" {...t}>3</text>
    </svg>
  )
}

export function Insets({ organ }: { organ: string }) {
  const ids = INSET_FOR[organ]
  if (!ids) return null
  return (
    <>
      {ids.map((id) => (
        <section key={id} className="card inset">
          <h3>{`Lihat lebih dekat: ${INFO[id].judul}`}</h3>
          <div className="inset-pic"><Gambar id={id} /></div>
          <ol className="inset-legend">{INFO[id].label.map((l) => <li key={l}>{l}</li>)}</ol>
          <p><Teks s={INFO[id].teks} /></p>
        </section>
      ))}
    </>
  )
}

export const INSET_TEXTS = Object.values(INFO).flatMap((i) => [i.judul, i.teks, ...i.label])
