# tupora.github.io

The Tupora website, served by GitHub Pages at <https://tupora.github.io/>.

| Page | File |
|---|---|
| Home | `index.html` |
| tp-archiver | `tp-archiver/index.html` |
| tp-tuner | `tp-tuner/index.html` |
| GhostFleet | `ghostfleet/index.html` |

It is plain HTML and CSS with no build step. Push to `main` and GitHub Pages publishes the
branch root. To preview it locally:

```bash
python3 -m http.server 8000
```

When a tool gains a database, a storage backend or a command, update its page and its row
under "Availability" on the home page.

Each product page has an animated "How it works" diagram: an inline SVG and a list of steps.
`site.js` explains the `data-on`, `data-wait` and `data-path` attributes that drive it. When a
change to `style.css` or `site.js` must reach visitors at once, raise the `?v=` number in the
three product pages.

Do not turn on GitHub Pages in the `tp-archiver`, `tp-tuner` or `ghostfleet` repositories
while these pages exist: a project site would take over the same address.
