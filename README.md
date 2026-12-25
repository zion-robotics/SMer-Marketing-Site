# The SMer Space — main website

Static, zero-dependency website for The SMer Space (Home, About, Academy, Agency, Talent Platform, Rate Card, Blog, Community, Contact, plus Team, Stories and FAQ). The Academy app is a separate project (`../academy`); this site links into it for Enroll and Login.

## Run it

```bash
npm run dev      # build to dist/ and serve at http://localhost:4180
npm run build    # build only
npm test         # browser tests (needs the server running and Google Chrome installed)
```

## Where things live

| Path | What it is |
|---|---|
| `src/pages/*.html` | One file per page. The first line is a `<!--meta {...} -->` block with the title, description, URL and active nav item. |
| `src/partials/` | Shared layout, header (desktop and mobile menu) and footer. |
| `data/site.json` | **Edit before deployment:** `siteUrl` (enables canonical and Open Graph URLs), `academyUrl` (where the Academy app is hosted), WhatsApp number and social links. |
| `data/ratecard.mjs` | Rate Card data, copied unchanged from `../ratecard/js/packages.js` (transcribed from `Rate Card.pdf`). The Rate Card page and comparison table are generated from it. Edit prices here only. |
| `data/blog.json` | Blog posts. Set `status: "published"` and add `content/blog/<slug>.html` to publish an article; `upcoming` posts show as "In the works". |
| `assets/css/site.css` | Design system: light (cream) and dark themes, components and responsive rules. |
| `assets/js/site.js` | Interactions: theme, mobile menu, reveals, ecosystem map, strategy stack, Rate Card tabs and compare, blog filter, contact form, hero field, cursor. |
| `assets/js/vendor/matter.min.js` | Matter.js 0.19.0 (MIT), the 2D physics engine for the homepage skills stage. Loaded only when that stage nears the screen. |
| `src/_original-draft-cream.html` | The cream draft this site was built from (reference only; not published). |

## Brand rules in code

The brand is always written **The SMer Space**: capital S and M, lowercase e and r in "SMer", even inside all-caps headings ("SMers" and "#TheSMerSpace" follow the same rule). Uppercase labels use `text-transform`, so inside any uppercase element wrap the name in `<span class="b">The SMer Space</span>` (or "SMer" in `<span class="b">SMer</span>`) to keep its casing. The test suite fails if any other spelling appears on screen.

## Motion and interaction

All motion is driven by scroll position, so it reverses when you scroll back up. Moving pieces are always real content, never decoration.

- **Skills stage** (homepage, Evolution section, `[data-skills]`): the "next layer" skills drop into a framed stage under the statement. Mouse or pen can grab and throw them; on touch, a tap flicks a pill and page scrolling is untouched. The physics loop sleeps when the stage is off screen or at rest.
- **Assembling sequences**: `.chain`, `.flow`, `.journey-line` and `.bridge-strip__flow` start scattered and lock into order as they scroll in. On inner pages, `.journey` and `.bridge` use the soft variant (`data-assemble="soft"`), where steps rise in sequence. Add `data-assemble` to any list to opt it in.
- **Also scroll-linked**: the moving-text band enters tilted and straightens; headings rise out of a mask; ink sections open with a clip; the ecosystem map pins and steps through its stages; the closing band headline settles into place.
- **Mobile**: offsets are scaled down. **Reduced motion**: the whole layer is off, physics never loads, and every list shows as normal static content.

## Deploying

`dist/` is plain static files (clean URLs as `folder/index.html`, plus `404.html`), so it works on Vercel or any static host. Not deployed yet.
