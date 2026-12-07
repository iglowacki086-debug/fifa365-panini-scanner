# FIFA 365 Panini 2027 Scanner — v0.2 (Cloudflare AI + eBay scaffold)

## Co jest podłączone w kodzie
- `/api/scan`: endpoint Cloudflare Pages Function korzystający z Workers AI (Llama 4 Scout Vision) do odczytu danych z fotografii karty.
- `/api/prices`: endpoint Cloudflare Pages Function korzystający z eBay Browse API do pobierania aktywnych ofert i wyliczania min/średniej/max w walucie zwróconej przez eBay.
- Frontend wywołuje te endpointy. Zdjęcie i klucze API nie są wysyłane do kodu przeglądarki poza samym zdjęciem do własnej funkcji.

## Co nadal wymaga konfiguracji w Twoim koncie Cloudflare/eBay
Nie mogę zalogować się do Twojego Cloudflare ani utworzyć sekretów bez dostępu właściciela konta. Nie wysyłaj mi haseł, tokenów ani Client Secret.

### Cloudflare Pages
1. Wgraj zawartość tego folderu do projektu Pages (Git integration lub Direct Upload obsługujący Pages Functions).
2. W ustawieniach projektu Pages dodaj binding Workers AI o nazwie `AI` (Workers & Pages → projekt → Settings → Functions → Workers AI binding). `wrangler.toml` zawiera również deklarację dla wdrożenia przez Wrangler.
3. Upewnij się, że katalog `functions/api/` został opublikowany razem ze stroną. Pages Functions nie zadziałają, jeśli opublikujesz wyłącznie statyczne pliki bez funkcji.
4. Workers AI może wymagać aktywacji/rozliczania zgodnie z planem i aktualnymi warunkami Cloudflare.

### eBay API
1. Załóż konto eBay Developers Program i utwórz aplikację w Production.
2. Skopiuj App ID (Client ID) i Cert ID (Client Secret).
3. W Cloudflare Pages → Settings → Variables and Secrets dodaj jako **secrets**:
   - `EBAY_CLIENT_ID`
   - `EBAY_CLIENT_SECRET`
4. Ponownie wdroż projekt.

Endpoint wyszukuje przez eBay Browse API na marketplace `EBAY_DE`, więc ceny mogą być w EUR. Aplikacja wyświetla walutę źródłową i nie udaje, że EUR to PLN. Można później dodać konwersję walut z wiarygodnego źródła.

## Ograniczenia źródeł
- eBay: API wyszukuje aktywne oferty. Aktywne ceny ofertowe nie są równoznaczne z cenami rzeczywiście sprzedanych kart.
- Allegro: oficjalne API publicznie opisuje przede wszystkim zasoby użytkownika/sprzedawcy; nie zakładamy, że daje ogólnodostępne wyszukiwanie cudzych ofert. W aplikacji jest więc bezpośredni link do wyszukiwarki Allegro, bez nieautoryzowanego scrapowania.
- OLX i Cardmarket: w tej wersji tylko linki do wyszukiwania. Automatyczna integracja wymaga zatwierdzonego API/partnerstwa i zgodności z warunkami danego serwisu.
- Dopasowanie kart: AI może błędnie odczytać nazwisko, numer lub wariant. Przed wyceną sprawdź pola. Wyniki mogą zawierać podobne, ale inne karty.
- Karty kolekcjonerskie: średnia jest liczona tylko z aktualnych ofert eBay zwróconych w tej samej walucie. Nie jest profesjonalną wyceną.

## Test
Po wdrożeniu otwórz stronę na telefonie, wybierz zdjęcie karty, naciśnij „Rozpoznaj kartę przez AI”, sprawdź rozpoznane pola i wybierz „Porównaj ceny ofert”.
