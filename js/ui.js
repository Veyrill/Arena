// Wejście gry (index.html ładuje ten plik). Kod gry jest w js/ui/ – części ładowane po kolei:
// każda część importuje najpierw poprzednią, więc kod wykonuje się w tej samej kolejności co dawniej jeden plik ui.js.
//   core.js          importy, ustawienia testowe, układ, plecak, crafting, cooking, przedmioty specjalne
//   fishing_fx.js    efekty łowienia, efekty nagród, Fishpedia, drzewko łowienia, samouczek wędki
//   fishing_bonus.js samouczek pierwszej walki, czas łowienia, bonusy łowienia, ikony debuffów
//   abilities.js     zakup statystyk, pasek HP, umiejętności, Battle Plan, Settings, DPS, Rage, panel lochu
//   quests.js        Artifacts (Upgrade Token), questy, Battle Series, loch – powtarzanie
//   items.js         generowanie przedmiotów, ikony, dymki, drzewko Passives, nawigacja, dropy
//   render.js        sloty ekwipunku, główny render, pętla łowienia, zakładanie i sprzedaż
//   combat.js        rdzeń walki, szansa wygranej, Battle simulator
//   fight.js         efekty walki, przebieg walki, nagrody, wybór przeciwnika
//   panel.js         ID przedmiotów, Panel DEV, postęp offline, edytor UI, ekran startowy
import './ui/panel.js';
