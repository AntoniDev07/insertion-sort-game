/* ────────────────────────────────────────────────────────────────────
   EkranKoncowy.jsx — nakładka z gratulacjami po posortowaniu talonu.
   Pokazuje gwiazdki (1–3), statystyki gracza obok wartości minimalnych
   oraz przyciski „Zagraj ponownie” i „Zobacz planszę”.
   ──────────────────────────────────────────────────────────────────── */

export default function EkranKoncowy({
  porownania,
  przesuniecia,
  bledy,
  podpowiedzi,
  optimum,
  czas,
  gwiazdki,
  trybAuto,
  onZagrajPonownie,
  onZamknij,
}) {
  const minimum = optimum.porownania + optimum.przesuniecia;
  const wynik = porownania + przesuniecia;

  return (
    <div className="nakladka">
      <div className="ekran-koncowy">
        <h2>🎉 Gratulacje! Talon posortowany!</h2>

        {/* Gwiazdki 1–3 w zależności od wydajności gracza */}
        <div className="gwiazdki" aria-label={`${gwiazdki} z 3 gwiazdek`}>
          {[1, 2, 3].map((i) => (
            <span key={i} className={i <= gwiazdki ? 'pelna' : ''}>
              ★
            </span>
          ))}
        </div>

        <p className="ocena">
          {gwiazdki === 3
            ? 'Perfekcyjnie! Twoja liczba operacji równa się teoretycznemu minimum.'
            : gwiazdki === 2
              ? 'Bardzo dobrze! Blisko minimum — spróbuj trafić za pierwszym razem częściej.'
              : 'Talon posortowany! Przeanalizuj pseudokod i spróbuj być sprawniejszy.'}
        </p>

        {trybAuto && (
          <p className="info-auto">🤖 Wynik osiągnięty w trybie Auto-gra — spróbuj teraz sam!</p>
        )}

        <table className="tabela-wynikow">
          <tbody>
            <tr>
              <td>📊 Porównania</td>
              <td>
                {porownania} <small>(min. {optimum.porownania})</small>
              </td>
            </tr>
            <tr>
              <td>🔁 Przesunięcia</td>
              <td>
                {przesuniecia} <small>(min. {optimum.przesuniecia})</small>
              </td>
            </tr>
            <tr>
              <td>🧮 Razem operacji</td>
              <td>
                {wynik} <small>(min. {minimum})</small>
              </td>
            </tr>
            <tr>
              <td>❌ Błędy</td>
              <td>{bledy}</td>
            </tr>
            <tr>
              <td>💡 Podpowiedzi</td>
              <td>{podpowiedzi}</td>
            </tr>
            <tr>
              <td>⏱️ Czas</td>
              <td>{czas} s</td>
            </tr>
          </tbody>
        </table>

        <p className="info-minimum">
          Minimalna liczba przesunięć dla tej talii to liczba <b>inwersji</b>:{' '}
          {optimum.inwersje}.
        </p>

        <div className="przyciski">
          <button className="przycisk glowny" onClick={onZagrajPonownie}>
            🔁 Zagraj ponownie
          </button>
          <button className="przycisk" onClick={onZamknij}>
            👀 Zobacz planszę
          </button>
        </div>
      </div>
    </div>
  );
}
