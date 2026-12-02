/* ────────────────────────────────────────────────────────────────────
   logikaGry.js — czyste funkcje pomocnicze (bez Reacta):
   • generowanie talii losowych, unikalnych kart
   • liczenie liczby inwersji (teoretyczne minimum przesunięć)
   • symulacja idealnego insertion sort (minimum porównań i przesunięć)
   ──────────────────────────────────────────────────────────────────── */

/* Generuje talię n kart o losowych, unikalnych wartościach 1–99.
   Każda karta ma stabilne, unikalne id — potrzebne do animacji na canvasie. */
export function wygenerujTalie(n) {
  const karty = [];
  let licznik = 0;
  while (karty.length < n) {
    const wartosc = 1 + Math.floor(Math.random() * 99);
    if (!karty.some((k) => k.wartosc === wartosc)) {
      karty.push({
        id: `karta-${licznik}-${wartosc}-${Math.random().toString(36).slice(2, 8)}`,
        wartosc,
      });
    }
    licznik++;
  }
  return karty;
}

/* Liczy inwersje — pary (i, j) takie, że i < j, a A[i] > A[j].
   Liczba inwersji == minimalna liczba przesunięć kart w insertion sort. */
export function policzInwersje(tablica) {
  const a = tablica.map((k) => k.wartosc);
  let inwersje = 0;
  for (let i = 0; i < a.length; i++) {
    for (let j = i + 1; j < a.length; j++) {
      if (a[i] > a[j]) inwersje++;
    }
  }
  return inwersje;
}

/* Symulacja idealnego (krok po kroku) insertion sort liniowego.
   Zwraca minimalną liczbę porównań i przesunięć dla danej talii —
   tyle operacji wykona algorytm, gdy każde porównanie doprowadzi
   wprost do właściwego miejsca wstawienia. */
export function symulujOptymalnie(talia) {
  const a = talia.map((k) => k.wartosc);
  let porownania = 0;
  let przesuniecia = 0;
  for (let i = 1; i < a.length; i++) {
    const klucz = a[i];
    let j = i - 1;
    let lokalnePrzesuniecia = 0;
    while (j >= 0 && a[j] > klucz) {
      a[j + 1] = a[j];
      j--;
      lokalnePrzesuniecia++;
    }
    a[j + 1] = klucz; /* wstawienie klucza w wolne miejsce */
    przesuniecia += lokalnePrzesuniecia;
    /* Jeśli pętla zatrzymała się na karcie (j >= 0), ostatnie porównanie
       „potwierdziło” miejsce → przesunięcia + 1. Jeśli klucz wypadł na
       początek (j < 0), każde porównanie od razu powodowało przesunięcie. */
    porownania += j >= 0 ? lokalnePrzesuniecia + 1 : lokalnePrzesuniecia;
  }
  return { porownania, przesuniecia };
}
