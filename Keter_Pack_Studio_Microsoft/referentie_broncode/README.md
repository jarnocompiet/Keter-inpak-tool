# Referentiebroncode

Dit is de functionele referentie voor migratie naar Microsoft, geen interne productie-installatie. Lees eerst ../LEESMIJ_START.md en ../OPDRACHT_VOOR_COPILOT.md. De bestaande OpenAI-server en persoonlijke-keyinterface zijn hier nog als referentie aanwezig en moeten worden vervangen. De nieuwe Microsoft-app hoort in een aparte microsoft_app-map.

Voor een ontwikkelaar: assembleer met `python scripts/assemble.py` (of `python3`), voer `npm test` uit en gebruik eventueel `npm run dev`. De server start standaard op poort 3000 en is alleen een lokale ontwikkelpreview, zonder Microsoft-login. Eindgebruikers hoeven deze stappen niet uit te voeren. Gebruik deze ontwikkelserver niet als interne productiehosting.

Het package.json in deze overdracht biedt alleen referentiecommando's. De oorspronkelijke Sites-hostingmetadata, repositorycredentials, logs, gebruikersprojecten en deploymenthelpers zijn weggelaten. De frontend en bronbestanden in PROVENANCE.json zijn ongewijzigd overgenomen. De gegenereerde worker en preview worden met de assembler lokaal opgebouwd.
