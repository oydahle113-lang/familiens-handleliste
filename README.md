# Familiens handleliste – Supabase-versjon

## Publiser på GitHub
1. Pakk ut ZIP-filen på PC-en.
2. Åpne repository `familiens-handleliste` på GitHub.
3. Velg **Add file → Upload files** og last opp alle åtte filene (ikke ZIP-filen).
4. Dersom GitHub ikke lar deg erstatte en fil med samme navn, åpne filen, velg redigering (blyant), og erstatt innholdet. Alternativt slett gammel fil og last opp ny.
5. Velg **Commit changes**.
6. Åpne **Settings → Pages → Visit site** og oppdater siden.

## Logg inn
Bruk e-post/passord for en bruker i **Supabase → Authentication → Users**. Dette er IKKE GitHub- eller Supabase Dashboard-passordet. Kontoen må finnes i `family_members` med samme bruker-ID og en gyldig `family_id`.

## Funksjoner
- Handleliste og matlager lagres i Supabase, med automatisk oppfriskning hvert 15. sekund mens appen er åpen.
- Lagerkontroll før innkjøp, hurtigregistrering, avkrysning og overføring til lager.
- Manuell registrering og visning av gyldige tilbud fra seks butikkjeder.
- PWA med ikon og service worker. Installer via Safari (iPhone) eller Chrome (Android).

## Viktige begrensninger
- Automatisk henting av butikktilbud, bildefunksjon, strekkodeskanning og pushvarsler er IKKE implementert i denne versjonen.
- Appen har ikke en invitasjonsflyt; legg til familiemedlemmer i Supabase på en kontrollert måte senere.
- Lageroppdateringer er ikke atomiske ved samtidige endringer. Test med én bruker først; for full familiedrift bør oppdatering og overføring gjøres med databasefunksjoner/transaksjoner for å unngå tapte oppdateringer eller dobbel overføring ved feil.
- Nøkkelen i `app.js` er en **publishable key**, ikke en secret key. RLS må være aktivert og riktig konfigurert på alle tabeller.
- Den gamle lokale handlelisten i nettleseren migreres ikke automatisk.
- Krever nettforbindelse for å hente/endre data. Service worker mellomlagrer bare appskallet.

## Laveste tilbud ved registrering
Skriv inn varenavn under Handle. Appen viser laveste gyldige tilbud fra familiens registrerte tilbud i Supabase. Velg butikk for a fylle inn pris. Dette er ikke livepriser fra butikkene. Sammenlign alltid merke og pakningsstorrelse.

## Kassalapp-søk
Skriv en vare under Handle og trykk Sjekk priser hos Kassalapp. Krever innlogging og publisert Edge Function `kassalapp-priser`, med `KASSALAPP_API_KEY` som Supabase secret. Produkttreff kan ha ulike merke/størrelser, og ikke alle API-felt er garantert. Bekreft pris og produkt før kjøp. API-nøkkelen skal aldri legges i app.js.
