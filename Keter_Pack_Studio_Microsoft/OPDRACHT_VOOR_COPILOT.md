# Exacte opdracht voor Copilot — Keter Pack Studio intern

Werk als softwareontwikkelaar aan de migratie van onze bestaande Keter Pack Studio naar Keters Microsoft-omgeving. Lees deze opdracht volledig en inspecteer eerst `referentie_broncode/`. Implementeer de app in een nieuwe map `microsoft_app/`; behoud de referentie zodat we kunnen vergelijken. Lever code, tests en een installatiehandleiding. Een plan of een nagemaakte schermafbeelding is niet voldoende.

## 1. Doel en platform

Wij maken PowerPoint-inpakinstructies. Collega's kunnen de huidige extern gehoste app niet gebruiken vanaf het Keter-netwerk. Migreer de bestaande app naar Azure App Service binnen onze eigen organisatie, met Microsoft Entra ID en optionele Azure OpenAI-fotoherkenning. Gebruik de bestaande JavaScript-frontend en een kleine Node.js-server op een op dat moment door App Service ondersteunde LTS-runtime. Maak de runtime en dependencies reproduceerbaar met package.json en een lockfile. Herbouw de frontend niet zonder concrete noodzaak. Als IT een .NET/IIS-backend voorschrijft, mag de server in ASP.NET Core worden uitgevoerd met dezelfde frontend en hetzelfde API-contract.

De precieze tenant-ID, domeinnaam, gebruikersgroep, Azure-resource, regio en modeldeployment zijn nog door IT in te vullen. Verzin deze niet. Gebruik duidelijke placeholders en bouw lokaal met een expliciete ontwikkelmodus. Publiceer of wijzig geen tenantinstellingen voordat IT de echte waarden heeft aangeleverd.

## 2. Bestaande bestanden die leidend zijn

- `core.cjs`: ZIP/XML-lezen, template-inspectie en beeldverwerking.
- `src/photo-engine.js`: natuurlijke sortering, rollen, indeling en validatie van AI-resultaten.
- `src/annotations.js`: coördinaten, detailpijlen, aantallen en validatie.
- `src/photo-export.js`: PPTX-export met oorspronkelijke templates en bewerkbare objecten.
- `src/app.js`, `src/index.html`, `src/style.css`: bestaande Nederlandstalige interface.
- `src/blanco.pptx`: standaard PowerPointformat; dit is de autoriteit voor de opmaak.
- `src/assets.json`: ingebouwde previews van het standaard blanco. De oude vijf demoafbeeldingen daarin zijn niet de complete Dante-demo.
- `src/dante-example.json`, `src/dante-example.pptx`, `src/dante-manifest.json`: complete voorbereide Dante-referentie.
- `src/worker-api.js`: referentie voor beeldanalyseprompt, JSON-schema, limieten en foutafhandeling. Migreer de server; neem de OpenAI-URL en Sites-authenticatie niet over.
- `scripts/test-annotations.mjs`, `scripts/test-dante.mjs`, `scripts/test.mjs`: bestaande regressiegevallen; pas serverafhankelijke tests aan de nieuwe server aan.

De referentie heeft geen npm-dependencies nodig voor de frontend. Python is alleen nodig voor de bestaande assemblage en de optionele hergeneratie van de Dante-demo. De Office/Python-bibliotheken voor het voorbereiden van voorbeelden zijn geen vereiste op de pc van de eindgebruiker. Ontwerp de interne build zo dat medewerkers de app via Edge kunnen gebruiken zonder ontwikkelsoftware te installeren.

## 3. Functionele eisen

