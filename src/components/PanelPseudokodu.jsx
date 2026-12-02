/* ────────────────────────────────────────────────────────────────────
   PanelPseudokodu.jsx — panel z pseudokodem insertion sort.
   Aktualnie wykonywana linia jest podświetlana (zsynchronizowana
   z akcjami gracza i trybem auto-gry).
   ──────────────────────────────────────────────────────────────────── */

/* Kolejne linie pseudokodu; indeks w tablicy = numer linii - 1 */
const LINIE = [
  'dla i ← 1 aż do n-1:',
  '    klucz ← A[i]',
  '    j ← i - 1',
  '    dopóki j ≥ 0 oraz A[j] > klucz:',
  '        A[j+1] ← A[j]      ▸ przesuń kartę w prawo',
  '        j ← j - 1',
  '    A[j+1] ← klucz         ▸ włóż kartę w wolne miejsce',
];

export default function PanelPseudokodu({ aktywnaLinia }) {
  return (
    <div className="panel pseudokod">
      <h3>📜 Pseudokod insertion sort</h3>
      <pre>
        {LINIE.map((tekst, i) => (
          <div key={i} className={`linia ${i === aktywnaLinia ? 'aktywna' : ''}`}>
            <span className="numer">{i + 1}</span>
            {tekst}
          </div>
        ))}
      </pre>
    </div>
  );
}
