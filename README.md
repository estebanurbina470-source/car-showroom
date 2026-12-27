# Car showroom

A virtual showroom for walking around new cars in 3D and comparing them side by side.
It is a plain website: no build step, no server code and no database. Any web host that serves files can run it.

## Run it on your computer

    npx serve .

Then open the address it prints. Opening `index.html` directly will not work, because browsers block the car data from loading that way.

## Where things are

| Path | What it holds |
| --- | --- |
| `index.html`, `css/site.css` | The page and its look |
| `js/app.js` | Choosing cars, the numbers, filters and saved settings |
| `js/showroom.js` | The hall: lights, floor, camera and animations |
| `js/body.js` | The generic 3D car, sized from each car's measurements |
| `data/cars.json` | Every car on the site, made by the import tool |
| `data/media.json` | Real photos or 3D models, per car |
| `vendor/` | three.js r147 (MIT license) |

## Add or update cars

Put the cars in a table with one car per line and columns split by `|`, then run:

    node tools/import-cars.mjs path/to/table.psv

Required columns: make, model, type (SUV, Sedan or Truck), fuel, price, hp, len, wid, hgt, seats. Sizes are in inches.
Optional: year, trim, engine, drive, mpg, range, kwh, wb, legR, cargo, tow, stars, priceCA, warrantyBasic, note, src.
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
