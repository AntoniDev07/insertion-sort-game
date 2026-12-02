import { useEffect, useRef, useState } from 'react';
import { wygenerujTalie, policzInwersje, symulujOptymalnie } from './logikaGry.js';
import { dzwiek, ustawDzwiek } from './dzwieki.js';
import PlanszaCanvas from './components/PlanszaCanvas.jsx';
import PanelPseudokodu from './components/PanelPseudokodu.jsx';
import EkranKoncowy from './components/EkranKoncowy.jsx';
import './styl.css';

/* ────────────────────────────────────────────────────────────────────
   App.jsx — serce gry „Insertion Sort: Talon i Ręka”.

   Zasady: w talonie (lewa, zielona część) leżą posortowane karty.
   Gracz pobiera po jednej karcie z ręki (prawa, pomarańczowa część)
   i wstawia ją we właściwe miejsce talonu — przeciągając ją albo
   klikając w docelową pozycję. Liczymy porównania, przesunięcia
   i błędy; na końcu porównujemy wynik z minimum teoretycznym
   (liczba inwersji) i przyznajemy 1–3 gwiazdki.
   ──────────────────────────────────────────────────────────────────── */

/* Dostępne poziomy trudności */
const POZIOMY = [
  { wartosc: 6, nazwa: 'Łatwy (6 kart)' },
  { wartosc: 10, nazwa: 'Średni (10 kart)' },
  { wartosc: 15, nazwa: 'Trudny (15 kart)' },
];

/* Czasy pojedynczego kroku auto-gry (ms) — od najwolniejszego */
const CZASY_KROKU = [1400, 900, 550, 320, 160];

