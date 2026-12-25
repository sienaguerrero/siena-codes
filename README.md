# siena.codes

A Y2K-style web portal for the projects that live on siena.codes subdomains. Plain HTML, CSS, and JS in `site/`, deployed to GitHub Pages by `.github/workflows/pages.yml` on every push to `main`.

## Shared look

The sky, bevels, wordmark, tabs, marquee, LCDs and blinkie come from y2k-ui, a private repo. `y2k-ui.lock` pins a release by tag and full commit SHA. `site/y2k.css` and `site/y2k.js` are downloaded from that release and ignored by Git. This site's own CSS is in `site/css/`, and each page links only the files it uses (see Where things live).

Download the pinned files after cloning and whenever `y2k-ui.lock` changes. This uses your own GitHub login:

```bash
script/fetch-y2k
```

To move to another release, pass its tag, check the pages, then commit `y2k-ui.lock`:

```bash
script/fetch-y2k v0.3.0
```

The Pages workflow reads y2k-ui with a read-only deploy key, stored as the `Y2K_UI_DEPLOY_KEY` Actions secret. The build stops if the download fails or the tag no longer points to the pinned commit. Release tags never move. A fix gets a new tag.

## Webmaster doll

The doll in the Webmaster box is `site/img/webmaster.png`. It is built in siena-dollz, a private repo, and ignored by Git here. Every Pages build downloads the copy on that repo's `main`, so the portal shows a new doll with no change in this repo. The workflow also runs once a day, at 09:17 UTC, so a doll that lands on siena-dollz `main` is live within a day.

Download it after cloning, and again to see a newer doll locally. This uses your own GitHub login:

```bash
script/fetch-webmaster
```

The Pages workflow reads siena-dollz with a read-only deploy key, stored as the `SIENA_DOLLZ_DEPLOY_KEY` Actions secret. The build stops if the download fails or the doll is not 32 by 125, the size the pages and the HTML for Newbies lesson state.

## Where things live

- `site/css/shared.css`: the page width, the column grid, the footer, and the small text helpers. Every page links it first.
- `site/css/portal/`: the home page, one file per area: `masthead.css` (search and What's New), `left.css` (channels, clock, cursor picker and trail, webring), `directory.css` (the site list), `right.css` (webmaster, plus spacing for the y2k-ui under construction block), and `hits.css` (the hit counter).
- `site/css/lesson.css`: what both lesson pages share. `html-for-newbies.css` and `svg-anatomy.css` hold each lesson's own demos. The badges lesson keeps its own `.b88` CSS so view-source matches the code it teaches. The portal's badges are `y2k-b88` from y2k-ui.
- `site/js/portal/`: the home page scripts, loaded in order at the bottom of `site/index.html`. They share one global scope, so a file can use anything from a file listed above it. `sites.js` is the site list, `directory.js` draws it five at a time, with its channels, search and Back and Next buttons, `helpers.js` has the shortcuts they share, and `start.js` runs everything. `ring.js`, `clock.js`, `counter.js`, `cursor.js` and `console.js` each do what they say.
- `site/under-the-hood.html`: the server diagram page, with its layout in `site/css/under-the-hood.css`. `site/img/server-diagram.svg` and `server-diagram-mobile.svg`, the tall one phones get, are copies of the public bondi diagrams from the infra repo with their dark mode colors removed, because this page is always light. Redraw it there, then copy it here. Never copy the full diagram.
- `site/glossary.html`: the Glossary page, with its layout in `site/css/glossary.css`. Add a word as a `dt` and `dd` pair in A to Z order, add its letter to the jump links if it is new, and update the word count in the status bar.
- `site/js/guestbook.js`: the guestbook page.
- `site/js/svg-anatomy.js`: the SVG Anatomy lesson.

## Adding a site

Add an entry to `SITES` in `site/js/portal/sites.js` and a line to the What's New marquee in `site/index.html`. Channels, counts, search, and the webring all read from `SITES`.

## Run locally

Run `script/fetch-y2k` and `script/fetch-webmaster` first, then:

```bash
python3 -m http.server 4220 --directory site
```

To have the page update each time you save HTML, CSS or JavaScript, use Vite instead. It needs Node, and a connection the first time; after that, add `--offline` after `npx` to run it without one.

```bash
npx vite@8 site --port 4220
```

## Hit counter server

`counter/` is a small Roda app behind the Today, Total and #Viewing strip in the portal's footer. It runs at `counter.siena.codes` on the shared droplet, not on Pages. It has one route, `POST /hits`, which counts the visitor and answers with the three numbers. It sets no cookies and stores no addresses, only one count per day. `counter/deploy/README.md` covers setup and what each number means. Until the server is live the strip shows dashes.

```bash
BUNDLE_GEMFILE=counter/Gemfile bundle exec ruby script/test_counter.rb
```

```bash
cd counter && SITE_URL=http://localhost:4220 bundle exec puma --bind tcp://127.0.0.1:9298
```

## Guestbook server

`server/` is a small Roda app that takes guestbook entries a visitor chooses to send. It runs at `guestbook.siena.codes` on the shared droplet, not on Pages. It has one write route, `POST /entries`, and no route that reads entries back, so nothing a visitor writes is ever shown to another visitor. `server/deploy/README.md` covers setup, limits and how to read entries.

```bash
BUNDLE_GEMFILE=server/Gemfile bundle exec ruby script/test_server.rb
```

```bash
cd server && SITE_URL=http://localhost:4220 bundle exec puma --bind tcp://127.0.0.1:9297
```

## Going live at the apex

1. Push to `main`, then turn on Pages with Actions as the source:

```bash
gh api -X POST repos/sienaguerrero/siena-codes/pages -f build_type=workflow
```

2. Attach the domain before adding DNS:

```bash
gh api -X PUT repos/sienaguerrero/siena-codes/pages -f cname=siena.codes
```

3. At Porkbun, add four `A` records on the bare domain (`185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`), four `AAAA` records (`2606:50c0:8000::153` through `2606:50c0:8003::153`), and a `www` CNAME to `sienaguerrero.github.io`. Keep the Fastmail MX, SPF, and DKIM records as they are.

4. Once `dig +short siena.codes` shows the GitHub addresses and the deploy is green, check the cert. If it is still null after a few minutes, clear and re-set the cname, then enforce HTTPS once it reads `approved`:

```bash
gh api repos/sienaguerrero/siena-codes/pages --jq .https_certificate.state
```

```bash
gh api -X PUT repos/sienaguerrero/siena-codes/pages -F cname= && gh api -X PUT repos/sienaguerrero/siena-codes/pages -f cname=siena.codes
```

```bash
gh api -X PUT repos/sienaguerrero/siena-codes/pages -F https_enforced=true
```
