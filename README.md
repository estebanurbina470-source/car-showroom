# GoodMile

Research new cars before you buy: ask for what you need in your own words, walk around one car in a 3D showroom, compare two side by side, see which cars suit someone like you, read the safety record, check your garage and add up the cost. Keep a shortlist and send it to whoever is choosing with you. Every number opens its source.
It is a plain website: no build step, no server code and no database. Any web host that serves files can run it.

## The pages

1. **Home** (`index.html`): the wall of brands with their cars, in a dark round room that turns as you go from car to car; a box that answers plain questions about one car or finds a list (fixed rules, no AI; it says which words it did not use); the nine kinds of buyer we rank cars for; cars under a price you set; two cars side by side; the next ten new cars to arrive; and the ten best sellers.
2. **Showroom** (`showroom.html`): one car in 3D, in daylight or with the lights off. Below it: every feature trim by trim, side by side, safety, garage and cost. `showroom.html#honda-cr-v` opens another car, `#toyota-rav4--honda-cr-v` puts two next to each other, `#toyota-rav4/wheels` opens a part, `#toyota-rav4/garage` a section and `#toyota-rav4/features/us-se-awd` the features of one trim. `#toyota-rav4/which/awd.warm.us-se-awd` opens the version finder with all-wheel drive and heated seats ticked, and that version on the page.
3. **Every car** (`cars/`), a page for each car (`cars/<id>/`: should you buy it, the trim to get, where it stands among its own kind, safety, size, cost, facts), every trim of it with every spec (`cars/<id>/trims/`), and a page for each popular matchup (`compare/<id>-vs-<id>/`).
4. **Best for you** (`best/`): a ranking for each kind of buyer (`best/families/`, `best/taxi-and-ride-share/` and seven more). A page shows its rules, how many cars each rule leaves, the cars that just miss, and a dial that changes the ranking. `best/towing/#at-7000` opens it at that figure.
5. **Coming soon** (`coming/`): new, redesigned and coming cars for the US and Canada, each under a cover, with its date, price, what is new and where we read it. `coming/#canada` opens the Canadian order and `coming/#honda-cr-v-2028` one car.
6. **Shortlist** (`shortlist/`): up to six cars, side by side, with a note for each and one favorite. The list stays in the visitor's browser. Sending it makes a link that holds the whole list, so there is no account and nothing is stored on a server; the other person can mark a pick and send it back the same way.

Cost is one part among the others, and it leads no car's page. The best-pick pages are the exception: among the cars that have everything asked for, the one that costs the least to own comes first, and the page says so.

## Run it on your computer

    npx serve .

Then open the address it prints. Opening `index.html` directly will not work, because browsers block the car data from loading that way.

## Where things are