export default function App() {
  /* ── Stan gry ──────────────────────────────────────────────────── */
  const [poziom, setPoziom] = useState(10);
  const [talon, setTalon] = useState([]); // posortowane karty (null = „dziura”)
  const [reka, setReka] = useState([]); // nieposortowane karty
  const [klucz, setKlucz] = useState(null); // karta trzymana przez auto-grę
  const [porownania, setPorownania] = useState(0);
  const [przesuniecia, setPrzesuniecia] = useState(0);
  const [bledy, setBledy] = useState(0);
  const [podpowiedzi, setPodpowiedzi] = useState(0);
  const [podpis, setPodpis] = useState('Wybierz poziom i kliknij „Nowa gra”, aby rozpocząć.');
  const [linia, setLinia] = useState(-1); // podświetlana linia pseudokodu
  const [auto, setAuto] = useState(false); // czy działa tryb auto-gry
  const [predkosc, setPredkosc] = useState(2); // indeks prędkości auto-gry
  const [zakonczona, setZakonczona] = useState(false);
  const [ekranWidoczny, setEkranWidoczny] = useState(false);
  const [wstrzas, setWstrzas] = useState(0); // licznik uruchamiający animację błędu
  const [gapPodpowiedzi, setGapPodpowiedzi] = useState(null); // podświetlona szczelina
  const [zaznaczone, setZaznaczone] = useState([]); // id porównywanych kart
  const [optimum, setOptimum] = useState({ porownania: 0, przesuniecia: 0, inwersje: 0 });
  const [czas, setCzas] = useState(null);
  const [dzwiekWlaczony, setDzwiekWlaczony] = useState(true);
  const [tyk, setTyk] = useState(0); // licznik taktów auto-gry (do uruchamiania kroków)
  const [ukonczoneAuto, setUkonczoneAuto] = useState(false); // czy grę dokończyła auto-gra

  /* ── Referencje ────────────────────────────────────────────────── */
  const stanRef = useRef({}); // lustrzany dostęp do stanu wewnątrz kroków auto-gry
  stanRef.current = { talon, reka, klucz, auto, zakonczona };
  const maszynaRef = useRef({ faza: 'bezczynnosc', j: -1 }); // automat stanów auto-gry
  const startRef = useRef(null); // moment rozpoczęcia gry
  const timeoutRef = useRef(null); // licznik ukrywający podpowiedź

  /* ── Nowa gra ──────────────────────────────────────────────────── */
  function nowaGra(n = poziom) {
    const talia = wygenerujTalie(n);
    setPoziom(n);
    setTalon([talia[0]]); // pierwsza karta od razu trafia do talonu
    setReka(talia.slice(1));
    setKlucz(null);
    setPorownania(0);
    setPrzesuniecia(0);
    setBledy(0);
    setPodpowiedzi(0);
    setZakonczona(false);
    setEkranWidoczny(false);
    setAuto(false);
    setZaznaczone([]);
    setGapPodpowiedzi(null);
    setCzas(null);
    setUkonczoneAuto(false);
    maszynaRef.current = { faza: 'bezczynnosc', j: -1 };
    setOptimum({ ...symulujOptymalnie(talia), inwersje: policzInwersje(talia) });
    startRef.current = Date.now();
    setLinia(0);
    setPodpis(
      `🎲 Nowa talia (${n} kart). Karta ${talia[0].wartosc} już leży w talonie — przeciągnij kolejną kartę we właściwe miejsce!`
    );
  }

  /* Pierwsze uruchomienie: startujemy od poziomu średniego */
  const nowaGraRef = useRef(nowaGra);
  nowaGraRef.current = nowaGra;
  useEffect(() => {
    nowaGraRef.current(10);
  }, []);

  /* ── Zakończenie gry ───────────────────────────────────────────── */
  function zakonczGre() {
    if (stanRef.current.zakonczona) return;
    setAuto(false);
    setZakonczona(true);
    setEkranWidoczny(true);
    setCzas(Math.round((Date.now() - (startRef.current || Date.now())) / 1000));
    setZaznaczone([]);
    setGapPodpowiedzi(null);
    setLinia(-1);
    setPodpis('🏁 Wszystkie karty w talonie — talia posortowana! Zobacz swój wynik.');
    dzwiek('wygrana');
  }
  const zakonczGreRef = useRef(zakonczGre);
  zakonczGreRef.current = zakonczGre;

  /* ── Ręczne wstawienie karty (drag & drop lub kliknięcie) ─────── */
  function wstawRecznie(g) {
    const stan = stanRef.current;
    if (stan.auto || stan.zakonczona || stan.reka.length === 0) return;

    const talonAkt = stan.talon;
    const L = talonAkt.length;
    const gi = Math.max(0, Math.min(L, g));
    const karta = stan.reka[0];
    const lewy = gi > 0 ? talonAkt[gi - 1].wartosc : null;
    const prawy = gi < L ? talonAkt[gi].wartosc : null;

    /* Walidacja: wstawienie musi zachować porządek talonu */
    const zleMiejsce =
      (lewy !== null && karta.wartosc < lewy) || (prawy !== null && karta.wartosc > prawy);

    if (zleMiejsce) {
      setBledy((b) => b + 1);
      setWstrzas((w) => w + 1);
      setLinia(3);
      dzwiek('blad');
      const opis =
        lewy !== null && prawy !== null
          ? `między ${lewy} a ${prawy}`
          : lewy !== null
            ? `za kartą ${lewy}`
            : `przed kartą ${prawy}`;
      setPodpis(
        `❌ Karta ${karta.wartosc} nie może trafić ${opis} — talon przestałby być posortowany! Szukaj dalej.`
      );
      return;
    }

    /* Porównania: skanujemy talon od prawej, więc wstawiając na pozycję gi
       porównujemy kartę z wszystkimi kartami na prawo od niej (+1 na
       potwierdzenie miejsca, chyba że karta trafia na sam początek). */
    const przes = L - gi;
    const por = gi === 0 ? przes : przes + 1;

    setTalon((t) => [...t.slice(0, gi), karta, ...t.slice(gi)]);
    setReka((r) => r.slice(1));
    setPorownania((p) => p + por);
    setPrzesuniecia((p) => p + przes);
    setZaznaczone([]);
    setLinia(6);
    dzwiek('upusc');
    if (przes > 0) {
      setPodpis(
        `✅ Wstawiam ${karta.wartosc} do talonu: ${por} porównan${por === 1 ? 'ie' : 'ia'}, ${przes} kart${przes === 1 ? 'a' : 'y'} przesuniętych w prawo.`
      );
    } else {
      setPodpis(
        `✅ ${karta.wartosc} jest większe od wszystkich w talonie — trafia na koniec bez przesunięć.`
      );
    }

    /* Jeśli to była ostatnia karta — kończymy grę (po krótkiej animacji) */
    if (stan.reka.length === 1) {
      setTimeout(() => zakonczGreRef.current(), 900);
    }
  }

  /* ── Auto-gra: jeden mikrokrok algorytmu na takt ──────────────── */
  function krokAuto() {
    const stan = stanRef.current;
    if (stan.zakonczona) return;

    /* Brak kart w ręce → koniec gry */
    if (!stan.klucz && stan.reka.length === 0) {
      zakonczGreRef.current();
      return;
    }

    const m = maszynaRef.current;

    /* Faza „pobierz”: bierzemy pierwszą kartę z ręki i robimy miejsce
       na końcu talonu (dziura), do którego będą przesuwane karty */
    if (m.faza === 'bezczynnosc') {
      const karta = stan.reka[0];
      m.j = stan.talon.length - 1; // ostatni indeks posortowanej części
      m.faza = 'porownanie';
      setLinia(1);
      setKlucz(karta);
      setReka((r) => r.slice(1));
      setTalon((t) => [...t, null]);
      setPodpis(`🃏 Biorę kartę ${karta.wartosc} z ręki — szukam dla niej miejsca w talonie…`);
      setZaznaczone([karta.id]);
      dzwiek('podnies');
      setTyk((t) => t + 1);
      return;
    }

    /* Faza „porównanie”: klucz kontra karta talonu wskazana przez j */
    if (m.faza === 'porownanie') {
      const karta = stan.klucz;
      if (m.j < 0) {
        m.faza = 'wstawienie';
        setPodpis(`⬅ ${karta.wartosc} jest mniejsze od wszystkich — trafi na początek talonu.`);
        setTyk((t) => t + 1);
        return;
      }
      const inna = stan.talon[m.j];
      setPorownania((p) => p + 1);
      setLinia(3);
      setZaznaczone([karta.id, inna.id]);
      if (karta.wartosc < inna.wartosc) {
        setPodpis(`🔍 Porównuję ${karta.wartosc} z ${inna.wartosc} → przesuwam ${inna.wartosc} w prawo`);
        m.faza = 'przesuniecie';
      } else {
        setPodpis(
          `🔍 Porównuję ${karta.wartosc} z ${inna.wartosc} → ${inna.wartosc} jest mniejsze lub równe, wstawiam ${karta.wartosc} za nim`
        );
        m.faza = 'wstawienie';
      }
      dzwiek('porownaj');
      setTyk((t) => t + 1);
      return;
    }

    /* Faza „przesuniecie”: karta talonu wędruje o jedno miejsce w prawo,
       dziura przeskakuje w lewo */
    if (m.faza === 'przesuniecie') {
      setTalon((t) => {
        const kopia = [...t];
        kopia[m.j + 1] = kopia[m.j];
        kopia[m.j] = null;
        return kopia;
      });
      setPrzesuniecia((p) => p + 1);
      setLinia(4);
      m.j -= 1;
      m.faza = 'porownanie';
      dzwiek('przesun');
      setTyk((t) => t + 1);
      return;
    }

    /* Faza „wstawienie”: klucz wypełnia dziurę — talon nadal posortowany */
    if (m.faza === 'wstawienie') {
      const karta = stan.klucz;
      setTalon((t) => {
        const kopia = [...t];
        kopia[m.j + 1] = karta;
        return kopia;
      });
      setKlucz(null);
      setLinia(6);
      setZaznaczone([]);
      setPodpis(`✅ Wstawiam ${karta.wartosc} w wolne miejsce — talon nadal posortowany!`);
      dzwiek('upusc');
      m.faza = 'bezczynnosc';
      if (stan.reka.length === 0) {
        setUkonczoneAuto(true);
        setTimeout(() => zakonczGreRef.current(), 900);
      }
      setTyk((t) => t + 1);
      return;
    }
  }

  const krokAutoRef = useRef(krokAuto);
  krokAutoRef.current = krokAuto;

  /* Taktowanie auto-gry: po każdym kroku stan się zmienia i efekt
     uruchamia kolejny timeout z wybraną prędkością */
  useEffect(() => {
    if (!auto || zakonczona) return;
    const timer = setTimeout(() => krokAutoRef.current(), CZASY_KROKU[predkosc]);
    return () => clearTimeout(timer);
  }, [auto, zakonczona, predkosc, talon, reka, klucz, tyk]);

  /* ── Włącz / wyłącz auto-grę ───────────────────────────────────── */
  function przelaczAuto() {
    if (zakonczona || talon.length === 0) return;
    if (auto) {
      /* Zatrzymanie: klucz wraca do ręki, dziura znika z talonu */
      const stan = stanRef.current;
      if (stan.klucz) {
        const karta = stan.klucz;
        setReka((r) => [karta, ...r]);
      }
      setKlucz(null);
      setTalon((t) => t.filter(Boolean));
      setZaznaczone([]);
      maszynaRef.current = { faza: 'bezczynnosc', j: -1 };
      setLinia(-1);
      setAuto(false);
      setPodpis('⏸️ Auto-gra zatrzymana — przejmij sterowanie: przeciągnij kartę z ręki do talonu.');
    } else {
      setGapPodpowiedzi(null);
      setAuto(true);
      setPodpis('🤖 Auto-gra włączona — algorytm sortuje karty krok po kroku.');
    }
  }

  /* ── Podpowiedź: gdzie powinna trafić aktualna karta ──────────── */
  function pokazPodpowiedz() {
    const stan = stanRef.current;
    if (stan.auto || stan.zakonczona || stan.reka.length === 0) return;
    const karta = stan.reka[0];
    const g = stan.talon.filter((k) => k && k.wartosc < karta.wartosc).length;
    setPodpowiedzi((p) => p + 1);
    setGapPodpowiedzi(g);
    setLinia(3);
    const za = g > 0 ? stan.talon[g - 1].wartosc : null;
    setPodpis(
      za !== null
        ? `💡 Podpowiedź: karta ${karta.wartosc} powinna trafić za kartę ${za} — w podświetlone miejsce.`
        : `💡 Podpowiedź: karta ${karta.wartosc} jest najmniejsza — trafia na początek talonu.`
    );
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => setGapPodpowiedzi(null), 3500);
  }

  /* ── Przełącznik dźwięku ───────────────────────────────────────── */
  function przelaczDzwiek() {
    const nastepny = !dzwiekWlaczony;
    setDzwiekWlaczony(nastepny);
    ustawDzwiek(nastepny);
  }

  /* ── Obliczenia pomocnicze do ekranu końcowego ─────────────────── */
  const minimum = optimum.porownania + optimum.przesuniecia;
  const wynik = porownania + przesuniecia;
  let gwiazdki = 1;
  if (minimum > 0 && bledy === 0 && wynik <= minimum) gwiazdki = 3;
  else if (minimum > 0 && wynik <= Math.round(minimum * 1.35) + 3) gwiazdki = 2;

  return (
    <div className="app">
      {/* Nagłówek z krótką instrukcją */}
      <header className="naglowek">
        <h1>🃏 Sortowanie przez wstawianie</h1>
        <p className="podtytul">
          Przenoś karty z <b>ręki</b> do <b>talonu</b> tak, aby talon był zawsze posortowany —
          dokładnie tak działa algorytm <i>insertion sort</i>!
        </p>
      </header>

      {/* Panel sterowania */}
      <section className="panel sterowanie">
        <div className="grupa">
          <label htmlFor="poziom">Poziom:</label>
          <select id="poziom" value={poziom} onChange={(e) => nowaGra(Number(e.target.value))}>
            {POZIOMY.map((p) => (
              <option key={p.wartosc} value={p.wartosc}>
                {p.nazwa}
              </option>
            ))}
          </select>
          <button className="przycisk glowny" onClick={() => nowaGra(poziom)}>
            🎲 Nowa gra
          </button>
        </div>
        <div className="grupa">
          <button
            className="przycisk"
            onClick={pokazPodpowiedz}
            disabled={auto || zakonczona || reka.length === 0}
          >
            💡 Podpowiedź
          </button>
          <button
            className={`przycisk ${auto ? 'stop' : 'fioletowy'}`}
            onClick={przelaczAuto}
            disabled={zakonczona || talon.length === 0}
          >
            {auto ? '⏸️ Zatrzymaj auto-grę' : '🤖 Auto-gra'}
          </button>
        </div>
        <div className="grupa">
          <label htmlFor="predkosc">⚡ Prędkość:</label>
          <input
            id="predkosc"
            type="range"
            min="0"
            max="4"
            step="1"
            value={predkosc}
            disabled={!auto}
            onChange={(e) => setPredkosc(Number(e.target.value))}
          />
        </div>
        <div className="grupa">
          <button className="przycisk maly" onClick={przelaczDzwiek}>
            {dzwiekWlaczony ? '🔊 Dźwięk' : '🔇 Cicho'}
          </button>
        </div>
      </section>

      {/* Liczniki punktów i cel (minimum teoretyczne) */}
      <section className="statystyki">
        <span className="odcinek">
          📊 Porównania: <b>{porownania}</b>
        </span>
        <span className="odcinek">
          🔁 Przesunięcia: <b>{przesuniecia}</b>
        </span>
        <span className="odcinek">
          ❌ Błędy: <b>{bledy}</b>
        </span>
        <span className="odcinek">
          💡 Podpowiedzi: <b>{podpowiedzi}</b>
        </span>
        <span className="odcinek cel">
          🎯 Cel: <b>{minimum}</b> operacji ({optimum.inwersje} inwersji)
        </span>
      </section>

      {/* Plansza na canvasie */}
      <PlanszaCanvas
        talon={talon}
        reka={reka}
        klucz={klucz}
        zablokowana={auto || zakonczona}
        zaznaczone={zaznaczone}
        gapPodpowiedzi={gapPodpowiedzi}
        wstrzas={wstrzas}
        onWstaw={wstawRecznie}
      />

      {/* Podpis dydaktyczny — co właśnie się stało */}
      <div className="podpis" key={podpis}>
        💬 {podpis}
      </div>

      {/* Pseudokod + krótkie wyjaśnienie */}
      <section className="panel-dol">
        <PanelPseudokodu aktywnaLinia={linia} />
        <div className="panel wyjasnienie">
          <h3>🧠 Jak to działa?</h3>
          <p>
            Insertion sort buduje posortowaną część tablicy krok po kroku. Bierzemy pierwszą
            nieposortowaną kartę (<b>klucz</b>) i porównujemy ją z kartami talonu od prawej do
            lewej. Każda karta większa od klucza przesuwa się o jedno miejsce w prawo, a klucz
            wskakuje w powstale wolne miejsce.
          </p>
          <p>
            Liczba przesunięć potrzebnych do posortowania całej talii to <b>liczba inwersji</b> —
            im mniej inwersji, tym talia bliżej uporządkowania. Spróbuj osiągnąć wynik równy
            minimum i zdobyć 3 gwiazdki! ⭐
          </p>
        </div>
      </section>

      {/* Ekran końcowy */}
      {zakonczona && ekranWidoczny && (
        <EkranKoncowy
          porownania={porownania}
          przesuniecia={przesuniecia}
          bledy={bledy}
          podpowiedzi={podpowiedzi}
          optimum={optimum}
          czas={czas ?? 0}
          gwiazdki={gwiazdki}
          trybAuto={ukonczoneAuto}
          onZagrajPonownie={() => nowaGra(poziom)}
          onZamknij={() => setEkranWidoczny(false)}
        />
      )}
    </div>
  );
}
