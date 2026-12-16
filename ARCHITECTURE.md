# Jumping Johny

Gra działa w przeglądarce bez serwera aplikacji. Kod gry, generator, testy i konfigurację Vite sprawdza TypeScript w trybie ścisłym. Używaj Node 24, tak jak w CI.

- `npm ci` instaluje wersje z pliku blokady. `npm run dev` uruchamia Vite.
- `npm test` sprawdza między innymi graf poziomów, kolizje, czas symulacji, komunikaty zespołu, modele GLB i animacje.
- `npm run build -- --base=./` uruchamia kontrolę typów i pakuje grę z relatywnymi ścieżkami w `dist/`.
- `npm run models` generuje pliki GLB. Po zmianie `scripts/models.ts` zapisz generator i modele razem.

## Jak dodać poziom

1. W `src/levels.ts` wybierz rodzinę. Prosta trasa z punktami odrodzenia należy do `courses`. Trasa z wysokościami, liną i wspinaniem należy do `stages`. Rozszerz odpowiedni typ identyfikatora, dodaj wpis z unikalnym skrótem i zmień `next` poprzednika. Tylko ostatni poziom ma `next: null`. Pole `public` decyduje o dostępności skrótu poza lokalnym podglądem.
2. Dodaj położenie, kolor i nazwę w `islands`. Dekoracje buduje `landscape` w `worldMap.ts`. Mosty wynikają z `next`. Sprawdź, czy wyspa mieści się w kadrze. `transitions.ts` zamraża rozgrywkę podczas podróży i podmienia scenę przy pełnym wygaszeniu.
3. Dla prostej trasy dodaj grupę Three.js i konstruktor do `layouts` w `courses.ts`. Dołącz grupę do sceny. Pierwsza i ostatnia powierzchnia to start i meta. Z listy platform powstają kolizje. Pola `ghostHomes`, `lives` i `setback` określają indeksy startowe duchów, liczbę żyć i cofnięcie po upadku. Pole `cloud` na platformie włącza znikanie i regenerację. Specjalne mechaniki mają osobne moduły, np. `purple.ts` i `slide.ts`.
4. Dla trasy wielopoziomowej wybierz jawnie wariant `honey`, `sea` albo `acid`. Wariant określa układ i reguły. `treetops.ts` tworzy stronę przy pierwszym wejściu. Liczbę, rytm i szerokość migających platform ustawia definicja poziomu. Nowe zachowanie dodaj jako osobny wariant z obsługą w konstruktorze. `adventure.ts` odpowiada za łódź, pobyt poza trasą i ataki. Powrót po trafieniu kwasem jest osobnym zdarzeniem, niezależnym od przejścia przez metę.
5. Umieść model i kolizję względem tego samego obiektu `platform`. Oś trasy rośnie w kierunku ujemnego Z. W `Surface` przedział `a…b` oznacza odległość od startu, `h` wierzch, `width` pełną szerokość. Pozycję gracza mierzymy od stóp. Przesuń stojącego gracza o przesunięcie podłoża przed ruchem własnym. `clock.ts` dzieli wolniejsze klatki na kroki do 20 ms i pomija czas powyżej 100 ms. Fizyka i zagrożenia dostają ten sam krok.
6. Sprawdź wejście z poprzedniej mapy, upadek, ponowne wejście skrótem, obie krawędzie, skok po skosie, działanie kamery i powrót z koszyka. Dla zespołu otwórz dwie karty tego samego adresu w jednym profilu i w obu włącz G. Sprawdź rozłączenie podczas ruchu i zmianę poziomu.

## Wynik przeglądu

| Obszar | Problem i wprowadzona zmiana |
| --- | --- |
| Komunikacja | Niepełna pozycja lub poza mogła uszkodzić animację. `teamProtocol.ts` sprawdza strukturę, skończoność liczb, granice i odbiorcę komend. `team.ts` ogranicza liczbę zdalnych modeli do siedmiu, rozdziela poziomy, czyści klawisze i zwalnia szkielety. Skok korzysta ze wspólnej funkcji bez syntetycznych zdarzeń klawiatury. |
| Start i zasoby | `bootstrap.ts` ładuje grę dynamicznie. Koszyk działa podczas pobierania, a błąd importu pokazuje przycisk ponowienia. `models.ts` i `modelParts.ts` sprawdzają wymagane elementy modeli. Osobne pakiety rdzenia i renderera Three.js pozwalają zachować je w pamięci podręcznej. |
| Stan gry | Ataki kwasu nie nadrabiają czasu po wyjściu z komnaty. Lądowanie zachowuje wysokość kontaktu. `clouds.ts` synchronizuje pasek, widoczność i kolizję. `effects.ts` oddziela krótkotrwałe efekty od żywych przeciwników. |
| Publikacja | Wersja produkcyjna ma politykę CSP ograniczającą skrypty do własnego źródła. Workflow sprawdza testy, build i generator w zadaniu z odczytem repozytorium. Tylko osobne zadanie na main ma dostęp do sekretu uruchamiającego publikację katalogu. |

## Granice i dalszy rozwój

- BroadcastChannel działa w obrębie tego samego profilu i źródła strony. Dane podlegają walidacji, ale kanał nie uwierzytelnia uczestników. Inny skrypt z tego samego źródła może wysyłać prawidłowe komunikaty. Nie przekazuj nim sekretów. G nadal wymaga włączenia po obu stronach.
- `main.ts` koordynuje wejście, HUD, stan gracza, duchy i przejścia. Przy rozbudowie wydzielaj kolejne reguły poziomów do modułów z jawnym stanem, jak w `purple.ts`. Sam wpis w rejestrze nie tworzy nowej geometrii.
- Pierwsze cztery trasy i trzy biblioteki GLB nadal powstają przy starcie. Kolejne odwiedzone strony pozostają w pamięci. Przy większej liczbie biomów zmierz pamięć GPU i koszt pierwszej klatki. Przy usuwaniu scen zwalniaj wyłącznie ich własne zasoby, bo klony współdzielą materiały i geometrię.
- Repozytorium katalogu buduje gry niezależnie przez Vite. Kontrole w tym repozytorium dotyczą uruchamianego stąd procesu publikacji. Inne wywołania katalogu mają własny przebieg.
