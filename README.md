# 🃏 Insertion Sort — gra karciana (React + Canvas)

Interaktywna gra, która uczy algorytmu **sortowania przez wstawianie (insertion sort)**
poprzez zabawę. Lewa, zielona część planszy to **talon** (posortowane karty),
prawa, pomarańczowa to **ręka** (nieposortowane karty). Gracz przenosi po jednej
karcie z ręki do właściwego miejsca w talonie — przeciągając ją albo klikając
w docelową pozycję.

## Uruchomienie

```bash
npm install
npm run dev      # serwer deweloperski (domyślnie http://localhost:5173)
npm run build    # wersja produkcyjna w katalogu dist/
npm run preview  # podgląd wersji produkcyjnej
```

## Mechanika gry

- **Nowa gra** — losuje talię; poziomy trudności: 6 / 10 / 15 kart.
- Karty w talonie (posortowane) mają inne kolory niż karty w ręce.
- Podczas wstawiania karty animowane jest przesuwanie kart, które trzeba
  odsunąć o jedno miejsce („dziura” wędruje w lewo).
- Liczniki: **porównania**, **przesunięcia**, **błędy**, **podpowiedzi**.
- Na końcu gra pokazuje wynik, **minimalną możliwą liczbę operacji**
  (wyliczoną z liczby inwersji) i przyznaje **1–3 gwiazdki**.

## Elementy dydaktyczne

- Podpis na dole opisuje każde zdarzenie, np. „Porównuję 7 z 4 → przesuwam 4 w prawo”.
- **Pokaż podpowiedź** — podświetla miejsce, gdzie powinna trafić aktualna karta.
- **Auto-gra** — algorytm sortuje sam, krok po kroku, z regulacją prędkości.
- Panel z **pseudokodem** insertion sort z podświetlaną aktualną linią.
- Opcjonalne dźwięki (Web Audio API — generowane, bez plików audio).

## Struktura projektu

```
index.html                     – strona startowa
src/
  main.jsx                     – punkt wejścia React
  App.jsx                      – logika gry, stan, tryb auto-gry
  styl.css                     – oprawa graficzna
  logikaGry.js                 – generowanie talii, inwersje, minimum operacji
  dzwieki.js                   – efekty dźwiękowe (Web Audio API)
  components/
    PlanszaCanvas.jsx          – plansza na <canvas>: rysowanie, animacje, drag & drop
    PanelPseudokodu.jsx        – pseudokod z podświetlaną linią
    EkranKoncowy.jsx           – gratulacje, statystyki, gwiazdki
```

## Technologia

React 18 + Vite, plansza rysowana na `<canvas>` (pętla `requestAnimationFrame`),
drag & drop oparty na zdarzeniach wskaźnika (mysz i dotyk), dźwięki Web Audio API.
