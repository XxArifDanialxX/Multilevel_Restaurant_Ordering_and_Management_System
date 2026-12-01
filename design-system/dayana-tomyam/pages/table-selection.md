# Table selection — customer entry

The `/` page shows the table selector directly inside the same customer route-group layout as `/menu`. It shares the paper shell, `MenuHeader`, green `MenuHero`, Plus Jakarta Sans typography, warm borders, and local food photo. The hero has table-selection copy and no menu anchor. The same selector appears when `/menu` has no dining choice.

Show the table number grid before the takeaway choice. Table buttons use at least 64px height, clear numeric labels, and 8px or greater gaps. Load active table numbers from `/api/tables`; the takeaway card remains usable during loading or a table request error. Choosing either option stores the dining choice and opens `/menu` from `/`; inside `/menu`, choosing a dining option reveals the menu in place.

A `/?table=N` QR URL continues straight to `/menu?table=N`; that QR table overrides a previously stored table choice.
