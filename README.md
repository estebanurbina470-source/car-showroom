# GoodMile

Research new cars before you buy: ask for what you need in your own words, walk around one car in a 3D showroom, compare two side by side, see which cars suit someone like you, read the safety record, check your garage and add up the cost. Keep a shortlist and send it to whoever is choosing with you. Every number opens its source.
It is a plain website: no build step, no server code and no database. Any web host that serves files can run it.

## The pages

1. **Home** (`index.html`): the wall of brands with their cars, in a dark round room that turns as you go from car to car; a box that answers plain questions about one car or finds a list, also by feature ("SUV with heated seats under $35,000": each car in its cheapest trim with it; fixed rules, no AI; it says which words it did not use) or explains a word ("What is a CVT?", "Do I need all-wheel drive?", "AWD or 4WD": the lights go down and the part glows in a car of glass; `index.html#ask/cvt` opens with it); one car up close; the nine kinds of buyer we rank cars for; cars under a price you set; any two cars side by side; the next ten new cars to arrive; and the ten best sellers, one large car at a time.
2. **Showroom** (`showroom.html`): one car in 3D, in daylight or with the lights off. It is for looking. With photographs of the real car it opens with them, and beside Front, Back and Inside stands "X-ray": the lights go off and the car turns to glass (`showroom.html#honda-cr-v/xray`). Below the car: outside and inside, picture by picture, "What should your CR-V have?" (tick features, their places light up on the car seen from above, and the cheapest trim that has them comes up), the garage (three to tap, each with its answer, and "Set your own size"), side by side, and the way on to the car's own page, where people decide. `showroom.html#honda-cr-v` opens another car, `#toyota-rav4--honda-cr-v` puts two next to each other, `#toyota-rav4--honda-cr-v.us-sport-fwd` one of them as a certain version, `#toyota-rav4/wheels` opens a part, `#toyota-rav4/garage` a section and `#toyota-rav4/features/us-se-awd` the features of one trim. One more word ticks features on it, several with dots between them: `#toyota-rav4/features/us-xse/warm.heated-rear-seats`. Trims, safety and cost used to stand here too: their old addresses (`/which`, `/safety`, `/money`) lead to the same part of the car's own page (`MOVED` in `tools/build-pages.mjs`).
3. **Every car** (`cars/`), a page for each car (`cars/<id>/`: should you buy it, the trim to get, how it works, what is in its cabin, every trim with ticks for what you want, what it costs with the visitor's own numbers, gas or hybrid where a model has both, safety, owners, size, facts, and last where it stands among its own kind and the cars closest to it). `cars/toyota-rav4/#which/awd.warm` opens the list of trims with all-wheel drive and heated seats ticked, `#cost/us-xse-awd` the cost of one trim, and `#works/engine` the glass car with its engine lit. Every trim with every spec has a page of its own (`cars/<id>/trims/`).
4. **Compare** (`compare/`): any two cars side by side. The names in the title are choosers, the page changes in place, and `compare/#toyota-rav4--honda-civic` opens a pair. "Look inside both" shows the two as glass at the same scale: one name lights the same part in both, and each car says what it has there, or what it has instead. Close matches also have a full page (`compare/<id>-vs-<id>/`), with the verdicts, safety, garage and cost of both. A hybrid of a gas model is a car of its own here, such as `honda-cr-v-hybrid`.
5. **Best for you** (`best/`): a ranking for each kind of buyer (`best/families/`, `best/taxi-and-ride-share/` and seven more). The title stands on a photograph from that buyer's life, with the car that comes first beside it and a dial that changes the ranking. Then come the first three cars, each with its reasons, at what they cost; the others, the ones that just missed and where every car dropped out wait behind a line. `best/towing/#at-7000` opens it at that figure.
6. **Coming soon** (`coming/`): new, redesigned and coming cars for the US and Canada, with their dates, prices, what is new and where we read it. They stand under covers until there is a photo we may show. `coming/#canada` opens the Canadian order and `coming/#honda-cr-v-2028` one car.
7. **Shortlist** (`shortlist/`): up to six cars, side by side, with a note for each and one favorite. The list stays in the visitor's browser. Sending it makes a link that holds the whole list, so there is no account and nothing is stored on a server; the other person can mark a pick and send it back the same way.
8. **The company** (`about/`, `numbers/`, `money/`): who is behind the site, where its numbers come from and how it makes money. `tools/company-pages.mjs` writes them and counts everything from the data; the look is `css/company.css`. What only the owner can say (why the site exists, name and photo, email, where the company is registered, the promise about rankings) is in `data/company.json`: while `draft` is true an empty answer shows as a dashed box, and with `false` it is left out. Set it to `false` before going live.
9. **How cars work** (`learn/`): what the words on a spec sheet mean. A glass car opens it, with a switch: Gas, Hybrid, Electric (`#works/hybrid`, `#works/volt/battery`; the same stands on the home page, `lesson` in `tools/learn-page.mjs`). Then nine questions (`#kinds`, `#engine`, `#drive`, `#gearbox`, `#power`, `#towing`, `#helpers`, `#charge`, `#cold`), each with one picture that answers to a tap or a slider, and a word list (`#words`, one word is `#word-cvt`, each with an example from our cars). The words and the driver aids are in `tools/words.mjs`, shared with the question box. `tools/learn-page.mjs` writes the page and takes every figure about a car from the data; what comes from elsewhere is in `SRC` there, with its address. An address can bring its answer along: `#engine/hybrid`, `#drive/rear`, `#gearbox/auto`, `#power/ford-explorer`, `#towing/5000`. The home page shows the same car with the same names, and the lines of every car's facts lead here. `js/learn.js` moves the pictures and is shared with the page builder, `css/learn.css` is the look.

The menu has five places and the shortlist: Find my car, Compare, Every car, How cars work, Coming soon. "Find my car" is one place with three ways to go about it: Help me choose (`help/`), Best for you (`best/`) and Will it fit? (`fit/`). Each of their pages names all three in a row above its heading (`finds` in `tools/build-pages.mjs`), and the footer lists them too.

The guide (`help/`, "Help me choose") asks up to six questions, lets the cars that don't fit drop out, and names one to start with, with two more, what each has of what was asked for, its catch, the trim we would buy and the ones that just missed. The answers stay in the address: `help/#who-kids--max-40000--use-snow` opens with them given.

"Will it fit my life?" (`fit/`) loads the trunk of any car with the visitor's own things. It opens with six ready-made loads as pictures (`SETS` in `tools/fit-page.mjs`, `pictures/loads.webp`), a see-through car that shows how they lie, and what is in the trunk now. Every other thing waits under "Add something", the people and child seats under "On board". Below, the five cheapest cars that take it all; the trunks of all cars, seen from above, are closed under them. The address keeps the load: `fit/#honda-cr-v/stroller-1,big-2/4/1` is a stroller and two suitcases with four people, one of them in a child seat. Each car's page, the showroom's trunk and the question box lead here.

Cost is one part among the others, and it leads no car's page. The best-pick pages are the exception: among the cars that have everything asked for, the one that costs the least to own comes first, and the page says so.

## Run it on your computer

    npx serve .

Then open the address it prints. Opening `index.html` directly will not work, because browsers block the car data from loading that way.

## Where things are

| Path | What it holds |
| --- | --- |
| `css/look.css`, `js/look.js` | What every page shares: lettering, colors, header, footer, buttons, tabs, the heart; the header's color over dark and light parts, headings that come up softly, and the way from page to page (below) |
| `css/parts.css` | Pieces that several pages share, such as sliders, folded lists and the small windows |
| `pages/home.html`, `css/front.css`, `js/front.js` | The home page (the builder adds the menu and footer and writes `index.html`; edit the source, not the result), its look, and the brand wall, the ten best sellers, the price finder and two cars side by side. One thing to a screen; the numbers behind a pair are on `compare/` |
| `js/wall.js` | The turning room behind the cars: one lamp per car. Used on the home page, `coming/` and `shortlist/` |
| `js/ask.js`, `tools/answers.mjs` | The question box: which car, versions, features and topic a question is about (fixed rules, no AI), and the answers about each car. The page builder writes them to one file per maker, `cars/answers-<maker>.json`, from the same data as the cars' pages. For lists by feature it writes `cars/features.json`: every version of every car with a letter per feature (standard, for extra money, not there, not confirmed). The words people use for a feature are in `HAS` and `PARTS` in `js/ask.js`. "Without", "no" and "not a" right before a feature, a body, an engine or a brand leave it out (`NO`) |
| `css/who.css` | "Who's it for?": nine kinds of buyer as photographs from edge to edge, on the home page, on `best/` and at the end of a ranking |
| `data/scenes.json` | What each of those scenes shows and which part to keep in view (`at`, and `up` behind a ranking's title on a phone). The pictures (`pictures/scenes/<id>-tall`, `-1600` and `-2400.webp`, made with AI) are not in this repository; without them the car that comes first stands there |
| `pages/showroom.html`, `css/hall.css`, `css/floor.css`, `js/app.js` | The showroom page, written to `showroom.html`: the hall with the car, the sections below it, and choosing cars, sharing and saved settings |
| `js/showroom.js`, `js/studio.js`, `js/solid.js` | The room for drawn cars and for two or three cars of any kind, the room for a solid car made from photos (`solid` in `data/media.json`), and that car. Both rooms answer to the same calls, and `enter()` in `js/app.js` picks one |
| `js/body.js` | The 3D cars: our own design per body type, sized from each car's measurements |
| `js/face.js` | Where we have photographs of the real car, the showroom opens with them: front, back and inside, whichever there are, then "X-ray", which every car has (`js/works.js` brings the glass car over from the car's own page, the hybrid where a hybrid version is chosen), and "Turn it in 3D". In the cabin a tap on the screen, the wheel or the gear lever darkens the rest, moves the photograph until that part stands beside the words, and says what it is. The first photograph is part of the page itself. The 3D car is built when someone asks for it or when the garage comes near |
| `js/podium.js`, `js/tags.js`, `js/garage.js`, `js/card.js` | The car on the first screen and its two views, the names written around it, the garage (`plan` draws one from above, `open` the 3D one the car drives into) and the share picture |
| `js/explore.js`, `js/panels.js`, `js/reel.js` | Every spec on the part it describes (in a sheet over the page), the drawing for each part, and the two rows of pictures, Outside and Inside |
| `js/duel.js`, `js/compare.js`, `tools/compare-page.mjs` | Two cars side by side: the names you can change, who each car is for (home page and `compare/`) and the numbers line by line (`compare/` only); "Look inside both" (`insidePart` in `tools/works.mjs`) and "Sit inside both" (`cabinsPart` in `tools/cabin.mjs`); and what a chosen name does on the pages about one pair |
| `js/cabin.js` | Looking around inside a car: real wide photos you turn in, and the small plan that shows where you look from (`around` in `data/media.json`) |
| `js/gets.js`, `js/steps.js`, `js/signs.js`, `js/scenes.js`, `js/inside.js`, `js/extras.js`, `js/coat.js`, `css/gets.css` | "What should your CR-V have?": everything a car can have as tiles to tick, the cheapest trim that has it all (rules in `js/pick.js`), what one trim has over another, one icon and one plain name per feature, and what it does, drawn from above on the road or inside the car. `coat.js` mixes the car from above in the paint on show |
| `js/seat.js` | The same feature from the driver's seat: one view without it and one with it, with a line to drag between them. The views (`pictures/seat/<name>-low` and `-high`, made with AI) are not in this repository; without them the feature is only drawn from above |
| `tools/car-page.mjs`, `tools/pair-page.mjs`, `tools/list-page.mjs`, `tools/pieces.mjs`, `css/sheet.css`, `js/sheet.js`, `js/cars.js` | The reading pages: one car, two cars, the list of every car, and what they share |
| `tools/trims-page.mjs`, `js/trims.js`, `js/versions.js`, `css/trims.css` | Every spec, trim by trim: what each step up adds, and a table where a line runs as far as the figure stays the same. In the browser the same code filters it and compares up to four trims (`trims/#us-le-fwd.us-se-fwd`). `js/versions.js` knows what each trim is called, costs, adds and offers |
| `tools/which.mjs`, `js/pick.js` | The same question in short on a car's page: the tiles that tell its trims apart, the cheapest trim that has what you ticked, what it adds, and the prices of all trims. "See it on the car" takes the ticks along to the showroom. The first words are written by the builder, with the same code that changes them in the browser |
| `tools/cost.mjs`, `js/sums.js` | What it costs to own, for one car or two: the car stands on its costs, each as high as its share, and one slider (miles a year) lifts it. Every other number waits behind "Change", and a tap on a part explains it. For a car whose fuel use nobody has published, the total is "before gas". A visitor's numbers stay on the device (`goodmile.numbers`, only what differs from ours) and count on every page (`mine()` in `js/facts.js`) |
| `tools/best-page.mjs`, `js/best.js`, `js/guide.js`, `css/best.css` | The nine rankings: each one's rules, its dial, what it is sorted by, and the reasons it gives. A car with a figure missing is left out and named, never guessed |
| `tools/means.mjs` | "All the facts" on a car's page: what a line such as Transmission or Towing means for this car, in two or three sentences worked out from its own figures, with a way to the picture in `learn/` |
| `tools/works.mjs`, `js/works.js`, `css/works.css` | "How the CR-V works" on a car's page: the car as glass in the dark. Amber dots show the way of the gas and blue ones that of the electricity; tap the engine, the gearbox, the tank or the hitch and it lights up, with one answer on what this car has there. A model that is also sold as a hybrid has both, with a switch: `cars/honda-cr-v/#works/hybrid/battery`. `inside` writes one car with the names and answers it is given, `several` puts more of them in one place: that is how `learn/` and the home page show gas, hybrid and electric. `Works.part` fetches the same car for the showroom and for two cars side by side, so it is drawn and explained only once. Every figure comes from the car's own data; what a sentence claims beyond that has its source in `tools/see-works.mjs` or `tools/learn-page.mjs` |
| `tools/cabin.mjs`, `data/cabins.json` | "Inside the CR-V" on a car's page (`cars/honda-cr-v/#cabin/screen`): a photograph of the cabin, and what each thing in it is, on which versions, and what nobody has confirmed. `data/cabins.json` says where the screen, the wheel, the heat controls, the gear selector, the phone tray, the seats and the mirror are in each photograph, in hundredths of its width and height, and what kind of heat controls and gear selector the car has. Both were read off the photograph by eye, so an entry counts only for that photograph (`of`): with another one the part is left out until its places are marked again. `SINCE` holds what has changed since an older photograph was taken, with the sources above it. Cars without a photograph of the cabin have no such part, and the photographs are not in this repository, so its own pages don't show it. The rings, the moving photograph (`sit`, `glide`) and the page that moves up until an answer is on the screen (`bring`) are in `js/works.js`, the look in `css/works.css` (`.q-…`) |
| `tools/hybrid.mjs`, `js/even.js` | "Gas or hybrid?" on the page of a car that comes as both: the cheapest hybrid against the gas version closest to it, and from how many miles a year it pays off. It moves with the slider of the cost part and counts the visitor's numbers too |
| `tools/help-page.mjs`, `js/help.js`, `css/help.css` | The guide. `tools/scene-answers.py` cuts the photographs on its answers out of the scene pictures; without those pictures the answers are plain buttons. Every version of a car goes along with its price, so all-wheel drive or a hybrid is priced as the version that has it. Fixed rules pick the cars (`rules` and `run` in `js/help.js`) and read typed messages (`hear`). Where the page may ask Claude (`claude.use('sample')`, only in the private previews), AI reads and answers typed messages, with two tools that return our own figures; if that fails the fixed rules take over. A public site needs a small server of its own for that part |
| `tools/fit-page.mjs`, `js/fit.js`, `css/fit.css` | "Will it fit my life?": the page, what a tap does, and its look. `js/load.js` has the rules: it packs the things for real, with room to spare, and folds only seats nobody needs. Where nobody has published a trunk's size, it takes the range of measured trunks like it and says "should fit" or "we can't tell" |
| `js/trunk.js` | The see-through car: the body from `js/body.js` as glass, its seats, wheel housings and the things in it, each at its size. Without WebGL the page shows the trunk from above instead |
| `tools/watch.mjs`, `js/sheet.js` | What each safety feature watches: the part on each car's page where the feature you pick lights up its area around the see-through car, with a sentence on what it does and which trims have it |
| `tools/owners.mjs`, `js/owners.js` | What owners complain about: the part on each car's page (numbers above a see-through car, the part of the car each one is about, and what owners wrote), and the short lists on the rankings and on the pages about two cars |
| `tools/words.mjs`, `learn/words.json` | What the words on a spec sheet mean (`WORDS`), the driver aids (`AIDS`), two words held against each other (`PAIRS`) and whole questions (`QUESTIONS`), once for "How cars work" and for the question box. The first sentence of a word is its headline; `ask` is how people type it, `car` the car it is shown on, `lit` the part that glows, `eg` an example worked out from the data. The page builder writes them for the box to `learn/words.json` and stops when a car lacks the part or a next question doesn't exist |
| `js/carry.js`, `fit/data.json` | What someone carries, read from a plain question ("Will two golf bags fit in the Camry?"), for the question box on the front page. The page builder writes the trunks it needs to `fit/data.json` |
| `tools/soon-page.mjs`, `js/soon.js`, `css/soon.css` | New and coming cars, and the note on a car whose next version is on its way |
| `tools/kept-page.mjs`, `js/list.js`, `js/shortlist.js`, `css/list.css` | The shortlist: hearts and the count in the header on every page, and the page itself |
| `js/facts.js` | The sums and wording: cost, differences, garage fit. Shared by the showroom and the page builder |
| `data/cars.json`, `data/recalls.json` | Every car on the site, and its recalls in the US and Canada, made by `tools/import-cars.mjs` |
| `data/crash.json` | What the Insurance Institute for Highway Safety found in its own crash tests, per car, with what a result does not cover, made by `tools/import-crash.mjs` |
| `data/owners.json` | What owners report about each car: how many complaints of how many, one owner's own words with the date, and what each kind of buyer writes, made by `tools/import-owners.mjs` |
| `pictures/parts/`, `data/parts.json` | The see-through cars with every part that owners complain about lit, and where each part goes, drawn by `tools/see-through.mjs`. `see` holds the camera, the outline and a few places of each car, so that an area can be drawn around it and pass behind it |
| `pictures/works/`, `data/works.json` | The glass cars of "How it works", drawn by `tools/see-works.mjs` for the version each page starts with: the dark car, below it every part that can be lit, and in the list where each part, its name and the way of the power go |
| `data/deep/`, `data/verdicts.json`, `data/picks.json`, `data/launches.json` | Every trim of each car, what we think of it and the trim to get, and the coming cars, each brought in and checked by its own tool in `tools/` |
| `data/words.json` | The words for the gas version of a model whose verdict describes the hybrid |
| `data/site.json`, `data/pairs.json`, `data/brands.json`, `data/best.json`, `data/sales.json` | The site's name and web address, matchups with their own page, the brands on the wall, the best sellers, and units sold with their source |
| `data/trunks.json` | Every trunk's depth, width and height with its source, the measured trunks we take our ranges from, and the size of each thing with an example. Beds of pickups come from each car's own file |
| `data/small.json`, `data/top.json` | Where each car's nose, tail, roof and tires are in its picture, and the size of each picture from above. `lid` in `top.json` is where the roof lies, for cars sold with a second roof color |
| `pictures/cars/`, `pictures/top/`, `pictures/room/` | Our own renders: each car at real size on one canvas and from above (generic shapes, not the real styling), covered cars (`cover-*.webp`), and the empty rooms. `pictures/top/<id>.webp` shows the paint a car opens in; `<id>-paint.webp` holds four pictures under each other (the car without its paint, how much paint lies where, and the same two with the roof off), so one file does for every color |
| `pictures/things.json`, `pictures/things.webp`, `pictures/trunk.webp` | The things people carry as our own 3D models, as small pictures for the tiles, and the loaded car on the front page. No brands |
| `cars/`, `compare/`, `best/`, `coming/`, `shortlist/`, `pictures/share/` | Pages and link pictures made by the tools. Don't edit them by hand |
| `data/media.json` | Real photos or 3D models, per car, and who made them |
| `vendor/` | three.js r147 (MIT license) and the Mona Sans typeface (SIL Open Font License) |

## Add or update cars

Put the cars in a table with one car per line and columns split by `|`, then run:

    node tools/import-cars.mjs path/to/table.psv path/to/recalls.json
    node tools/build-pages.mjs

A car's trims file (see "Exploring one car") comes first, because the car's row takes its Canadian price from there when both are for the same model year.

The second command writes every page.
If a car's size or price changed, retake the link pictures first (needs Playwright):

    npx serve . &
    node tools/make-pictures.mjs http://localhost:3000/

## Crash tests

The government's stars come with the car table. The insurance institute's results are a file of their own: `node tools/import-crash.mjs path/to/iihs.json` checks each car and result, leaves out results for an older design, and writes `data/crash.json`. What a result does not cover is in `SAY` in that script, because the pages say it too. `Facts.TESTS` gives each test its plain name and puts the front crash with a passenger in back first. In `js/best.js` the rule `BACK` asks for Good or Acceptable in that test on the lists for families and for three kids, and every other list says so where a car did worse.

## What owners complain about

Owners send complaints to the US safety agency (NHTSA), which publishes them. The ones that repeat are sorted by hand, one file per car. Then:

    node tools/import-owners.mjs path/to/folder
    npx serve . &
    node tools/see-through.mjs http://localhost:3000/
    node tools/build-pages.mjs

The first command puts the most reported problem first and writes `data/owners.json`. The table `PART` at its top says where in the car each problem sits, so a new problem needs a line there. `SPAN` has the model years that a total counts, where those are more than the years of the problems named, and `SAY` our words for a few sentences that said more than their count; the command tells when a line there is no longer needed. The second draws the cars (needs Playwright; about 40 seconds a car, two at a time, or only the cars you name after the address).
A quote is always an owner's own words, spelling mistakes included, with a link to the complaint. A quote marked `hold` in the file stays out. Nobody has checked these complaints, and a car that sells more gets more of them, so the pages never rank or compare cars by how many there are. What an owner likes is only shown where a source for it was found.

## How it works

    npx serve . &
    node tools/see-works.mjs http://localhost:3000/ 3
    node tools/build-pages.mjs

The first command draws the glass car of each page in the dark (needs Playwright; about 50 seconds a car, three at once here). `IS` at its top says which machine sits in the version a page starts with: how many cylinders and which way they lie, a turbo, which wheels are driven, where a hybrid keeps its battery, on which side an electric car charges. When a car's data no longer fits its line there, the command stops and says so. The hybrids of gas models are drawn in the body of their gas model under the name `<car>-hybrid`; where each keeps its battery and motors, with the source, is in the comment above `IS`. Add car ids to draw only those, or `--where` after a change that moves no part, to write down again where the names, the power and the car's edge are without drawing. The answers themselves are in `tools/works.mjs`.

## New and coming cars

The list is a file of its own. `node tools/import-launches.mjs path/to/launches.json` checks that every date and price names its source, writes `data/launches.json`, and the page builder does the rest. A date or price nobody has confirmed is `null` there and reads "No date yet" or "Not announced" on the page. A photo in `data/media.json` under a coming car's own `id` takes its cover off, and so does the photo of the car we already have when the new one is only an update or a new version. The line under it says what differs. Where a page of ours is about a new design and the photo is older, every page says "the old design". The six covers are our own shapes under a cloth: `cover()` and `shape()` in `tools/soon-page.mjs` pick one by body type, because we may not show the makers' photos.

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
- `photo`: says that the car's picture in `pictures/cars/` is a real photo: `shows` (the year and version in it), `by`, `link`, `license` and `terms`. The credit stands beside the picture on every page and on `credits/`. `big` says there is a larger one in `pictures/cars/big/`. `hex` is the paint in the photo; the car opens in it wherever it is drawn. Photos are never mirrored: where the car faces right, `"faces": "right"` lets it roll that way.
- `hex`: the paint in the car's picture. The light behind the car takes a hint of it on its own page, side by side, in the rankings and among the best sellers (`sky()` in `tools/build-pages.mjs`). Black, white and gray cars keep the plain light.
- `views`: more photos of that car for the first screen of the showroom, in one file (`src`, 1600 wide): `back` and `cabin`, each with its own `alt`, `shows`, `by`, `link`, `license` and `terms`. Two pictures in one file stand one above the other, and `half` says which is which (0 above, 1 below). `cut` marks a car that is cut out on the same canvas as the front, so it stands on the same floor. In a photo of the cabin, `wheel` says where the middle of the steering wheel is, as a share of the width (.2 if missing), so that no screen cuts it in two; `tools/small-cars.py` finds where the dashboard begins. What a photo shows is written as "2025 Model Y, European version"; `Facts.shows` makes the line under it, "2025 Model Y shown, European version".

Only use pictures and models licensed for a public commercial website. Manufacturer press photos are usually for editorial use only.

- `parts`: a photo for each part of the car in the rows Outside and Inside and in the sheet with its facts, by the part's id in `PARTS` (`js/explore.js`): `wide` (1760 by 1100), `tall` (for phones), `alt`, `credit` and `link`. A part without a photo shows its drawing.
- `around`: wide photos to look around from inside the car. They take the place of the Inside row (`js/cabin.js`). `base` is their folder, `note` the line under them, `size` the car's length and width in tenths of a meter, and `places` the photos in the order you meet them when you keep turning right. Each has the `part` whose figure stands under it, its `name`, `src` (the file name; `-w.webp` for computers and `-t.webp` for phones are added), `size` in pixels, `wide` (how many degrees across the whole photo saw), `lean` (how far it looks up, minus for down), `cut` (the part of the width that was kept, counted from the left), and for the plan `eye` (meters times ten from the middle of the car, to the right and to the rear) and `head` (degrees from straight ahead, clockwise). Set `wide` right and doors and wheels straighten as you turn to them. A photo that saw less than about 60 degrees leaves too little to turn in.
- `stand`: the car alone, cut out of the showroom's first view (`src` and `big`). It stands in the showroom until 3D is ready, exactly where the 3D car will be, so nothing jumps. Its place is worked out in `css/hall.css` from the same camera as `js/podium.js`; change one and the other has to follow.
- `close`: one strong picture for the way into the showroom at the end of the home page, `wide` and `tall`, with `alt`.
- `wide`: photos from edge to edge between two parts of the car's page. Each has `after` (the part it follows, `verdict` or `safety`), `wide` for computers, `tall` for phones, `alt`, a heading `h` and a line `p`. With `at: "right"` the words stand on the right, where the car leaves room.
- `top`: the car seen from above, for the features section.

## How a page is laid out

- A heading says what the part is about, and one short grey sentence of the same size under it says what to expect or do (`.sub` in `css/look.css`). Keep that sentence to 45 letters or fewer, so it stays on one line on a computer and two on a phone. Longer notes go under the figures (`.note`).
- `.open` puts the heading on the left and the part's controls on the right; under 900 px they stand below each other.
- The bar at the top of long pages (`.jump`) names the parts of the page. On a phone `js/look.js` turns it into one line: the part you are in, which opens a list of all parts, and the page's one action (`a.go`), which appears once the first screen has gone. A link or button marked `data-more` is only in the phone's list.
- On a car's page, from 1100 px of width, the car of the first screen stays on the right while the verdict and our pick pass by on the left (`.beside` in `css/sheet.css`). It leaves with them, before the table of trims. There the bar at the top is out of sight until you read the first part (`.in`, set by `js/sheet.js`), so nothing crosses the car. Where the car's nose and tail are in its picture comes from `data/small.json`.
- The areas around the see-through car are drawn when the pages are built, one for each kind of feature (`Z` in `tools/watch.mjs`), in meters and in the picture's own perspective. They show where a feature looks, not how far, and the page says so. A new kind of safety feature needs a line there. After a change to a car's shape, run `tools/see-through.mjs` with `--where` to write its places down again.
- On screens under 900 px the menu is a bar at the bottom (`.dock`): Home, Find my car, Compare, Cars, Shortlist. It slides away as you scroll down and comes back as you scroll up. Anything else that sticks to the bottom has to stand on it: `bottom:var(--dock)`; a part that fills the screen is `var(--full)` high.
- A car's name in a title that can be changed is a `.swap`: plain words with a line under them, and the browser's own list on top.
- Long tables of everything stand at the end of a page and stay closed (`details.more`). A link to a closed part (`#every`) opens it (`js/sheet.js`).
- A price or a list that was only found for the 2026 model says so wherever it stands (`last` in `js/steps.js`), and a price nobody confirmed reads "Price not confirmed", never as free.
- Where two cars are compared, both stay in view: a small picture of each (`.mini`) stands over its column of numbers and sticks to the top.
- In "What should your CR-V have?" a phone keeps the answer (the trim, its price and why) and the picture in sight while the tiles go by. What a feature does opens under its tile.
- Boxes that fill the screen use `overflow:clip`, not `hidden`: a hidden box can still be scrolled by the browser, which then shows an empty strip.

## How things move

Scrolling only moves the page. Swiping goes to the next picture, car or brand, and the names, lamps and cars of the home page move as one row (`js/front.js`, one number for all of them). Nothing melts into anything else.

From page to page the old page leaves, the new one comes up softly, and the header stays. The car you press goes along: its picture glides to its place on the next page. `css/look.css` names those places (`view-transition-name: car`), and `js/look.js` names the picture it starts from. Browsers that can't do this load the page as usual, and people who ask for less motion only get the fade.

## Exploring one car

Every spec sits on the part of the car it describes (`js/explore.js`). It works for all cars from `data/cars.json`. A car with a file in `data/deep/` also gets every version, real paint and seat colors, features by version and a source for each fact.

To add one: `node tools/import-deep.mjs path/to/car.json`. The script checks sources, versions and part names, then writes `data/deep/<id>.json` and the index. No code changes are needed. Safety features that a file leaves out and that the maker's own page or the law puts on the car are filled in from `SURE` in that script, with their source; what the file says goes first. A pickup's `body` (such as "Crew cab") becomes part of the trim's name. Where the file's `gaps` say that prices of four-wheel drive or other cabs are missing, the pages say so instead of calling them unavailable. `data/deep/toyota-rav4.json` is the example to follow. A version missing from a spec shows as "Not confirmed", never as "no". Parts, camera views and wording are in `PARTS` at the top of `js/explore.js`.

Canadian trims have `country: "CA"` and ids that start with `ca-`. Their prices come three ways, and `Versions.canada` tells them apart: with `dest` (delivery and fees named on their own), with `feesIncluded: true` (everything is in the price already), or without `dest` (the charge isn't published, so the pages say "plus delivery" and add nothing up). When one trim of a car is only known with fees included, all its Canadian trims are shown that way so they can be compared. `cars/<id>/trims/#canada` opens the Canadian table.

## What it costs to own

`Facts.perMile` in `js/facts.js` adds lost value, delivery, sales tax (when the visitor gives a rate), loan interest, fuel, insurance and upkeep, and also divides them by the miles driven. Lost value, insurance and upkeep come from `data/ownership.json`, where each car has `left` (percent of its new price it is still worth after 5, 7 and 10 years), `insurance` (dollars a year), `upkeep` (cents a mile, from what Edmunds counts for that car, or the average of cars like it) and their sources. They are US averages and are always labelled as estimates. `leftGuess` lists the years worked out from similar cars. `left` is for a car that has driven an average distance, which is `Facts.BASE.miles` a year here. `worn` says what other distances do to that price: how many dollars a year a car of its size (`wornAs`) loses less at 10,000 miles and more at 20,000 than at 15,000, from AAA’s Your Driving Costs. More miles than ours add a part of their own to a total, `high`; fewer make the lost value smaller. The table of sizes is in `tools/import-ownership.mjs`. `node tools/import-ownership.mjs path/to/ownership.json` writes the file. It stops at an explanation it has no words for, so every figure on the pages says how it was found. Visitors can enter their own insurance price. A car without a delivery charge, fuel use or value figure shows its price only.

### Hybrids of gas models

A hybrid keeps its value, costs to insure and needs upkeep in its own way, so `data/ownership.json` has figures for twelve hybrids beside their gas models. Each of them (`c.also` in `tools/build-pages.mjs`, `ALSO` for all) is a car of its own in the nine rankings, in the question box, on `compare/` and in `data/pairs.json`, where it is named with `-hybrid` after its model. `Facts.key` gives that name and `Facts.line` the model it is saved under on the shortlist. A ranking lists a model once, as the version that costs less to own. A hybrid nobody publishes a resale value for stays out of the rankings. What the file of a car doesn't say about its hybrid is left open and never copied from the gas version, a crash test of the gas version included.

## Pictures in the panels

`js/panels.js` draws one picture for each part of a car: the car in a 9 by 18 foot parking space, a horsepower dial, the driver's legroom, the back seat shared by two or three people, both screens at their real sizes, the trunk with the seats up or folded, ramp angles and a 6-inch curb, crash results where the hit lands, and a receipt for the years you keep it. The rows of pictures and the sheet with a part's facts use the same drawings. Everything in them comes from the car's own figures, and a figure nobody confirmed for the chosen version is left out. The parking space and curb are common US sizes, not legal minimums.
