# Keter Pack Studio - Microsoft App

Deze map is de uitvoerbare Microsoft-migratie. De bestaande JavaScript-frontend, PowerPointtemplates, Dante-referentie, ZIP/XML-verwerking, foto-indeling, annotaties en native PPTX-export zijn overgenomen. Alleen hosting, authenticatie en AI-backend zijn vervangen.

## Lokaal ontwikkelen

Vereist: Node.js 22 LTS.

```bash
npm ci
npm run dev
```

Open `http://127.0.0.1:3000`. Lokale modus bindt uitsluitend aan localhost. Azure-AI is optioneel; zonder configuratie blijven upload, handmatige indeling, pijlen, projectbestanden en export werken.

## Testen

```bash
npm ci
npm test
```

De tests omvatten invoervalidatie en de bestaande regressies voor sortering, rollen, annotaties, contain/cover en de complete Dante-PPTX. Desktop PowerPoint, echte Entra-login en echte Azure-AI moeten na inrichting door Keter IT aanvullend worden gevalideerd.

## Azure App Service

1. Maak een Linux Web App met Node.js 22 LTS en startup `npm start`.
2. Deploy deze map met `npm ci --omit=dev` als buildstap.
3. Zet App Service Authentication op Microsoft, workforce, single tenant, `Require authentication` en HTTP 401 voor niet-ingelogde verzoeken.
4. Vul `ENTRA_TENANT_ID` en optioneel `ENTRA_ALLOWED_GROUP_IDS` in. Wijs de app ook in Entra alleen aan toegestane gebruikers/groepen toe. De server weigert productie als Easy Auth ontbreekt.
5. Schakel system-assigned managed identity in. Geef deze op de Azure OpenAI-resource de rol `Cognitive Services OpenAI User` wanneer die rol bij de gekozen API past.
6. Vul endpoint en deploymentnaam in via App Service Configuration. Plaats geen secrets in de browser of repository.
7. Voor uitsluitend interne toegang: gebruik een App Service private endpoint, zet public network access uit, configureer private DNS en regel bedrijfsconnectiviteit. Regel AI-netwerkroute/private DNS afzonderlijk.

## Opslag en gegevens

Projecten blijven in IndexedDB per browser en origin. Gebruik **Project opslaan/openen** voor overdracht; projecten migreren niet automatisch vanaf de oude website. Normaal browserverkeer blijft same-origin. Alleen de backend benadert de goedgekeurde Azure-AI-resource en logt geen foto-inhoud, base64, prompt of tokens.
