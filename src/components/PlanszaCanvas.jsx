import { useEffect, useRef } from 'react';
import { dzwiek } from '../dzwieki.js';

/* ────────────────────────────────────────────────────────────────────
   PlanszaCanvas.jsx — plansza gry rysowana na <canvas>.
   Odpowiada za:
   • rysowanie talonu (posortowanego) i ręki (nieposortowanej),
   • płynne animacje przesuwania kart (lerp w pętli requestAnimationFrame),
   • drag & drop karty wskaźnikiem (mysz / palec),
   • wstawianie karty kliknięciem w docelową pozycję,
   • podświetlanie szczeliny podczas przeciągania, podpowiedzi,
     porównywanych kart i „dziury” powstającej przy przesuwaniu kart.
   Komponent jest „głupi”: stan gry przekazuje rodzic (App),
   tu żyje tylko animacja i obsługa wskaźnika.
   ──────────────────────────────────────────────────────────────────── */

/* Prostokąt z zaokrąglonymi rogami (własna implementacja, bez zależności) */
function zaokraglonyProstokat(ctx, x, y, szer, wys, r) {
  const rr = Math.min(r, szer / 2, wys / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + szer, y, x + szer, y + wys, rr);
  ctx.arcTo(x + szer, y + wys, x, y + wys, rr);
  ctx.arcTo(x, y + wys, x, y, rr);
  ctx.arcTo(x, y, x + szer, y, rr);
  ctx.closePath();
}

/* Oblicza układ planszy: szerokość slotu, pozycje startowe, rozmiary kart.
   Sloty są wspólne dla talonu i ręki (razem zajmują całą szerokość),
   dzięki czemu w miarę postępu gry granica talon/ręka przesuwa się w prawo. */
function obliczUklad(szer, wys, talon, reka, klucz) {
  const liczbaKart = talon.filter(Boolean).length + reka.length + (klucz ? 1 : 0);
  const margines = 16;
  const slot = Math.min(92, Math.max(22, (szer - margines * 2) / Math.max(liczbaKart, 1)));
  const startX = (szer - liczbaKart * slot) / 2;
  const kartaW = slot - Math.max(4, slot * 0.14);
  const kartaH = Math.max(44, Math.min(78, slot * 1.02));
  const srodekY = wys * 0.58;
  return {
    liczbaKart,
    slot,
    startX,
    kartaW,
    kartaH,
    srodekY,
    granicaTalonu: startX + talon.length * slot,
  };
}

/* Zwraca indeks szczeliny (0..dlTalonu) najbliższej pozycji x, albo null */
function szczelinaPodX(uklad, x, dlTalonu) {
  const g = Math.round((x - uklad.startX) / uklad.slot);
  return g >= 0 && g <= dlTalonu ? g : null;
}

