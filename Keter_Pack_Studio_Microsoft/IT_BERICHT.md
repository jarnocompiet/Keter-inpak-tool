Onderwerp: Inrichting Keter Pack Studio in Microsoft Azure

Hallo Keter IT,

In het overdrachtspakket staat nu een uitvoerbare map `microsoft_app` voor Azure App Service. De bestaande PowerPointtemplate, Dante-demo en bewerkbare PPTX-export zijn behouden. Willen jullie de volgende bedrijfsvoorzieningen inrichten en valideren?

- Linux Azure App Service met Node.js 22 LTS en startup `npm start`;
- Microsoft Entra ID Easy Auth, workforce, single tenant, authenticatie verplicht;
- toewijzing aan de afgesproken Keter-gebruikersgroep en invullen van tenant- en groep-ID's;
- system-assigned managed identity en een goedgekeurde Azure OpenAI-resource/deployment voor beeldinvoer;
- App Service-configuratie volgens `microsoft_app/.env.example`, zonder secrets in de code;
- indien vereist: private endpoint, public network access uit, private DNS en bedrijfsnetwerkverbinding, plus afzonderlijke netwerkroute naar Azure AI;
- acceptatietest in desktop PowerPoint, echte Entra-autorisatie en echte Azure-AI-analyse.

De app werkt handmatig zonder AI. Projecten staan voorlopig per browser/origin in IndexedDB en kunnen met Project opslaan/openen worden overgedragen. Zie `microsoft_app/README.md` en `IT_STAPPENPLAN.md`.

Met vriendelijke groet,
Jarno Compiet
