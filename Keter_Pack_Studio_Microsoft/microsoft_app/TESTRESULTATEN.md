# Testresultaten

Uitgevoerd op 2 december 2026 met `npm test`.

- 5 nieuwe servertests geslaagd: configuratiestatus, geldig beeld, dubbele ID, MIME/bytes en limiet van 30 foto's.
- Bestaande regressietest geslaagd: natuurlijke sortering, rollen, details, confidencegrenzen, handmatige vergrendeling en ongeldige AI-uitvoer.
- Annotatietest geslaagd: genormaliseerde punten, contain/cover, marges, pijlen, automatische 2x en handmatige aantallen.
- Dante-test geslaagd: 11 dia's, 43 beeldinstanties, 21 native connectoren, 20 aantalteksten en behoud van referentiegeometrie.

Nog door Keter IT in de echte omgeving te testen:

- openen in desktop-PowerPoint zonder reparatiemelding;
- Entra Easy Auth voor niet-ingelogd, verkeerde tenant, niet-toegewezen en toegewezen gebruiker;
- managed identity en echte Azure OpenAI-deployment;
- netwerkbeperking/private endpoints indien vereist.
