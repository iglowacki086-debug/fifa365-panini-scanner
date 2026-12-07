async function getEbayToken(env) {
  const basic = btoa(`${env.EBAY_CLIENT_ID}:${env.EBAY_CLIENT_SECRET}`);
  const res = await fetch("https://api.ebay.com/identity/v1/oauth2/token", {
    method: "POST",
    headers: {
      "Authorization": `Basic ${basic}`,
      "Content-Type": "application/x-www-form-urlencoded"
    },
    body: "grant_type=client_credentials&scope=" + encodeURIComponent("https://api.ebay.com/oauth/api_scope")
  });
  if (!res.ok) throw new Error("eBay OAuth nie powiódł się (" + res.status + "). Sprawdź klucze aplikacji.");
  const data = await res.json();
  return data.access_token;
}

export async function onRequestPost({ request, env }) {
  try {
    const { query } = await request.json();
    if (typeof query !== "string" || !query.trim() || query.length > 180) {
      return Response.json({ error: "Podaj nazwę karty do wyszukania." }, { status: 400 });
    }
    if (!env.EBAY_CLIENT_ID || !env.EBAY_CLIENT_SECRET) {
      return Response.json({ error: "Integracja eBay wymaga dodania EBAY_CLIENT_ID i EBAY_CLIENT_SECRET w Cloudflare Secrets." }, { status: 503 });
    }
    const token = await getEbayToken(env);
    const url = new URL("https://api.ebay.com/buy/browse/v1/item_summary/search");
    url.searchParams.set("q", query + " Panini FIFA 365");
    url.searchParams.set("limit", "20");
    const response = await fetch(url, {
      headers: {
        "Authorization": `Bearer ${token}`,
        "X-EBAY-C-MARKETPLACE-ID": "EBAY_DE",
        "Accept": "application/json"
      }
    });
    if (!response.ok) throw new Error("eBay Browse API zwróciło błąd (" + response.status + ").");
    const data = await response.json();
    const items = (data.itemSummaries || []).map(item => ({
      title: item.title || "Oferta eBay",
      price: Number(item.price?.value),
      currency: item.price?.currency || "",
      condition: item.condition || "",
      url: item.itemWebUrl || ""
    })).filter(item => item.url && Number.isFinite(item.price));
    const currency = items[0]?.currency || "EUR";
    const sameCurrency = items.filter(x => x.currency === currency);
    const prices = sameCurrency.map(x => x.price);
    return Response.json({
      source: "eBay Browse API",
      currency,
      count: items.length,
      items,
      stats: prices.length ? {
        min: Math.min(...prices),
        average: prices.reduce((a,b)=>a+b,0)/prices.length,
        max: Math.max(...prices)
      } : null,
      note: "To ceny aktywnych ofert, nie ceny zakończonych transakcji. Sprawdź, czy wariant i stan karty są identyczne."
    });
  } catch (e) {
    return Response.json({ error: e?.message || "Nie udało się pobrać ofert." }, { status: 502 });
  }
}
