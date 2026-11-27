# SN26 Lektionsmaterial

Lektionsmaterial för kursen **Routing och Switching Bas** – föreläsning 6, accesslistor.

## Sidor

| Fil | Innehåll |
| --- | --- |
| `index.html` | Accesslistor – lektionssidan, med wildcard-räknare |
| `accesslistor-presentation.html` | Presentation Accesslistor (förmiddag) |
| `vlan-routing-presentation.html` | Presentation VLAN-routing (eftermiddagens övning) |
| `utokade-acl-presentation.html` | Presentation Utökade ACL:er, med paketsimulator och övningar |
| `wildcard-presentation.html` | Presentation Wildcard-masker, med tränare |
| `exempel-utokade-acl.html` | Exempel på utökade ACL:er, från en rad till hela listor |
| `acl-visuellt.html` | ACL visuellt – wildcard-masker och hela listor som rutnät, utökade ACL:er som tabell |

## Filer som delas

| Fil | Används till |
| --- | --- |
| `style.css` | Gemensam stil för alla sidor |
| `ios.js` | Färgkodning av Cisco IOS- och Arista EOS-konfiguration |
| `bildspel.js` | Bildspelet i presentationerna (piltangenter, helskärm, diagram) |
| `sim.js` | Paketsimulatorn för utökade ACL:er |
| `trana.js` | Tränaren för wildcard-masker |

Presentationerna styrs med piltangenterna, och **F** ger helskärm. Diagrammen ritas med Mermaid från jsDelivr.

## Köra lokalt

Öppna `index.html` i en webbläsare, eller starta en enkel webbserver i mappen:

```
python3 -m http.server
```
