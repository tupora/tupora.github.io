# tupora.github.io

The Tupora website, served by GitHub Pages at <https://tupora.github.io/>.

| Page | File |
|---|---|
| Home | `index.html` |
| tp-archiver | `tp-archiver/index.html` |
| tp-tuner | `tp-tuner/index.html` |
| GhostFleet | `ghostfleet/index.html` |
| Design system | `design-system/index.html`, and one folder for each of its four parts |

The site and the design system share the same stylesheets, so a change in `design-system/`
changes every page. `tp-tuner/chart.css` holds the one chart that only the tp-tuner page uses.

It is plain HTML, CSS and JavaScript with no build step. Push to `main` and GitHub Pages publishes the
branch root. To preview it locally:

```bash
python3 -m http.server 8000
```

When a tool gains a database, a storage backend or a command, update its page and its row
under "Availability" on the home page.

Each product page has an animated "How it works" diagram: an inline SVG and a list of steps.
`design-system/motion/motion.js` plays it and explains the attributes that drive it. When a change
to a stylesheet or script must reach visitors at once, raise its `?v=` number on the home page,
the 404 page and the three product pages.

Do not turn on GitHub Pages in the `tp-archiver`, `tp-tuner` or `ghostfleet` repositories
while these pages exist: a project site would take over the same address.
