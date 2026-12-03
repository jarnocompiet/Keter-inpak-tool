# Voor Keter IT — interne inpakinstructie-app

## Kort bericht om door te sturen

Hoi,

Ik heb een webapp voor het maken van PowerPoint-inpakinstructies. De app plaatst genummerde foto's in ons bestaande PowerPointformat en maakt detailpijlen met aantallen. De huidige externe website is vanaf ons netwerk niet bruikbaar. Kunnen jullie beoordelen of we deze app binnen onze eigen Microsoft/Azure-omgeving kunnen hosten?

Het overdrachtspakket bevat de bestaande broncode, templates, het volledige Dante-voorbeeld en een concrete migratieopdracht. Mijn voorstel is Azure App Service met onze Microsoft Entra-bedrijfslogin en een voor Keter goedgekeurde Azure OpenAI-koppeling voor fotoherkenning. De foto's en PowerPoint-export kunnen grotendeels in de browser blijven; AI loopt dan alleen via de beheerde backend.

Kunnen jullie aangeven welke hosting, gebruikersgroep, netwerktoegang en AI-resource hiervoor toegestaan zijn en wie dit kan inrichten? Een Teams-tab of SharePoint-link kan daarna toegang geven tot de app.

Dankjewel!

## Inrichting in volgorde

1. Bepaal de eigenaar en toegestane omgeving. Vul tenant-ID, doelgroep/groep, resourcegroep, regio, hostname en budget in. Maak onderscheid tussen alleen toegangsbeperking via login en uitsluitend bereikbaarheid op het bedrijfsnetwerk. Beoordeel of het voorbeeldmateriaal in de app voor de doelgroep beschikbaar mag zijn.
2. Laat een ontwikkelaar de bestaande frontend en PPTX-engine overnemen en de oorspronkelijke Sites-server vervangen volgens `OPDRACHT_VOOR_COPILOT.md`. De oude OpenAI-URL, persoonlijke keyvelden en Sites-identityheader horen niet in de interne productieversie. Het huidige pakket is referentiecode en is nog niet deze gemigreerde versie.
3. Maak een App Service met een ondersteunde Node.js LTS-runtime, of gebruik de door IT voorgeschreven .NET/IIS-variant. Stel HTTPS en de juiste start-/poortconfiguratie in. Host frontend en API onder dezelfde origin. Beperk toegang ook tot de demo-JSON en downloads.
4. Ga in App Service naar Settings > Authentication > Add identity provider > Microsoft. Kies de workforce-tenant van Keter en een single-tenant appregistratie. Zet Restrict access op Require authentication. Gebruik voor browsernavigatie de Microsoft-loginredirect en zorg dat API-aanroepen bruikbare 401/403-fouten opleveren.
5. Ga in Microsoft Entra naar de bijbehorende Enterprise application. Regel toewijzing aan de beoogde medewerkers/groep en zet waar passend Assignment required op Yes. Controleer met een gebruiker buiten de doelgroep dat toegang wordt geweigerd. Vertrouw niet op alleen een e-maildomein.
6. Alleen als intern netwerkgebruik vereist is: configureer een private endpoint en private DNS, zet public network access uit en zorg dat Keters netwerk via de bestaande VPN/ExpressRoute-verbinding de Azure-app kan bereiken. Test naamresolutie en bereikbaarheid vanaf een werkplek. Richt ook een passende deploymentroute in; een privé-app moet voor de beheerde deployomgeving bereikbaar blijven.
7. Als automatische herkenning gewenst is: gebruik een goedgekeurde Azure OpenAI-resource en deployment die beeldinvoer en de benodigde gestructureerde uitvoer ondersteunt. Activeer managed identity op de webapp, wijs de juiste resource-rol toe en stel endpoint/deployment in via serverconfiguratie. Regio, capaciteit, kosten en gegevensinstellingen worden door IT gekozen. Een Microsoft 365/Copilot-licentie bewijst niet dat deze Azure-resource al is ingericht; controleer dit afzonderlijk.
8. Als ook de AI-resource privé is: regel afzonderlijk VNet-integratie/uitgaande bereikbaarheid, private endpoint en DNS voor die resource. Het inkomende private endpoint van de webapp verzorgt deze uitgaande route niet automatisch.
9. Test eerst zonder AI: blanco laden, foto's plaatsen, twee pijlen met 2x, project opslaan/openen en PowerPoint downloaden. Test daarna de Azure-AI-koppeling met toegestane voorbeelden, inclusief onzekerheid en uitval van de dienst. Verifieer in de browser en in serverlogs dat geen ongewenste externe endpoints, foto's of keys worden gebruikt/gelogd.
10. Voer de Dante-acceptatie uit: 11 dia's, 43 afbeeldinginstanties, 21 native connectoren, 20 bestaande numerieke aantalteksten. Vergelijk plaatsing en uitsneden. Open de geëxporteerde PPTX in desktop-PowerPoint. Voeg pas na deze controle de interne link toe aan Teams/SharePoint.

