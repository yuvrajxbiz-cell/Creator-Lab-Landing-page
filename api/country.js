const COUNTRY_CODE_PATTERN = /^[A-Z]{2}$/;

module.exports = function handler(request, response) {
  const rawCountry = String(request.headers["x-vercel-ip-country"] || "").toUpperCase();
  const country = COUNTRY_CODE_PATTERN.test(rawCountry) ? rawCountry : "US";

  response.setHeader("Cache-Control", "private, no-store, max-age=0");
  response.status(200).json({ country });
};
