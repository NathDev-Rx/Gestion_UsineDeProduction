/** Illustration de la page de connexion : l'usine au crépuscule, aux couleurs de FabriCore. */
const TRAVEES = [180, 280, 380, 480]
const FENETRES = [200, 236, 272, 308, 344]
const CAISSES = [66, 122, 178, 234]

export function Usine() {
  return (
    <svg className="usine" viewBox="0 0 640 400" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs>
        <linearGradient id="soleil" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#dba6c9" /><stop offset="1" stopColor="#84628f" /></linearGradient>
        <linearGradient id="ciel" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#0f1f2e" stopOpacity="0" /><stop offset="1" stopColor="#3a5474" /></linearGradient>
        <linearGradient id="mur" x1="0" y1="0" x2="1" y2="0"><stop stopColor="#1c2f6b" /><stop offset="1" stopColor="#121d4f" /></linearGradient>
      </defs>
      <rect width="640" height="400" fill="url(#ciel)" />
      <circle cx="452" cy="176" r="118" fill="url(#soleil)" />
      {/* Ville au loin */}
      <path fill="#2b4560" d="M0 290h36v-34h40v20h30v-52h26v52h54v-26h48v26h330v-44h34v26h42v32h0v110H0z" />
      {/* Fumée */}
      <g className="fumee" fill="#8fa6c2">
        <path opacity=".5" d="M104 78c-12-3-13-21 1-24-3-18 21-26 31-13 10-13 32-6 31 10 14 1 17 20 4 25-18 7-49 7-67 2z" />
        <path opacity=".28" d="M150 34c-10-3-9-17 3-18 0-14 20-18 27-8 10-8 26 0 23 12 11 3 9 16-2 17-16 3-36 2-51-3z" />
      </g>
      {/* Cheminées */}
      <path fill="#25407c" d="M98 88h34l6 212H90z" /><path fill="#16265c" d="M118 88h14l6 212h-20z" />
      <path fill="#c58ab4" d="M97.400 104h35.200l.4 12H97z" />
      <path fill="#25407c" d="M154 132h26l5 168h-36z" /><path fill="#16265c" d="M170 132h10l5 168h-15z" />
      <path fill="#c58ab4" d="M153.600 145h26.800l.3 9h-27.400z" />
      {/* Toits en dents de scie */}
      {TRAVEES.map(x => (
        <g key={x}>
          <path fill="#223a78" d={`M${x} 178l100 52H${x}z`} />
          <path fill="#f3dcea" opacity=".9" d={`M${x + 8} 194l52 27H${x + 8}z`} />
          <path fill="none" stroke="#8fb0dc" strokeWidth="3" d={`M${x} 178l100 52`} />
          <path stroke="#223a78" strokeWidth="3" d={`M${x + 24} 200v24M${x + 41} 209v14`} />
        </g>
      ))}
      <path fill="url(#mur)" d="M180 230h402v130H180z" /><path fill="#8fb0dc" d="M180 228h402v4H180z" />
      <path fill="#16265c" d="M44 276h136v84H44z" /><path fill="#8fb0dc" opacity=".7" d="M44 274h136v3H44z" />
      {FENETRES.map((x, i) => <rect key={x} x={x} y="250" width="24" height="30" rx="2" fill={i === 3 ? '#2b478c' : '#f3dcea'} opacity=".92" />)}
      {[60, 92, 124].map((x, i) => <rect key={x} x={x} y="292" width="20" height="16" rx="2" fill={i === 1 ? '#f3dcea' : '#2b478c'} />)}
      {/* Bras robotisé dans le hall éclairé */}
      <path fill="#f3dcea" d="M410 254h140v106H410z" /><path fill="#dba6c9" d="M410 254h140v10H410z" />
      <path stroke="#0d1746" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" fill="none" d="M446 350v-34l30-30 34 16" />
      <path stroke="#0d1746" strokeWidth="5" strokeLinecap="round" fill="none" d="M510 302v12m-8 8v-8h16v8" />
      <path fill="#0d1746" d="M430 346h32v14h-32z" /><circle cx="476" cy="286" r="8" fill="#c58ab4" /><circle cx="446" cy="316" r="7" fill="#c58ab4" />
      <path fill="#2f62ad" d="M494 334h32v26h-32z" /><path fill="#25407c" d="M494 334h32v6h-32z" />
      {/* Convoyeur et lots */}
      <path fill="#0a1522" d="M0 360h640v40H0z" />
      {CAISSES.map((x, i) => (
        <g key={x}>
          <rect x={x} y="312" width="38" height="30" rx="2" fill={i % 2 ? '#c58ab4' : '#8fb0dc'} />
          <path fill="#0d1746" opacity=".22" d={`M${x + 24} 312h14v30h-14z`} /><path fill="#fff" opacity=".75" d={`M${x + 8} 321h11v7h-11z`} />
        </g>
      ))}
      <rect x="30" y="342" width="292" height="12" rx="6" fill="#3b557a" />
      {Array.from({ length: 11 }, (_, i) => <circle key={i} cx={42 + i * 26.800} cy="348" r="3.500" fill="#0a1522" />)}
      <path stroke="#3b557a" strokeWidth="6" d="M66 354v14M176 354v14M286 354v14" />
    </svg>
  )
}
