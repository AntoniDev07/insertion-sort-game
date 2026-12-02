/* ────────────────────────────────────────────────────────────────────
   dzwieki.js — proste dźwięki generowane przez Web Audio API
   (bez plików audio — wszystko syntezowane oscylatorami).
   Dźwięk jest opcjonalny: można go wyciszyć przyciskiem w interfejsie.
   ──────────────────────────────────────────────────────────────────── */

let kontekst = null; // kontekst audio tworzony dopiero po pierwszej interakcji
let wlaczony = true; // globalny przełącznik dźwięku

/* Włącza / wyłącza dźwięki (wywoływane z przycisku w UI) */
export function ustawDzwiek(czyWlaczony) {
  wlaczony = czyWlaczony;
}

/* Odtwarza pojedynczy ton o zadanej częstotliwości i czasie trwania */
function ton(czestotliwosc, trwanie, typ, glosnosc, opoznienie = 0) {
  const start = kontekst.currentTime + opoznienie;
  const oscylator = kontekst.createOscillator();
  const wzmocnienie = kontekst.createGain();
  oscylator.type = typ;
  oscylator.frequency.value = czestotliwosc;
  /* Krótka obwiednia: łagodne wejście i wyjście, żeby nie było „klikania” */
  wzmocnienie.gain.setValueAtTime(0.0001, start);
  wzmocnienie.gain.exponentialRampToValueAtTime(glosnosc, start + 0.012);
  wzmocnienie.gain.exponentialRampToValueAtTime(0.0001, start + trwanie);
  oscylator.connect(wzmocnienie).connect(kontekst.destination);
  oscylator.start(start);
  oscylator.stop(start + trwanie + 0.05);
}

/* Odtwarza efekt dźwiękowy o podanej nazwie */
export function dzwiek(rodzaj) {
  if (!wlaczony) return;
  try {
    if (!kontekst) {
      const KontekstAudio = window.AudioContext || window.webkitAudioContext;
      kontekst = new KontekstAudio();
    }
    if (kontekst.state === 'suspended') kontekst.resume();
    switch (rodzaj) {
      case 'podnies': // podniesienie karty z ręki
        ton(540, 0.09, 'triangle', 0.12);
        break;
      case 'porownaj': // porównanie dwóch kart
        ton(760, 0.07, 'sine', 0.1);
        break;
      case 'przesun': // przesunięcie karty w talonie
        ton(420, 0.08, 'sine', 0.1);
        break;
      case 'upusc': // poprawne wstawienie karty
        ton(620, 0.1, 'triangle', 0.14);
        ton(880, 0.12, 'sine', 0.1, 0.07);
        break;
      case 'blad': // próba wstawienia w złe miejsce
        ton(200, 0.22, 'sawtooth', 0.1);
        ton(150, 0.25, 'sawtooth', 0.08, 0.09);
        break;
      case 'wygrana': // fanfara na koniec gry
        [523, 659, 784, 1047].forEach((f, i) => ton(f, 0.18, 'triangle', 0.14, i * 0.12));
        break;
      default:
        break;
    }
  } catch (e) {
    /* Dźwięk jest opcjonalny — brak wsparcia przeglądarki ignorujemy */
  }
}
