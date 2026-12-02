async function fetchHomeNotice(id) {
    const config = await fetch("data/app-api.json", { cache: "no-store" });
    if (!config.ok) throw new Error("App API configuration unavailable.");
    const { url, publishableKey } = await config.json();
    if (!url || !publishableKey) throw new Error("App API is not configured.");

    const endpoint = new URL("/rest/v1/public_home_notices", url);
    endpoint.searchParams.set("limit", "1");
    if (id) {
        endpoint.searchParams.set("id", `eq.${id}`);
    } else {
        endpoint.searchParams.set("order", "date.desc,id.desc");
    }
    const response = await fetch(endpoint, {
        headers: { apikey: publishableKey },
        signal: AbortSignal.timeout(4000)
    });
    if (!response.ok) throw new Error(`Homepage notice API: ${response.status}`);
    const rows = await response.json();
    if (!Array.isArray(rows)) throw new Error("Unexpected homepage notice response.");
    return rows[0] ?? null;
}
