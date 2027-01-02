# Gridview Hub

Här planeras drönaruppdragen som appen Gridview Pilot flyger. Ren HTML, CSS och JavaScript utan byggsteg.

- `js/app.js` vyerna och allt man gör. `js/map.js` kartan och handtagen. `stil.css` följer golfsimulatorns stil "Galleriet".
- `js/model.js` uppdragets format, gränser och kontroll av det som kommer utifrån. Formatet delas med appen, så ändra det inte på ett ställe i taget.
- `js/planner/` är appens egen ruttplanerare, kompilerad från Kotlin. Ändra den aldrig här: byt båda filerna mot nya från appen, så att kartan visar det som flygs. `js/plan.js` är skalet runt den.
- `js/files.js` läser KMZ, KML, GeoJSON, Litchis CSV och DJI:s KMZ, och sparar KMZ och CSV. I KMZ-filen ligger uppdraget som JSON i fältet `gridview`.
- `js/store.js` sparar i webbläsaren och synkar. `js/cloud.js` är inloggningen och databasen, samma Firebase som Olles lista.
  Uppdragen ligger i `gridview/{uid}/missions/{id}` som `{data: JSON-text, updated, deleted}`. Den senaste ändringen vinner.
  Reglerna står i `olleslista/firebase/firestore.rules`.
- `js/terrain.js` hämtar markens höjd (Lantmäteriet via Mapterhorn) och trädens (Skogsstyrelsen). Appen använder samma fil, så den får inte bero på sidan.
  `js/land.js` gör höjdkurvor, trädbild och uppslag av höjderna. Uppdrag som följer marken har höjderna sparade i sig (version 3).
- Flygbilden kommer från Esri, platssökningen från OpenStreetMap (Nominatim).
