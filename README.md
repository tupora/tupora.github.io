# tupora.github.io

The Tupora website, served by GitHub Pages at <https://tupora.dev/>. The `CNAME` file sets that
address, so keep it. The domain's DNS records are in Cloudflare, set to "DNS only" so that GitHub can renew
the certificate.

| Page | File |
|---|---|
| Home | `index.html` |
| tp-archiver | `tp-archiver/index.html` |
| tp-tuner | `tp-tuner/index.html` |
| GhostFleet | `ghostfleet/index.html` |
| Design system | `design-system/index.html`, and one folder for each of its four parts |
| Page not found | `404.html` |

The site and the design system share four stylesheets, `site.js` and `motion.js`, so a change to one of them
can change every page. What only one page has is in the `<style>` block of that page.

It is plain HTML, CSS and JavaScript with no build step. Push to `main` and GitHub Pages publishes the
branch root. To preview it locally:

```bash
python3 -m http.server 8000
```

When a tool gains a database, a storage backend or a command, update its page. On the home page, update
the table and the cards under "Supported and planned", and the map: its hidden description and its three
arrangements (`.map`, `.line-lists` and `.short-lines`).

Each product page has a drawing with wires above its route, once for each of three window widths.
`design-system/motion/motion.js` plays it and explains the attributes that drive it. For a new tool,
start from the template on the Website page of the design system.

When you change a file in `design-system/`, update the page beside it too: it documents that file.
`design-system/color/colors.json` holds the same values as `colors.css`, and the Color page compares them.

When a change to a stylesheet or script must reach visitors at once, raise its `?v=` number on every page
that loads it, the design system included. Three of those pages also print or build these links:

- `design-system/index.html`: the lines for the head of a page
- `design-system/website/index.html`: the page template, the link to `components.css`, and the script at the
  end that loads the examples
- `design-system/color/index.html`: the script that loads `colors.json`

Do not turn on GitHub Pages in the `tp-archiver`, `tp-tuner` or `ghostfleet` repositories
while these pages exist: a project site would take over the same address.