1. Upload JPG, PNG en WEBP en toon een fotolijst. Sorteer natuurlijk: foto 1, foto 2, foto 10. Ondersteun maximaal 100 foto's per project zoals nu.
2. Productnaam en artikelnummer(s) komen automatisch op het voorblad, uit invoer of uit een aangeleverde bestaande PPTX. Verzin geen artikelnummer. Genereer nog geen instructieteksten.
3. Gebruik uitsluitend het oorspronkelijke PowerPointformat. Behoud formaat, masters, layouts, thema, lettertypen, kleuren, kaders, objectposities en overig vast template-materiaal. Gebruik de echte PPTX als uitgangspunt; maak geen ongeveer gelijkende PowerPoint opnieuw.
4. Plaats procesoverzichten in de genummerde procesvolgorde. Herken met AI product, procesfoto, detail, materiaal, label/symbool, verpakt eindresultaat of onduidelijk. Plaats een detail bij het juiste overzicht wanneer de zichtbare inhoud dit ondersteunt.
5. Een foto kan op meerdere dia's terugkomen, zoals in de referentie. Voeg niet willekeurig foto's samen en verwijder geen herhalingen of symbolen.
6. Behoud rolcorrectie, koppeling aan een overzicht, slepen/wisselen, contain/cover en selectie van templatedia's. Handmatige keuzes gaan voor AI. Bij onzekerheid: zichtbaar voorstel of handmatige controle.
7. Behoud het aanwijzen van één of meer plekken op de hoofdfoto. Teken groene pijlen vanuit het rode aantalvak bij de detailfoto naar de aangewezen locaties in het overzicht. Toon bijvoorbeeld 2x. Meerdere pijlen mogen bij hetzelfde detail horen. Het aantal mag automatisch uit de punten volgen of expliciet worden overschreven.
8. Bewaar pijlpunten genormaliseerd ten opzichte van de volledige hoofdfoto, niet ten opzichte van het scherm. Reken contain/cover, marges en uitsneden goed om. Maak geen pijlen naar onzichtbare/verzonnen locaties.
9. Exporteer foto's als individuele afbeeldingen en pijlen/aantallen als bewerkbare PowerPoint-objecten. Een volledige dia als platte screenshot is geen geldige export.
10. Project opslaan/openen moet compatibel blijven met de bestaande versie-2-JSON-bestanden, inclusief manualJobs, annotations, template, foto-ID's en originele uitsneden.

## 4. Complete Dante-demo — harde acceptatie

Neem de reeds voorbereide referentie over, zonder die opnieuw door AI te laten indelen:

- Productnaam: Dante lowback 24st chep pallet.
- 11 dia's; aantal afbeeldingen per dia: [1,8,5,3,3,5,5,2,6,2,3]. Totaal 43 afbeeldinginstanties, niet noodzakelijk 43 verschillende bronbestanden.
- 21 native connectoren en 20 bestaande numerieke Nx-aantalteksten. Dit omvat zowel groene verwijspijlen als andere oorspronkelijke verwijslijnen.
- Behoud de exacte plaatsing, bronuitsneden, stapelvolgorde en bestaande pijlen/aantallen. Laat onbekende/lege aantalvakjes leeg.
- De artikelnummerlijst in deze voorbereide demo is leeg; vul die niet op met verzonnen nummers.
- Geen instructieteksten toevoegen. Vast materiaal uit het blanco en eventuele tekst die onderdeel is van een afbeelding blijven behouden.
- Zowel 'Dante voorbeeld laden' als 'Dante voorbeeld downloaden' moet werken. Ook de gewone export na laden moet alle 11 dia's volledig bevatten.
- De browser mag de ingebouwde diapreviews gebruiken. De export moet de native beelden en vormen uit de PPTX behouden; de preview is niet de exportbron.
- 'Plaats op nummer' mag de vaste Dante-referentie niet plotseling tot een nieuwe indeling reduceren.

## 5. Microsoft-hosting en login

Lever een zelfstandige App Service-app zonder afhankelijkheid van ChatGPT Sites, Cloudflare Workers of een ChatGPT-login. Verwijder verwijzingen naar Sites-projecten en platformheaders zoals `oai-authenticated-user-id`. Serveer app en API vanaf dezelfde origin. De server luistert naar de door App Service ingestelde poort en heeft een duidelijke startup-opdracht.

Productie vereist Microsoft Entra ID voor de aangeleverde Keter-tenant. Laat IT App Service Authentication op Microsoft / workforce / single tenant / Require authentication zetten. Beperk toegang daarnaast tot toegewezen gebruikers of de aangeleverde groep; een login alleen geeft niet automatisch de juiste autorisatie. Controleer tenant- en autorisatieclaims zoals vastgelegd met IT. Gebruik geen e-maildomeinsuffix als vervanging voor tokenvalidatie.