/* Rysuje pojedynczą kartę z numerem */
function rysujKarte(ctx, x, y, kartaW, kartaH, wartosc, stan, podswietlona, teraz) {
  let kolor1;
  let kolor2;
  let obramowanie;
  let tekst;
  if (stan === 'przenoszona') {
    kolor1 = '#ddd6fe';
    kolor2 = '#8b5cf6';
    obramowanie = '#6d28d9';
    tekst = '#ffffff';
  } else if (stan === 'talon') {
    kolor1 = '#bbf7d0';
    kolor2 = '#22c55e';
    obramowanie = '#15803d';
    tekst = '#052e16';
  } else {
    kolor1 = '#fde68a';
    kolor2 = '#f59e0b';
    obramowanie = '#b45309';
    tekst = '#451a03';
  }
  const px = x - kartaW / 2;
  const py = y - kartaH / 2;

  ctx.save();
  if (stan === 'przenoszona') {
    ctx.shadowColor = 'rgba(76, 29, 149, 0.45)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 6;
  } else {
    ctx.shadowColor = 'rgba(15, 23, 42, 0.18)';
    ctx.shadowBlur = 6;
    ctx.shadowOffsetY = 3;
  }
  const gradient = ctx.createLinearGradient(px, py, px, py + kartaH);
  gradient.addColorStop(0, kolor1);
  gradient.addColorStop(1, kolor2);
  zaokraglonyProstokat(ctx, px, py, kartaW, kartaH, 10);
  ctx.fillStyle = gradient;
  ctx.fill();
  ctx.restore();

  zaokraglonyProstokat(ctx, px, py, kartaW, kartaH, 10);
  ctx.strokeStyle = obramowanie;
  ctx.lineWidth = 2;
  ctx.stroke();

  /* Pulsująca obwódka karty aktualnej (tej, którą trzeba przenieść) */
  if (stan === 'aktualna' || stan === 'przenoszona') {
    const alpha = 0.55 + 0.45 * Math.sin(teraz / 250);
    zaokraglonyProstokat(ctx, px - 4, py - 4, kartaW + 8, kartaH + 8, 13);
    ctx.strokeStyle = `rgba(14, 165, 233, ${alpha.toFixed(3)})`;
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  /* Żółta obwódka porównywanych kart (tryb auto-gry) */
  if (podswietlona) {
    zaokraglonyProstokat(ctx, px - 3, py - 3, kartaW + 6, kartaH + 6, 12);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 4;
    ctx.stroke();
  }

  /* Numer karty */
  const rozmiarPisma = Math.max(11, Math.min(26, kartaW * 0.45));
  ctx.font = `bold ${rozmiarPisma}px ui-sans-serif, system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = tekst;
  ctx.fillText(String(wartosc), x, y + 1);
}

/* Rysuje pusty slot — „dziurę” powstałą po przesunięciu kart w prawo */
function rysujDziure(ctx, x, y, kartaW, kartaH) {
  zaokraglonyProstokat(ctx, x - kartaW / 2, y - kartaH / 2, kartaW, kartaH, 10);
  ctx.setLineDash([5, 4]);
  ctx.strokeStyle = 'rgba(100, 116, 139, 0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(100, 116, 139, 0.45)';
  ctx.font = 'bold 16px system-ui';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('?', x, y + 1);
}

/* Główna funkcja rysująca całą planszę (wywoływana w każdej klatce) */
function rysuj(ctx, szer, wys, props, mapa, drag, wstrzasOffset, teraz) {
  const { talon, reka, klucz, zablokowana, zaznaczone, gapPodpowiedzi } = props;
  const uklad = obliczUklad(szer, wys, talon, reka, klucz);
  const { slot, startX, kartaW, kartaH, srodekY, liczbaKart } = uklad;
  const podswietlone = new Set(zaznaczone);
  const H = reka.length;

  /* Tło planszy */
  const tlo = ctx.createLinearGradient(0, 0, 0, wys);
  tlo.addColorStop(0, '#eef2ff');
  tlo.addColorStop(1, '#fdf4ff');
  ctx.fillStyle = tlo;
  ctx.fillRect(0, 0, szer, wys);

  const regionY = srodekY - kartaH / 2 - 12;
  const regionH = kartaH + 24;
  const etykietaY = regionY - 10;

  /* Region talonu (posortowany) */
  if (talon.length > 0) {
    zaokraglonyProstokat(ctx, startX - 6, regionY, talon.length * slot + 12, regionH, 14);
    ctx.fillStyle = 'rgba(34, 197, 94, 0.10)';
    ctx.fill();
    ctx.setLineDash([7, 5]);
    ctx.strokeStyle = 'rgba(22, 163, 74, 0.55)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#15803d';
    ctx.font = 'bold 13px system-ui';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('✔ TALON (posortowany)', startX, etykietaY);
  }

  /* Region ręki (nieposortowane karty) */
  if (H > 0) {
    const rekaX = startX + (liczbaKart - H) * slot;
    zaokraglonyProstokat(ctx, rekaX - 6, regionY, H * slot + 12, regionH, 14);
    ctx.fillStyle = 'rgba(245, 158, 11, 0.12)';
    ctx.fill();
    ctx.setLineDash([7, 5]);
    ctx.strokeStyle = 'rgba(217, 119, 6, 0.55)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#b45309';
    ctx.font = 'bold 13px system-ui';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('🃏 RĘKA (nieposortowana)', rekaX, etykietaY);
  }

  /* Podświetlenie szczeliny, nad którą trzymamy przeciąganą kartę */
  if (drag.aktywne && drag.ruszono) {
    const g = szczelinaPodX(uklad, drag.x, talon.length);
    if (g !== null) {
      const gx = startX + g * slot;
      const alpha = 0.45 + 0.35 * Math.sin(teraz / 120);
      ctx.fillStyle = `rgba(59, 130, 246, ${alpha.toFixed(3)})`;
      zaokraglonyProstokat(ctx, gx - 4, regionY + 4, 8, regionH - 8, 4);
      ctx.fill();
    }
  }

  /* Podpowiedź: pulsujący zielony wskaźnik nad właściwą szczeliną */
  if (gapPodpowiedzi !== null && gapPodpowiedzi !== undefined) {
    const gx = startX + gapPodpowiedzi * slot;
    const alpha = 0.5 + 0.5 * Math.sin(teraz / 200);
    ctx.fillStyle = `rgba(16, 185, 129, ${(0.35 + 0.4 * alpha).toFixed(3)})`;
    zaokraglonyProstokat(ctx, gx - 5, regionY + 4, 10, regionH - 8, 5);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(gx - 11, regionY - 18);
    ctx.lineTo(gx + 11, regionY - 18);
    ctx.lineTo(gx, regionY - 5);
    ctx.closePath();
    ctx.fillStyle = `rgba(5, 150, 105, ${(0.55 + 0.45 * alpha).toFixed(3)})`;
    ctx.fill();
  }

  /* „Dziury” w talonie (powstają, gdy auto-gra przesuwa karty w prawo) */
  talon.forEach((karta, i) => {
    if (!karta) {
      rysujDziure(ctx, startX + i * slot + slot / 2, srodekY, kartaW, kartaH);
    }
  });

  /* Karty talonu, ręki i wzniesiona karta-klucz (rysowane od dołu) */
  const doRysowania = [];
  mapa.forEach((pozycja, id) => {
    const wTalonie = talon.findIndex((k) => k && k.id === id);
    const wRece = reka.findIndex((k) => k.id === id);
    let stan = 'reka';
    if (wTalonie >= 0) stan = 'talon';
    if (klucz && klucz.id === id) stan = 'aktualna';
    else if (wRece === 0 && !zablokowana) stan = 'aktualna';
    if (drag.aktywne && drag.id === id) stan = 'przenoszona';
    doRysowania.push({ id, pozycja, stan, drag: drag.aktywne && drag.id === id });
  });
  /* Karta przeciągana zawsze na wierzchu */
  doRysowania.sort((a, b) => Number(a.drag) - Number(b.drag));
  /* Wstrząs przy błędzie dotyczy aktualnej karty (tej, którą umieszczaliśmy) */
  const aktualnaId = klucz ? klucz.id : reka.length > 0 ? reka[0].id : null;
  doRysowania.forEach(({ id, pozycja, stan }) => {
    const karta =
      talon.find((k) => k && k.id === id) ||
      reka.find((k) => k.id === id) ||
      klucz;
    if (!karta) return;
    const x = id === aktualnaId ? pozycja.x + wstrzasOffset : pozycja.x;
    rysujKarte(
      ctx,
      x,
      pozycja.y,
      kartaW,
      kartaH,
      karta.wartosc,
      stan,
      podswietlone.has(id),
      teraz
    );
  });

  /* Podpowiedź interakcji pod aktualną kartą (gdy gracz ma ruszać sam) */
  if (!zablokowana && reka.length > 0 && !drag.aktywne) {
    const p = mapa.get(reka[0].id);
    if (p) {
      ctx.fillStyle = 'rgba(71, 85, 105, 0.85)';
      ctx.font = '12px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText('⬅ przeciągnij do talonu lub kliknij miejsce', p.x, srodekY + kartaH / 2 + 22);
    }
  }
}

export default function PlanszaCanvas({
  talon,
  reka,
  klucz,
  zablokowana,
  zaznaczone,
  gapPodpowiedzi,
  wstrzas,
  onWstaw,
}) {
  const plotnoRef = useRef(null); // element <canvas>
  const kontenerRef = useRef(null); // kontener (do pomiaru szerokości)
  const pozycjeRef = useRef(new Map()); // bieżące pozycje kart (dla animacji)
  const dragRef = useRef({ aktywne: false, id: null, ruszono: false, dx: 0, dy: 0, x: 0, y: 0 });
  const klikRef = useRef(null); // śledzenie kliknięcia (wstawianie bez przeciągania)
  const wskaznikRef = useRef({ x: 0, y: 0 });
  const wstrzasDoRef = useRef(0); // do kiedy trwa animacja „wstrząsu” przy błędzie

  /* Najświeższe właściwości dostępne wewnątrz pętli animacji */
  const propsRef = useRef({});
  propsRef.current = { talon, reka, klucz, zablokowana, zaznaczone, gapPodpowiedzi, wstrzas, onWstaw };

  /* Przy nowym błędzie uruchamiamy wstrząs aktualnej karty */
  useEffect(() => {
    if (wstrzas > 0) wstrzasDoRef.current = performance.now() + 450;
  }, [wstrzas]);

  /* Pętla animacji: skalowanie canvasa, aktualizacja pozycji kart, rysowanie */
  useEffect(() => {
    const canvas = plotnoRef.current;
    const ctx = canvas.getContext('2d');
    let ramka;
    const klatka = (teraz) => {
      const props = propsRef.current;
      const rect = kontenerRef.current.getBoundingClientRect();
      const szer = rect.width;
      const wys = rect.height;
      const dpr = window.devicePixelRatio || 1;
      if (canvas.width !== Math.round(szer * dpr) || canvas.height !== Math.round(wys * dpr)) {
        canvas.width = Math.round(szer * dpr);
        canvas.height = Math.round(wys * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const uklad = obliczUklad(szer, wys, props.talon, props.reka, props.klucz);
      const { slot, startX, srodekY, liczbaKart } = uklad;
      const H = props.reka.length;

      /* Pozycje docelowe wszystkich kart */
      const docelowe = new Map();
      props.talon.forEach((karta, i) => {
        if (karta) {
          docelowe.set(karta.id, { x: startX + i * slot + slot / 2, y: srodekY });
        }
      });
      props.reka.forEach((karta, i) => {
        const slotRyki = liczbaKart - H + i;
        docelowe.set(karta.id, { x: startX + slotRyki * slot + slot / 2, y: srodekY });
      });
      if (props.klucz) {
        /* Karta „w ręce algorytmu” — uniesiona nad dziurą w talonie */
        const slotKlucza = liczbaKart - H - 1;
        docelowe.set(props.klucz.id, { x: startX + slotKlucza * slot + slot / 2, y: srodekY - 30 });
      }

      /* Animacja: karta przeciągana podąża za wskaźnikiem, reszta płynnie
         dąży (lerp) do pozycji docelowej — to daje efekt odsuwania kart */
      const drag = dragRef.current;
      const wstrzas = teraz < wstrzasDoRef.current ? Math.sin(teraz / 28) * 7 : 0;
      const mapa = pozycjeRef.current;
      docelowe.forEach((cel, id) => {
        let poz = mapa.get(id);
        if (!poz) {
          /* Nowa karta „wpada” z góry — ładne wejście na początku gry */
          poz = { x: cel.x, y: cel.y - 60 };
        }
        if (drag.aktywne && drag.id === id) {
          poz.x = wskaznikRef.current.x - drag.dx;
          poz.y = wskaznikRef.current.y - drag.dy;
        } else {
          poz.x += (cel.x - poz.x) * 0.18;
          poz.y += (cel.y - poz.y) * 0.18;
        }
        mapa.set(id, poz);
      });
      /* Sprzątanie pozycji kart, które już nie istnieją */
      for (const id of Array.from(mapa.keys())) {
        if (!docelowe.has(id)) mapa.delete(id);
      }

      rysuj(ctx, szer, wys, props, mapa, { ...drag, x: wskaznikRef.current.x }, wstrzas, teraz);
      ramka = requestAnimationFrame(klatka);
    };
    ramka = requestAnimationFrame(klatka);
    return () => cancelAnimationFrame(ramka);
  }, []);

  /* Współrzędne wskaźnika względem canvasa */
  const wspolrzedne = (e) => {
    const rect = plotnoRef.current.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const ukladTeraz = () => {
    const rect = plotnoRef.current.getBoundingClientRect();
    const p = propsRef.current;
    return obliczUklad(rect.width, rect.height, p.talon, p.reka, p.klucz);
  };

  /* Początek przeciągania / zapis początku kliknięcia */
  const onPointerDown = (e) => {
    const props = propsRef.current;
    const { x, y } = wspolrzedne(e);
    wskaznikRef.current = { x, y };
    klikRef.current = { x, y };
    if (props.zablokowana) return;
    const uklad = ukladTeraz();
    const aktualna = props.reka[0];
    if (!aktualna) return;
    const poz = pozycjeRef.current.get(aktualna.id);
    if (
      poz &&
      Math.abs(x - poz.x) < uklad.kartaW / 2 + 8 &&
      Math.abs(y - poz.y) < uklad.kartaH / 2 + 10
    ) {
      dragRef.current = { aktywne: true, id: aktualna.id, ruszono: false, dx: x - poz.x, dy: y - poz.y, x, y };
      plotnoRef.current.setPointerCapture(e.pointerId);
      dzwiek('podnies');
    }
  };

  /* Ruch wskaźnika — aktualizacja pozycji przeciąganej karty */
  const onPointerMove = (e) => {
    const { x, y } = wspolrzedne(e);
    wskaznikRef.current = { x, y };
    const drag = dragRef.current;
    if (drag.aktywne) {
      const odleglosc = Math.hypot(x - klikRef.current.x, y - klikRef.current.y);
      if (odleglosc > 6) drag.ruszono = true;
      drag.x = x;
      drag.y = y;
    } else if (klikRef.current) {
      const odleglosc = Math.hypot(x - klikRef.current.x, y - klikRef.current.y);
      if (odleglosc > 8) klikRef.current = null;
    }
  };

  /* Koniec przeciągania: upuszczenie karty w szczelinie albo kliknięcie
     w docelową pozycję (bez przeciągania) */
  const onPointerUp = (e) => {
    const props = propsRef.current;
    const drag = dragRef.current;
    const { x, y } = wspolrzedne(e);
    const uklad = ukladTeraz();
    const wRzedzie = Math.abs(y - uklad.srodekY) < uklad.kartaH / 2 + 50;

    if (drag.aktywne) {
      const ruszono = drag.ruszono;
      dragRef.current = { aktywne: false, id: null, ruszono: false, dx: 0, dy: 0, x, y };
      if (ruszono && wRzedzie && !props.zablokowana) {
        const g = szczelinaPodX(uklad, x, props.talon.length);
        if (g !== null) props.onWstaw(g);
      }
    } else if (klikRef.current && !props.zablokowana && wRzedzie && x < uklad.granicaTalonu) {
      /* Kliknięcie (bez przeciągania) w okolicy talonu → wstaw kartę
         w najbliższą szczelinę */
      const g = szczelinaPodX(uklad, x, props.talon.length);
      if (g !== null) props.onWstaw(g);
    }
    klikRef.current = null;
  };

  return (
    <div className="plansza-kontener" ref={kontenerRef}>
      <canvas
        ref={plotnoRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerUp}
      />
    </div>
  );
}
