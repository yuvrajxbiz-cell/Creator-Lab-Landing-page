module.exports = function handler(_request, response) {
  response.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=3600");
  response.status(200).json({
    name: "Creator Lab VIP",
    price: "$97",
    billing_period: "month",
    description:
      "Creator Lab's content systems, coaching, templates, dashboard, and private creator community.",
    whop_url: "https://whop.com/checkout/plan_EpMzrh54jbZxQ/",
    is_live: true
  });
};