Als je vertrouwt op door App Service gevalideerde identityheaders, documenteer dat die alleen achter correct geconfigureerde Easy Auth mogen worden vertrouwd. Accepteer geen zelf aangeleverde identityheaders bij een rechtstreeks bereikbare ontwikkelserver. Een lokale testmodus bindt aan localhost en mag niet als productie-authenticatie kunnen worden gebruikt. Productie sluit toegang af wanneer auth-configuratie ontbreekt.

Als IT uitsluitend interne netwerktoegang eist, beschrijf een private endpoint, public network access uit, juiste private DNS en bedrijfsverbinding met het Azure-netwerk. Een Entra-login alleen is niet hetzelfde als een privé-netwerkendpoint. Voor de AI-uitgaande verbinding moet IT afzonderlijk de netwerkroute en eventuele private endpoint/DNS regelen; het private endpoint van de webapp regelt alleen de inkomende bereikbaarheid van die app.

## 6. AI uitsluitend via goedgekeurd Azure

Vervang de oorspronkelijke OpenAI-serveraanroep door Keters Azure OpenAI-resource. Gebruik managed identity met een passende rol op de AI-resource; bijvoorbeeld Cognitive Services OpenAI User als dat bij de gekozen API past. Gebruik een actuele, ondersteunde SDK/API voor beeldinvoer en strikte JSON-uitvoer. De waarde voor model is de door IT aangeleverde deploymentnaam. Controleer de huidige Microsoft-documentatie voor endpoint, tokenaudience, regio en modelondersteuning; hardcode geen niet-bestaande deployment.

Gebruik serverconfiguratie zoals AZURE_OPENAI_ENDPOINT, AZURE_OPENAI_DEPLOYMENT en de afgesproken identity-instellingen. Deze waarden staan niet in projectbestanden van eindgebruikers. Als IT alleen serverkeys toestaat, bewaar die via de beheerde secretvoorziening; stuur nooit een key naar de browser.

Verwijder het invoerveld voor persoonlijke OpenAI-keys en het X-OpenAI-API-Key-headerpad. Verwijder de externe ChatGPT-uploadroute uit de interne interface. Een eventuele handmatige JSON-import mag blijven voor door IT goedgekeurde workflows. Geen aanroepen naar api.openai.com, chatgpt.com of de oude gehoste website tijdens normaal gebruik. Geen externe CDN's voor frontendcode.

Fotoanalyse start alleen na de expliciete analyseknop. Handmatige plaatsing, pijlen, projectbestanden en export blijven werken als AI uit staat of een storing heeft. Noem dit dan eerlijk; doe niet alsof sorteren op bestandsnaam inhoudelijke herkenning is. Geen foto-inhoud, base64-beelden, tokens of modelprompts loggen. Configureer waar ondersteund store:false; maak daarvan geen claim dat alle Azure-serviceverwerking of retentie daarmee is uitgeschakeld. IT beoordeelt het gekozen AI-aanbod en de toepasselijke gegevensinstellingen.

## 7. API-contract dat de frontend al gebruikt

GET /api/status retourneert minimaal {"configured":false} of {"configured":true}. Geef alleen true als de interne analysevoorziening daadwerkelijk is geconfigureerd. Een geslaagde live verbinding moet apart worden getest, niet uit de aanwezigheid van een env-var worden afgeleid.

GET /examples/dante.json levert de meegeleverde complete demo als JSON. Bescherm dit met dezelfde toegangsregels als de app; bevat bedrijfsmateriaal.

POST /api/analyze accepteert:

```json
{"product":"Productnaam","photos":[{"id":"foto-1","name":"Foto 1.jpg","data":"data:image/jpeg;base64,..."}]}
```

Response:

```json
{"photos":[{"id":"foto-1","role":"process","confidence":0.9,"reason":"Korte Nederlandse toelichting","relatedTo":null,"targets":[],"locationConfidence":0,"quantity":null}]}
```