| Path | What it holds |
| --- | --- |
| `css/look.css`, `js/look.js` | What every page shares: lettering, colors, header, footer, buttons, tabs, the heart; the header's color over dark and light parts, and headings that rise line by line |
| `css/parts.css` | Pieces that several pages share, such as sliders, folded lists and the small windows |
| `pages/home.html`, `css/front.css`, `js/front.js` | The home page (the builder adds the menu and footer and writes `index.html`; edit the source, not the result), its look, and the brand wall, price finder and side by side |
| `js/wall.js` | The turning room behind the cars: one lamp per car. Used on the home page, `coming/` and `shortlist/` |
| `css/ride.css`, `js/ride.js` | The ride around one car on the home page. Only there when finished pictures of the ride exist (`film` in `data/media.json`) |
| `js/ask.js`, `tools/answers.mjs` | The question box: which car, versions and topic a question is about (fixed rules, no AI), and the answers about each car. The page builder writes them to `cars/<id>/answers.json` from the same data as the car's page |
| `js/who.js`, `css/who.css` | "Who's it for?", the list of buyers on the home page and `best/` |
| `pages/showroom.html`, `css/hall.css`, `css/floor.css`, `js/app.js` | The showroom page, written to `showroom.html`: the hall with the car, the sections below it, and choosing cars, sharing and saved settings |
| `js/showroom.js`, `js/studio.js`, `js/solid.js` | The room for drawn cars and for two or three cars of any kind, the room for a solid car made from photos (`solid` in `data/media.json`), and that car. Both rooms answer to the same calls, and `enter()` in `js/app.js` picks one |
| `js/body.js` | The 3D cars: our own design per body type, sized from each car's measurements |
| `js/trip.js`, `js/tags.js`, `js/garage.js`, `js/card.js` | The steps through the car, the names written around it, the garage check and the share picture |
| `js/explore.js`, `js/panels.js`, `js/relief.js` | Every spec on the part it describes, the drawing for each part, and photos in 3D |
| `js/gets.js`, `js/steps.js`, `js/signs.js`, `js/scenes.js`, `js/inside.js`, `css/gets.css` | Every feature, trim by trim: what one trim has over another, one icon and one plain name per feature, and what it does, drawn from above on the road or inside the car |
| `tools/car-page.mjs`, `tools/pair-page.mjs`, `tools/list-page.mjs`, `tools/pieces.mjs`, `css/sheet.css`, `js/sheet.js`, `js/cars.js` | The reading pages: one car, two cars, the list of every car, and what they share |
| `tools/trims-page.mjs`, `js/trims.js`, `js/versions.js`, `css/trims.css` | Every spec, trim by trim: what each step up adds, and a table where a line runs as far as the figure stays the same. In the browser the same code filters it and compares up to four trims (`trims/#us-le-fwd.us-se-fwd`). `js/versions.js` finds the cheapest version that has all you want |
| `tools/best-page.mjs`, `js/best.js`, `js/guide.js`, `css/best.css` | The nine rankings: each one's rules, its dial, what it is sorted by, and the reasons it gives. A car with a figure missing is left out and named, never guessed |
| `tools/soon-page.mjs`, `js/soon.js`, `css/soon.css` | New and coming cars, the row of them on the home page, and the note on a car whose next version is on its way |
| `tools/kept-page.mjs`, `js/list.js`, `js/shortlist.js`, `css/list.css` | The shortlist: hearts and the count in the header on every page, and the page itself |
| `js/facts.js` | The sums and wording: cost, differences, garage fit. Shared by the showroom and the page builder |
| `data/cars.json`, `data/recalls.json` | Every car on the site, and its recalls in the US and Canada, made by `tools/import-cars.mjs` |
| `data/deep/`, `data/verdicts.json`, `data/picks.json`, `data/launches.json` | Every trim of each car, what we think of it and the trim to get, and the coming cars, each brought in and checked by its own tool in `tools/` |
| `data/site.json`, `data/pairs.json`, `data/brands.json`, `data/best.json`, `data/sales.json` | The site's name and web address, matchups with their own page, the brands on the wall, the best sellers, and units sold with their source |
| `data/small.json`, `data/top.json` | Where each car's nose and tail are in its picture, and the size of each picture from above |
| `pictures/cars/`, `pictures/top/`, `pictures/room/` | Our own renders: each car at real size on one canvas and from above (generic shapes, not the real styling), covered cars (`cover-*.webp`), and the empty rooms |
| `cars/`, `compare/`, `best/`, `coming/`, `shortlist/`, `pictures/share/` | Pages and link pictures made by the tools. Don't edit them by hand |
| `data/media.json` | Real photos or 3D models, per car, and who made them |
| `vendor/` | three.js r147 and Lenis (both MIT license), and the Mona Sans typeface (SIL Open Font License) |

## Add or update cars

Put the cars in a table with one car per line and columns split by `|`, then run:

    node tools/import-cars.mjs path/to/table.psv path/to/recalls.json
    node tools/build-pages.mjs

A car's trims file (see "Exploring one car") comes first, because the car's row takes its Canadian price from there when both are for the same model year.

The second command writes every page.
If a car's size or price changed, retake the link pictures first (needs Playwright):

    npx serve . &
    node tools/make-pictures.mjs http://localhost:3000/

## New and coming cars

The list is a file of its own. `node tools/import-launches.mjs path/to/launches.json` checks that every date and price names its source, writes `data/launches.json`, and the page builder does the rest. A date or price nobody has confirmed is `null` there and reads "No date yet" or "Not announced" on the page. The six covers are our own shapes under a cloth: `cover()` and `shape()` in `tools/soon-page.mjs` pick one by body type, because we may not show the makers' photos.

## Change the name or web address

Edit `data/site.json` and run `build-pages.mjs`, then `make-pictures.mjs`, because shared pictures carry the name.
Once `url` is filled in, the pages also get their preview pictures, and a site map is written for search engines.

Required columns: make, model, type (SUV, Sedan or Truck), fuel, price, hp, len, wid, hgt, seats. Sizes are in inches.
Optional: year, trim, engine, drive, mpg, range, kwh, wb, legR, cargo, tow, stars, priceCA, dest (delivery charge), warrantyBasic, note, src, and the source pages destSrc, priceCASrc and warrantySrc.
Blank cells show as "Not listed". `data/extra-cars.psv` adds cars, fills blanks the main table leaves, and holds delivery charges checked against a page about that exact model.

## Use real pictures

Add an entry to `data/media.json` under the car's id, which is its make and model in lowercase with hyphens:

    {
      "toyota-rav4": {
        "spin": ["media/rav4/01.jpg", "media/rav4/02.jpg"],
        "model": "media/rav4/car.glb"
      }
    }

- `spin`: photos taken all the way around, in order, starting from the driver side. Dragging turns the car. Shown when one car is on display.
- `solid`: a folder with `car.json` (sizes, paints, points), `mesh.json` (the shape, base64) and its textures, for a car built from licensed photos: a closed shape the car's size, colored from the photos with the studio light taken out, so it can be lit and repainted live. It stands in the studio instead of the hall. `paint` names the color it wears first and `credit` is the line shown with it.
- `model`: a 3D model that replaces the generic one, including in comparisons.
- `photo`: says that the car's picture in `pictures/cars/` is a real photo: `shows` (the year and version in it), `by`, `link`, `license` and `terms`. The credit stands beside the picture on every page and on `credits/`. `big` says there is a larger one in `pictures/cars/big/`.

Only use pictures and models licensed for a public commercial website. Manufacturer press photos are usually for editorial use only.

`ride` puts real photos on the scroll ride, one per stop (`start`, `size`, `power`, `lights`, `wheels`, `front-seats`, `screen`, `rear-seats`, `cargo`, `underneath`, `safety`, `end`). A stop without a photo keeps the drawn car. Each photo has `src`, `alt`, `by`, `license`, `link` (its source page), and `cut: true` when the background was removed. `x`, `y` place it, `zx`, `zy` are the point the camera moves toward, `tx`, `ty` place the big number (all in percent), and `phone` holds different values for phones, where a photo fills the space above the facts instead of the whole screen. `zoom` and `w` make it larger, `light` brightens it (1 is as taken), `say` replaces the card's sentence, and `credit` replaces the credit line. `ride.colors` is a list of `name`, `hex` and `src`: cut-outs of the same view in other paint, used by every stop marked `colors: true`. `depth` is a gray picture of the same shape saying how near each point is (white is nearest); with it the photo is drawn in 3D (`js/relief.js`), and `range` sets the nearest and farthest distance. `cam` puts a cut-out on the hall's own floor, with a true reflection and shadow, inside the ribbed room with the light frame: it says where the photo's camera stood around the car (`yaw`, `pitch`, `away` in meters), its lens (`f`, `cx`, `cy` in pixels of a `w` by `h` picture) and the `near` and `far` distances of the depth picture. Work these out by matching the wheels, whose real size and spacing are known. `sun` (0.2 to 1) sets how bright the room is at that stop. `frames` is a list of cut-outs taken all the way around, for a car that turns fully, and `from` is where the turn starts (0 to 1). A `model` needs no photos: the ride uses it directly. `ride.parts` adds photos for the panels that open from a part (`fuel`, `lights`, `wheels`, `towing`, `outside`, `versions`); `lights` and `wheels` also serve their stops. Only add photos whose license allows it: this repository is public.

## Exploring one car

Every spec sits on the part of the car it describes (`js/explore.js`). It works for all cars from `data/cars.json`. A car with a file in `data/deep/` also gets every version, real paint and seat colors, features by version and a source for each fact.

To add one: `node tools/import-deep.mjs path/to/car.json`. The script checks sources, versions and part names, then writes `data/deep/<id>.json` and the index. No code changes are needed. A pickup's `body` (such as "Crew cab") becomes part of the trim's name. Where the file's `gaps` say that prices of four-wheel drive or other cabs are missing, the pages say so instead of calling them unavailable. `data/deep/toyota-rav4.json` is the example to follow. A version missing from a spec shows as "Not confirmed", never as "no". Parts, camera views and wording are in `PARTS` at the top of `js/explore.js`.

Canadian trims have `country: "CA"` and ids that start with `ca-`. Their prices come three ways, and `Versions.canada` tells them apart: with `dest` (delivery and fees named on their own), with `feesIncluded: true` (everything is in the price already), or without `dest` (the charge isn't published, so the pages say "plus delivery" and add nothing up). When one trim of a car is only known with fees included, all its Canadian trims are shown that way so they can be compared. `cars/<id>/trims/#canada` opens the Canadian table.

## What it costs to own

`Facts.perMile` in `js/facts.js` adds lost value, delivery, sales tax (when the visitor gives a rate), loan interest, fuel, insurance and upkeep, and also divides them by the miles driven. Lost value, insurance and upkeep come from `data/ownership.json`, where each car has `left` (percent of its new price it is still worth after 5, 7 and 10 years), `insurance` (dollars a year), `upkeep` (cents a mile for its type of car) and their sources. They are US averages and are always labelled as estimates. `leftGuess` lists the years worked out from similar cars. Visitors can enter their own insurance price. A car without a delivery charge, fuel use or value figure shows its price only.

## Pictures in the panels

`js/panels.js` draws one picture for each part of a car: the car in a 9 by 18 foot parking space, a horsepower dial, the driver's legroom, the back seat shared by two or three people, both screens at their real sizes, the trunk with the seats up or folded, ramp angles and a 6-inch curb, crash results where the hit lands, and a receipt for the years you keep it. The ride and "Explore every part" use the same pictures. Everything in them comes from the car's own figures, and a figure nobody confirmed for the chosen version is left out. The parking space and curb are common US sizes, not legal minimums.