## Teams of SharePoint

Begin met een gewone interne HTTPS-link vanuit Teams of SharePoint. Als een echte ingesloten Teams-app gewenst is, laat de ontwikkelaar apart de Teams JavaScript-SDK initialiseren, manifest, geldige domeinen, HTTPS/framebeleid en geschikte login/SSO-flow toevoegen. Laat IT het custom app-pakket publiceren via de organisatieprocedure. Inloggen via redirects in een iframe vraagt extra aandacht; veronderstel niet dat de gewone website-login daar zonder aanpassing werkt.

Een bestaand extern adres in een Teams-tab opnemen verandert niets aan de hosting of netwerkblokkade. Een SharePoint-documentbibliotheek is opslag, geen vervanging voor de analysebackend.

## Openstaande bedrijfsgegevens

| Gegeven | In te vullen door IT |
| --- | --- |
| Microsoft Entra tenant-ID | Nog onbekend |
| Toegestane gebruikers/groep | Nog onbekend |
| Hosting: Azure App Service of intern IIS | Nog te kiezen |
| Intern HTTPS-adres en DNS | Nog onbekend |
| Alleen login of ook privé-netwerktoegang | Nog te kiezen |
| Azure AI-endpoint en deploymentnaam | Nog onbekend |
| Managed identity / resource-rol | Nog in te richten |
| Regio, capaciteit en budget | Nog te bepalen |
| Technisch beheerder/eigenaar | Nog aan te wijzen |

## Officiële documentatie

- Entra op App Service: https://learn.microsoft.com/en-us/azure/app-service/configure-authentication-provider-aad
- Gebruikersclaims en platformheaders: https://learn.microsoft.com/en-us/azure/app-service/configure-authentication-user-identities
- Private endpoints: https://learn.microsoft.com/en-us/azure/app-service/overview-private-endpoint
- Node.js hosting: https://learn.microsoft.com/en-us/azure/app-service/configure-language-nodejs
- Azure Responses API: https://learn.microsoft.com/en-us/azure/ai-services/openai/how-to/responses
- Gestructureerde AI-uitvoer: https://learn.microsoft.com/en-us/azure/foundry/openai/how-to/structured-outputs
- Azure AI managed identity: https://learn.microsoft.com/en-us/azure/developer/ai/get-started-securing-your-ai-app
- Teams-tabs: https://learn.microsoft.com/en-us/microsoftteams/platform/tabs/what-are-tabs
- Teams-tabvereisten: https://learn.microsoft.com/en-us/microsoftteams/platform/tabs/how-to/tab-requirements

Gecontroleerd op 2 december 2026. Dit stappenplan verleent geen toegang tot Keters tenant; de inrichting wordt uitgevoerd door bevoegde Keter-beheerders.