Rollen: product, process, detail, material, label, packaged, unknown. Geef elke aangeleverde foto-ID exact eenmaal terug. relatedTo verwijst naar een bestaande overzichtfoto of is null. targets is een lijst van {"x":0.2,"y":0.5} met coördinaten in [0,1] in de volledige gerelateerde overzichtfoto. quantity is een positief geheel aantal of null. confidence en locationConfidence zijn modelinschattingen, geen gekalibreerde kansen.

Behoud client- en servervalidatie, de bestaande grens van 0.75 voor automatische roltoepassing en 0.85 voor automatische locatievoorstellen, en overschrijf geen handmatige pijlen. Toon dat AI-locaties door de gebruiker moeten worden nagekeken.

Behoud voorlopig 1–30 foto's per AI-aanvraag, maximaal 12 MiB JSON-body, maximaal 2 MiB data-URL per foto, afgebakende time-outs en gebruikersgebonden throttling. De 43-foto-Dante-demo mag zonder AI blijven werken. Bouw alleen grotere, contextbewuste batches als aparte expliciete uitbreiding; knip een overzicht en zijn detailfoto's niet blind uit elkaar. Valideer werkelijke MIME/beelddata, unieke ID's, relaties, eindige getallen, payloadomvang en upstream JSON. Maak foutmeldingen Nederlandstalig en laat de bestaande projectstatus intact bij fouten.

## 8. Opslag en toegang

Behoud voorlopig lokale IndexedDB-opslag en projectdownload, zoals de bestaande app. Leg uit dat dit per browser/oorsprong werkt en dat projecten niet vanzelf van de oude website worden overgezet. Gebruikers kunnen Project opslaan/openen gebruiken voor overdracht. Geen upload naar publieke opslag. Gezamenlijke SharePoint/OneDrive-opslag, versiebeheer en SAP-koppelingen zijn latere uitbreidingen en vereisen afzonderlijke rechten en keuzes van IT.

## 9. Tests en op te leveren resultaat

Lever de werkende app, een vergrendelde dependencyset, een bouw- en startopdracht, configuratievoorbeeld zonder secrets, deploymentinstructies voor IT en testresultaten. De frontend mag bij de build worden geassembleerd; eindgebruikers hoeven geen Python of Node te installeren.

Test ten minste:

1. Foto 1, 2 en 10 worden juist gesorteerd en handmatige rolcorrecties blijven staan.
2. Correct detail bij overzicht; onzekere/ongeldige AI-uitvoer wordt niet blind toegepast.
3. Twee aangewezen punten leveren twee pijlen en 2x; een handmatige aantalcorrectie blijft bewaard.
4. Contain/cover, witte marges, originele uitsnede en project opslaan/openen behouden pijlposities.
5. Compleet Dante: 11 dia's, 43 beelden op de juiste plek, 21 oorspronkelijke connectoren en 20 bestaande aantalteksten in download en export. Vergelijk beeldgeometrie, crop, connectoren en z-order met de meegeleverde PPTX en render alle dia's ter controle.
6. Export opent in desktop-PowerPoint zonder reparatiemelding; alle relevante objecten blijven bewerkbaar. Test dit echt of vermeld expliciet dat dit nog door IT moet gebeuren.
7. Productie weigert niet-ingelogde bezoekers, verkeerde tenant en niet-toegewezen gebruikers; toegestane Keter-gebruikers kunnen werken.
8. De browser verstuurt geen foto's of secrets naar externe/persoonlijke diensten. Netwerkverzoeken in een normale sessie gaan alleen naar de interne app; alleen de backend mag de goedgekeurde Azure-AI-resource aanroepen.
9. Zonder AI blijven handmatige plaatsing, pijlen en export bruikbaar. Test met mocks en vermeld apart welke Azure-login/AI-tests nog echte bedrijfsconfiguratie nodig hebben.

Begin met het lezen van de referentiecode en geef kort aan welke onderdelen je hergebruikt. Implementeer daarna de migratie, test en documenteer concrete resterende IT-stappen. Bewaar de presentatie-opmaak en bestaande werkende functies als hoogste prioriteit.
