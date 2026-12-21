# Sessies van de open dag aanpassen

Alle sessies, lokalen en tijden staan in het bestand `sessies.json`. Dat pas je niet met de hand aan, maar met de **beheertool**. Je hebt alleen een browser en een GitHub-account met toegang tot dit project nodig.

In het kort: **kopiëren uit GitHub → aanpassen in de tool → terugplakken in GitHub.**

## De beheertool openen

Ga naar <strong><a href="https://nienkebuursink.github.io/Open-dag-route/public/beheer" target="_blank" rel="noopener noreferrer">de beheertool</a></strong>

Klik niet op `beheer.html` in GitHub: dan zie je alleen de code.

## Stap 1: haal de nieuwste versie op uit GitHub

1. Ga in GitHub naar <strong><a href="src/sessies.json" target="_blank" rel="noopener noreferrer">src/sessies.json</a></strong>
2. Klik rechtsboven het bestand op **Copy raw file** (het icoon met twee vierkantjes).

## Stap 2: laad het bestand in de tool

1. Zie je meteen een lijst met opleidingen? Dan staat er nog een oude versie in je lokale browser. Klik op **Ander bestand laden** (tenzij je met dit bestand verder wilt werken).
2. Plak de inhoud in het grote tekstveld.
3. Klik op **Laad geplakte JSON**.

## Stap 3: pas de sessies aan

Kies links een opleiding. Je kunt zoeken op naam of lokaal.

Een **⚠** betekent dat er iets ontbreekt of niet klopt. Klik op de opleiding om te zien wat.

## Stap 4: zet de nieuwe versie in GitHub

1. Klik in de tool op **Kopieer JSON**.
2. Ga op GitHub terug naar <strong><a href="src/sessies.json" target="_blank" rel="noopener noreferrer">src/sessies.json</a></strong>.
3. Klik op het potlood (**Edit this file**).
4. Klik in de tekst, selecteer alles (**Ctrl+A**, op Mac **Cmd+A**) en plak (**Ctrl+V** of **Cmd+V**).
5. Klik rechtsboven op **Commit changes...**
6. Schrijf kort wat je hebt aangepast, bijvoorbeeld `Lokaal Leraar Economie gewijzigd`.
7. Kies **Commit directly to the main branch** en klik op **Commit changes**.

## Stap 5: controleer het resultaat

Wacht een paar minuten totdat github de aanpassingen heeft verwerkt, open de app en kijk bij de aangepaste opleiding of alles klopt.

## Als er iets misgaat

**"Laden mislukt"**
Je hebt waarschijnlijk niet alles gekopieerd. Doe stap 1 opnieuw met de knop **Copy raw file**.

**Kopiëren lukt niet**
Klik op **Download sessies.json** in de beheertool. Ga op GitHub naar de map `src`, kies **Add file** → **Upload files**, sleep het bestand erin en klik op **Commit changes**. Het bestand moet precies `sessies.json` heten, dus niet `sessies (1).json`.

**Er staat iets fouts online**
1. Open `src/sessies.json` op GitHub en klik op **History**.
2. Open de laatste versie die wel goed was (het icoon **<>** en daarna het bestand).
3. Kopieer die versie en zet hem terug volgens stap 4.

Kom je er niet uit? Stuur Nienke een appje :smile: