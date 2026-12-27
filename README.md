# GoodMile

Research new cars in 3D: walk around them, compare them at true size, add up the real cost, read the safety record and check your garage. Every number opens its source.
It is a plain website: no build step, no server code and no database. Any web host that serves files can run it.

## Run it on your computer

    npx serve .

Then open the address it prints. Opening `index.html` directly will not work, because browsers block the car data from loading that way.

## Where things are

| Path | What it holds |
| --- | --- |
| `pages/home.html`, `css/site.css` | The home page (the builder adds the header and footer and writes `index.html`; edit the source, not the result) and its look |
| `css/brand.css` | The shared header and footer |
| `pictures/place/` | Public-domain photographs by Poly Haven (CC0, via the `@pmndrs/assets` package) that light the cars |
| `js/app.js` | Choosing cars, the numbers, real cost, safety, sources, sharing and saved settings |
| `js/facts.js` | The sums and wording: real cost, differences, garage fit. Shared with the fact pages |
| `js/trip.js`, `js/garage.js`, `js/card.js` | The scroll-driven ride through the car, the garage check and the share picture |
| `js/showroom.js` | The hall: lights, floor, camera and animations |
| `js/body.js` | The 3D cars: our own design per body type, sized from each car's measurements |
| `data/cars.json` | Every car on the site, made by the import tool |
| `data/recalls.json` | US recalls for each car's model year, made by the import tool |
| `data/site.json` | The site's name and web address |
| `data/pairs.json` | Popular matchups that get their own page |
| `cars/`, `compare/`, `pictures/` | Fact pages and their pictures, made by the tools below. Don't edit them by hand |
| `data/media.json` | Real photos or 3D models, per car |
| `vendor/` | three.js r147 (MIT license) |

## Add or update cars

Put the cars in a table with one car per line and columns split by `|`, then run:

    node tools/import-cars.mjs path/to/table.psv path/to/recalls.json
    node tools/build-pages.mjs

The second command writes a page for every car and popular matchup, and the lists on the front page.
If a car's size or price changed, retake the pictures first (needs Playwright):

    npx serve . &
    node tools/make-pictures.mjs http://localhost:3000/

## Change the name or web address

Edit `data/site.json` and run `build-pages.mjs`, then `make-pictures.mjs`, because shared pictures carry the name.
Once `url` is filled in, the pages also get their preview pictures, and a site map is written for search engines.

Required columns: make, model, type (SUV, Sedan or Truck), fuel, price, hp, len, wid, hgt, seats. Sizes are in inches.
Optional: year, trim, engine, drive, mpg, range, kwh, wb, legR, cargo, tow, stars, priceCA, dest (delivery charge), warrantyBasic, note, src, and the source pages destSrc, priceCASrc and warrantySrc.
Blank cells show as "Not listed". `data/extra-cars.psv` adds cars and fills blanks the main table leaves.

## Use real pictures

Add an entry to `data/media.json` under the car's id, which is its make and model in lowercase with hyphens:

    {
      "toyota-rav4": {
        "spin": ["media/rav4/01.jpg", "media/rav4/02.jpg"],
        "stills": [["Front", "media/rav4/front.jpg"]],
        "model": "media/rav4/car.glb"
      }
    }

- `spin`: photos taken all the way around, in order, starting from the driver side. Dragging turns the car. Shown when one car is on display.
- `stills`: pictures for the "Every angle" section.
- `model`: a 3D model that replaces the generic one, including in comparisons.

Only use pictures and models licensed for a public commercial website. Manufacturer press photos are usually for editorial use only.

`ride` puts real photos on the scroll ride, one per stop (`start`, `size`, `power`, `front-seats`, `screen`, `rear-seats`, `cargo`, `underneath`, `safety`, `end`). A stop without a photo keeps the drawn car. Each photo has `src`, `alt`, `by`, `license`, `link` (its source page), and `cut: true` when the background was removed. `x`, `y` place it, `zx`, `zy` are the point the camera moves toward, `tx`, `ty` place the big number (all in percent), and `phone` holds different values for phones. `zoom` and `w` make it larger, `say` replaces the card's sentence, and `credit` replaces the credit line. `ride.colors` is a list of `name`, `hex` and `src`: cut-outs of the same view in other paint, used by every stop marked `colors: true`. `depth` is a gray picture of the same shape saying how near each point is (white is nearest); with it the photo is drawn in 3D (`js/relief.js`), and `range` sets the nearest and farthest distance. `cam` puts a cut-out on the hall's own floor, with a true reflection and shadow, inside the ribbed room with the light frame: it says where the photo's camera stood around the car (`yaw`, `pitch`, `away` in meters), its lens (`f`, `cx`, `cy` in pixels of a `w` by `h` picture) and the `near` and `far` distances of the depth picture. Work these out by matching the wheels, whose real size and spacing are known. `sun` (0.2 to 1) sets how bright the room is at that stop. `frames` is a list of cut-outs taken all the way around, for a car that turns fully, and `from` is where the turn starts (0 to 1). A `model` needs no photos: the ride uses it directly. `ride.parts` adds photos for parts that are not stops (`fuel`, `lights`, `wheels`, `towing`, `outside`, `versions`). Only add photos whose license allows it: this repository is public.

## Exploring one car

Every spec sits on the part of the car it describes (`js/explore.js`). It works for all cars from `data/cars.json`. A car with a file in `data/deep/` also gets every version, real paint and seat colors, features by version and a source for each fact.

To add one: `node tools/import-deep.mjs path/to/car.json`. The script checks sources, versions and part names, then writes `data/deep/<id>.json` and the index. No code changes are needed. `data/deep/toyota-rav4.json` is the example to follow. A version missing from a spec shows as "Not confirmed", never as "no". Parts, camera views and wording are in `PARTS` at the top of `js/explore.js`.

## Cost per mile

`Facts.perMile` in `js/facts.js` adds lost value, delivery, sales tax (when the visitor gives a rate), loan interest, fuel, insurance and upkeep, and divides by the miles driven. Lost value, insurance and upkeep come from `data/ownership.json`, where each car has `left` (percent of its new price it is still worth after 5, 7 and 10 years), `insurance` (dollars a year), `upkeep` (cents a mile for its type of car) and their sources. They are US averages and are always labelled as estimates. `leftGuess` lists the years worked out from similar cars. Visitors can enter their own insurance price. A car without a delivery charge, fuel use or value figure shows no cost per mile.

## Pictures in the panels

`js/panels.js` draws one picture for each part of a car: the car in a 9 by 18 foot parking space, a horsepower dial, the driver's legroom, the back seat shared by two or three people, both screens at their real sizes, the trunk with the seats up or folded, ramp angles and a 6-inch curb, crash results where the hit lands, and a receipt for each mile. The ride and "Explore every part" use the same pictures. Everything in them comes from the car's own figures, and a figure nobody confirmed for the chosen version is left out. The parking space and curb are common US sizes, not legal minimums.
