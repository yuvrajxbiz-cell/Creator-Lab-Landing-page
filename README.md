# Creator Lab VIP landing page

This repository contains the production landing page for `thecreatorlab.online`.

The checkout uses Whop's official embedded checkout loader for plan
`plan_EpMzrh54jbZxQ`, with a hosted-checkout fallback. The `/api/country`
function reads Vercel's IP-country header before mounting the checkout so the
buyer's billing country is preselected.

The Apple Pay verification file is proxied through `vercel.json`. The production
domain must also be registered in Whop's embedded-checkout payment-domain
settings before Apple Pay appears on supported Safari and iOS devices.
