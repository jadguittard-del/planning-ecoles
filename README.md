# Planning écoles

Planning de candidatures : Umeå, Eindhoven, ECAL, Parcoursup. HTML, CSS et JavaScript sans dépendance ni étape de build.

- `data.js` : sujets, durées, cours, dates, créneaux de travail. C'est le fichier à modifier.
- `plan.js` : place les séances. `node --test` lance les vérifications.
- `sync.js` : garde les changements dans `data.json`, dans un dépôt GitHub **privé** nommé `planning-data`.
- `?d=2027-01-20` dans l'adresse montre l'app à cette date, sans rien enregistrer.
