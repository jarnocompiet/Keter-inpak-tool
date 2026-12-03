# Keter Pack Studio — overdracht naar Microsoft

Dit pakket bevat de bestaande broncode, de PowerPointtemplates en een concrete migratieopdracht voor Copilot of Keter IT. Het is een overdrachtspakket, nog geen geïnstalleerde of door Keter goedgekeurde Microsoft-app. De bestaande website is hiervoor niet gewijzigd.

## Aanbevolen oplossing

Behoud de werkende browserapp en laat IT deze hosten op Azure App Service in Keters eigen Azure-omgeving. Gebruik Microsoft Entra ID voor de bedrijfslogin. Laat fotoherkenning uitsluitend via een door IT goedgekeurde Azure OpenAI-resource verlopen. De bestaande JavaScript-frontend kan blijven bestaan: hosting bij Microsoft vereist geen herbouw in C#.

Als Keter een bestaande interne Windows/IIS-omgeving voorschrijft, kan IT daarvoor een hostingvariant maken. Een Teams-app of SharePoint-link is een toegangspunt tot de gehoste app. Een Teams-zip alleen neemt de bestaande website niet mee en verhelpt geen netwerkblokkade.

Een bedrijfslogin beperkt wie naar binnen mag. Als de app ook uitsluitend via het bedrijfsnetwerk bereikbaar moet zijn, moet IT daarnaast de netwerktoegang regelen, bijvoorbeeld met een private endpoint, bedrijfsnetwerkverbinding en interne DNS. Microsoft-hosting betekent niet automatisch dat Keter het gebruik heeft goedgekeurd.

## Zo gebruik je dit pakket

1. Laat Keter IT bepalen welke interne hosting en AI-dienst toegestaan zijn.
2. Pak het zipbestand uit op een door Keter toegestane werkomgeving.
3. Gebruik bij voorkeur GitHub Copilot in VS Code, in Agent-modus als die voor jullie beschikbaar is. Open de uitgepakte map als project.
4. Laat Copilot eerst `OPDRACHT_VOOR_COPILOT.md` lezen en uitvoeren. De bestaande code staat in `referentie_broncode/`.
5. Gebruik `IT_STAPPENPLAN.md` voor de inrichting van bedrijfslogin, netwerk en Azure AI.

Wanneer je alleen de gewone Microsoft 365 Copilot-chat hebt: gebruik `OPDRACHT_VOOR_COPILOT.md` om een overdracht aan IT op te stellen. Die chat vervangt niet de ontwikkelomgeving, Azure-rechten en installatie door IT. Je hoeft de app niet opnieuw vanuit screenshots te laten verzinnen: de exacte code en templates zitten erbij.

## Wat zit erin?

- `OPDRACHT_VOOR_COPILOT.md`: volledige technische opdracht met functies, API-contract en acceptatiecriteria.
- `IT_STAPPENPLAN.md`: concrete stappen voor Keter IT, plus een kort door te sturen bericht.
- `referentie_broncode/`: snapshot van de huidige app, inclusief blanco, complete Dante-demo, foto-engine, pijlen en PPTX-export.
- `PROVENANCE.json`: herkomst en bestandscontrolesommen van de broncode.

De referentiebroncode is de bestaande Sites-versie. De oorspronkelijke AI-server gebruikt nog OpenAI en Sites-authenticatie. Copilot moet juist die onderdelen migreren voordat dit bedrijfsbreed wordt gebruikt. Neem geen persoonlijke API-sleutel of externe ChatGPT-fallback over in de interne gebruikersinterface.

De bestaande fotoplaatsing, handmatige pijlen en export werken zonder AI. Automatische inhoudelijke fotoherkenning vereist een afzonderlijk geconfigureerde AI-dienst. De Dante-demo heeft 43 afbeeldingen op 11 dia's; de huidige AI-analyse ondersteunt maximaal 30 foto's per aanvraag. De demo kan zonder AI worden geladen en gedownload.

## Referentiecontrole

Het complete Dante-voorbeeld bevat 11 dia's, 43 afbeeldinginstanties inclusief herhalingen en pictogrammen, 21 oorspronkelijke connectoren en 20 numerieke aantalteksten. De eerdere browserexport is vergeleken met het voorbereide voorbeeld: alle 11 dia's werden identiek gerenderd. Dit bewijst de bestaande export; een nieuwe Microsoft-versie moet opnieuw worden getest.

Foto's van het voorbereide Dante-voorbeeld zijn voor de demo verkleind tot maximaal 1000 pixels. De oorspronkelijke plaatsing en uitsnede zijn behouden. Het pakket bevat de voorbereide demo, niet de volledige originele instructie met alle instructieteksten.

## Microsoft-documentatie

- Bedrijfslogin: https://learn.microsoft.com/en-us/azure/app-service/configure-authentication-provider-aad
- Private bereikbaarheid: https://learn.microsoft.com/en-us/azure/app-service/overview-private-endpoint
- Node.js op App Service: https://learn.microsoft.com/en-us/azure/app-service/configure-language-nodejs
- Azure OpenAI Responses API: https://learn.microsoft.com/en-us/azure/ai-services/openai/how-to/responses
- Azure AI met managed identity: https://learn.microsoft.com/en-us/azure/developer/ai/get-started-securing-your-ai-app
- Teams-tabbladen: https://learn.microsoft.com/en-us/microsoftteams/platform/tabs/what-are-tabs

Gecontroleerd op 2 december 2026. IT bepaalt de daadwerkelijke tenant, regio, licenties, modeldeployment, kosten en netwerkconfiguratie.
