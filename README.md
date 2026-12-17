# Adkins Materials · WEST DIGITAL concept

Independent commercial demonstration for Adkins Materials in South Texas. This is a personalized adaptation of the PROMRESERVE v1.0 prototype (release 5040832). It is unaffiliated with the company and is not an official website. No data is submitted to Adkins Materials.

## Run locally

Requires Node.js 24+. No runtime dependencies.

```powershell
npm.cmd start
```

Open http://127.0.0.1:4181/ for the storefront, http://127.0.0.1:4181/#/business for the contractor portal, and http://127.0.0.1:4181/#/control for Control. Use the same browser profile to demonstrate the shared order lifecycle. To change the local port, set ADKINS_PORT.

## Presentation walkthrough

1. Scroll through the cinematic landing page. Explore bulk materials, delivery and contacts.
2. Calculate material volume from length and width in feet, depth in inches and optional allowance. Add rounded cubic yards to the cart.
3. Save a demo request with a preferred date and jobsite address or yard pickup.
4. Open Control. Confirm and reserve, prepare, mark ready, assign a compatible truck, dispatch and complete.
5. Open B2B to see order progress, project lists, delivery schedule and CSV specifications. Review stock movement, purchases and analytics in Control.
6. Reset the local demo from Control to restore sample data.

All prices and freight estimates are hypothetical USD amounts, exclusive of any actual tax or fees. Product weights, stock, costs, order histories, project addresses, fleet availability, warehouse layout and processes are synthetic. Capacity data represents published nominal capacities, not legal or operational payload calculations. Actual rates, availability and delivery scheduling must be confirmed by telephone.

The website uses localStorage only, with an independent storage key. There is no live checkout, login integration, employee access, backend or company data.

## Verify and prepare to publish

- `npm.cmd test` validates domain invariants, quote workflow, stock, truck capacity, cubic-yard estimation and persistence.
- `npm.cmd run lint` checks JavaScript and TypeScript syntax, imports and whitespace.
- `npm.cmd run build` emits static files under `dist/`; assets are relative to work on static hosting at a subpath. The published static build is kept in the `gh-pages` branch at its root.
- `npm.cmd run test:e2e` runs browser QA (start the server first, set ADKINS_PLAYWRIGHT to the local playwright-core package if needed).

Public demonstration: [GitHub Pages](https://dan2006190.github.io/adkins-materials-concept/). Source and demonstration deployment are maintained in separate branches of this repository.

## Official sources checked

- [Company and service information](https://adkinsmaterials.com/)
- [Product selection](https://adkinsmaterials.com/products/)
- [Pickup and delivery](https://adkinsmaterials.com/pickup-and-delivery/)
- [San Antonio service area](https://adkinsmaterials.com/san-antonio-tx/)
- [Schertz service area](https://adkinsmaterials.com/schertz-tx/)
- [New Braunfels service area](https://adkinsmaterials.com/new-braunfels-tx/)
- [Contact](https://adkinsmaterials.com/contact/)

The company publishes a phone number for current material pricing and delivery scheduling. Its pages present differing dump-trailer capacity figures, so the prototype directs customers to confirm the rental details by phone. Colors were adapted from the official site's green and olive identity. The AM icon is an independent conceptual mark.

See [asset notes](ASSET_LICENSES.md) for illustrative media provenance.

