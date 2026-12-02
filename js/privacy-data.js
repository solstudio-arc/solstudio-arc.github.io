async function loadPrivacyPolicies(id) {
    if (id === "") return [];
    try {
        const config = await fetch("data/app-api.json", { cache: "no-store" });
        if (config.ok) {
            const { url, publishableKey } = await config.json();
            if (url && publishableKey) {
                const endpoint = new URL("/rest/v1/public_privacy_policies", url);
                endpoint.searchParams.set("order", "position.asc,id.asc");
                if (id) {
                    endpoint.searchParams.set("id", `eq.${id}`);
                } else {
                    endpoint.searchParams.set("select", "id,name,icon,iconAlt,chips");
                }
                const response = await fetch(endpoint, {
                    headers: { apikey: publishableKey },
                    signal: AbortSignal.timeout(4000)
                });
                if (!response.ok) throw new Error(`Privacy API: ${response.status}`);
                const policies = await response.json();
                if (!Array.isArray(policies)) throw new Error("Unexpected privacy API response.");
                return policies;
            }
        }
    } catch (error) {
        console.warn("Privacy API unavailable; using bundled data.", error);
    }

    const response = await fetch("data/app-privacy.json", { cache: "no-store" });
    if (!response.ok) throw new Error(`Privacy JSON: ${response.status}`);
    const { apps } = await response.json();
    return id ? apps.filter(app => app.id === id) : apps;
}
