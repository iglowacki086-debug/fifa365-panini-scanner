export async function onRequestPost({ request, env }) {
  try {
    if (!env.AI) return Response.json({ error: "Brak bindingu Workers AI. Dodaj AI binding w ustawieniach Cloudflare." }, { status: 503 });
    const body = await request.json();
    const dataUrl = body?.image;
    if (typeof dataUrl !== "string" || !dataUrl.startsWith("data:image/") || dataUrl.length > 8_000_000) {
      return Response.json({ error: "Prześlij zdjęcie JPG/PNG/WebP o rozmiarze do ok. 6 MB." }, { status: 400 });
    }
    const match = dataUrl.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
    if (!match) return Response.json({ error: "Nieobsługiwany format zdjęcia." }, { status: 400 });
    const mime = match[1], b64 = match[2];
    const prompt = `Przeanalizuj zdjęcie karty piłkarskiej Panini. Odczytaj wyłącznie informacje widoczne na karcie. Nie zgaduj. Zwróć sam JSON bez markdown:
{"player":"","number":"","variant":"","team_or_country":"","series":"","confidence":"low|medium|high","notes":""}
Jeśli czegoś nie da się odczytać, zostaw pusty tekst. Rozróżnij numer karty od statystyk.`;
    const result = await env.AI.run("@cf/meta/llama-4-scout-17b-16e-instruct", {
      messages: [
        { role: "system", content: "Jesteś dokładnym czytnikiem kart kolekcjonerskich. Nigdy nie dopowiadaj nieczytelnych danych." },
        { role: "user", content: [
          { type: "text", text: prompt },
          { type: "image_url", image_url: { url: dataUrl } }
        ]}
      ],
      max_tokens: 350,
      temperature: 0.1
    });
    let raw = result?.response || result?.result?.response || "";
    const fenced = raw.match(/\{[\s\S]*\}/);
    if (!fenced) return Response.json({ error: "AI nie zwróciło poprawnych danych. Spróbuj zrobić ostrzejsze zdjęcie." }, { status: 502 });
    const card = JSON.parse(fenced[0]);
    return Response.json({
      player: String(card.player || "").slice(0,100),
      number: String(card.number || "").slice(0,30),
      variant: [card.series, card.variant].filter(Boolean).join(" / ").slice(0,120),
      team_or_country: String(card.team_or_country || "").slice(0,80),
      confidence: ["low","medium","high"].includes(card.confidence) ? card.confidence : "unknown",
      notes: String(card.notes || "").slice(0,240)
    });
  } catch (e) {
    return Response.json({ error: "Błąd rozpoznawania AI: " + (e?.message || "spróbuj ponownie") }, { status: 500 });
  }
}
