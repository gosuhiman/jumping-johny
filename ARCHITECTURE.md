# Jumping Johny

## Uruchamianie i sprawdzanie

Użyj Node 22.13+ lub nowszej linii LTS i `npm ci`. Gra działa w przeglądarce bez serwera aplikacji.

- `npm run dev` uruchamia Vite.
- `npm test` sprawdza trasy, skróty, ruch i kolizje w Node.
- `npm run build -- --base=./` najpierw sprawdza moduły TypeScript w trybie ścisłym, potem pakuje grę z relatywnymi ścieżkami w `dist/`.
- `npm run models` generuje lokalne pliki GLB. Uruchom po zmianie `scripts/models.js` i zapisz razem generator i zmienione modele. Generowanie jest oddzielone od zwykłego buildu.

## Jak dodać poziom

Wpis w `islands` w pliku `src/levels.ts` ustala położenie, kolor i nazwę wyspy. Dodaj dekoracje w `landscape` w `src/worldMap.js`. Mosty powstają automatycznie na podstawie `next`. Zegar przejść w `src/transitions.ts` zatrzymuje symulację na czas podróży i przełącza sceny przy pełnym wygaszeniu.

1. W `src/levels.ts` wybierz rodzinę. Prosta trasa z punktami odrodzenia to `courses`. Trasa z wysokościami, liną i wspinaniem to `stages`. Dodaj identyfikator, opis, skrót i następnik. Zmień też pole `next` poprzednika. Test przechodzi cały łańcuch od łąki i wykrywa cykle, osierocone poziomy i powtórzone skróty.
2. Przy prostej trasie zarejestruj grupę Three.js w `tracks` i wynik konstruktora w `routes` w `main.js`. Pierwsza i ostatnia powierzchnia są odpowiednio startem i metą. Dobierz duchom istniejące platformy. Przy trasie wielopoziomowej `treetops.js` tworzy i zapamiętuje mapę przy pierwszym wejściu. Obecne odnogi Morze i Kwas współdzielą układ. Przed kolejną odnogą wydziel jej reguły z `adventure.js`, gdzie dziś każda odmiana poza morzem dziedziczy kwas.
3. Model i kolizję umieść względem tego samego obiektu `platform`. Oś trasy rośnie w kierunku ujemnego Z. W `Surface` przedział `a…b` opisuje odległość od startu, `h` to wierzch, `width` to pełna szerokość. Wysokość postaci jest mierzona od stóp. `platforms.ts` korzysta z aktualnego położenia i widoczności. Przesuń stojącego gracza o przesunięcie podłoża przed ruchem własnym.
4. Materiały GLB i wzory desek są w `models.js`. Przy innym wyglądzie tej samej siatki sklonuj materiał. Zachowaj nazwy kości sprawdzane przez `animation.ts`.
5. Sprawdź wejście z poprzedniej mapy, powrót po upadku, ponowne wejście skrótem, obie krawędzie, skok po skosie i sterowanie po wyjściu z koszyka. Dla zespołu otwórz dwie karty tego samego adresu w jednym profilu i w obu włącz G. Sprawdź również rozłączenie podczas ruchu.

## Wynik przeglądu

- **Przejścia i symulacja.** Kolejność map była powiązana z numerami tablic, a wejście do lasu resetowało Krainę Macek. Teraz przejścia korzystają z identyfikatorów i wspólnego resetu. Wspólne obliczenia kroku i opadania zapobiegają rozbieżnościom przy ruchu po skosie. Zjeżdżalnia ma własny cykl wejścia, aktualizacji i anulowania w `slide.js`.
- **Renderowanie.** `render.ts` zarządza kamerą, światłem, cieniami i podstawowymi bryłami. `animation.ts` steruje kośćmi i pozą przesyłaną między kartami. Dane tymczasowe animacji należą do konkretnego egzemplarza postaci. Współdzielone materiały były przyczyną przenoszenia koloru paska na Cień. Generator rozdziela biblioteki modeli, a części różnych strojów mają osobne nazwy.
- **Sterowanie.** `team.js` używa BroadcastChannel. Lokalna klawiatura i każdy uczestnik mają oddzielne zbiory klawiszy. Po usunięciu uczestnika znikają tylko jego wejścia. Kanał działa w obrębie tego samego profilu i originu. Minigra w `index.html` działa również podczas pobierania modułów gry.
- **Pozostałe ryzyko.** TypeScript obejmuje rdzeń, renderer i animacje. Wywołania z JS nadal wymagają sprawdzenia w przeglądarce. `main.js` nadal łączy HUD, sterowanie, przeciwników i budowanie pierwszych map. Największą korzyść przy kolejnej mapie da przeniesienie specjalnych reguł Krainy Macek i chmur do własnych modułów oraz objęcie ich testami. Pierwsze cztery mapy i wszystkie GLB nadal są ładowane na początku. Przed rozbudową biblioteki modeli warto zmierzyć czas pierwszej klatki i pamięć GPU po kilku przejściach. Pamięć podręczna odwiedzonych map nie ma jeszcze limitu.
