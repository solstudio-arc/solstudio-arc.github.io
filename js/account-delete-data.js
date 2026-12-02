async function loadAccountDeletionGuide(id) {
    try {
        const config = await fetch("data/app-api.json", { cache: "no-store" });
        if (config.ok) {
            const { url, publishableKey } = await config.json();
            if (url && publishableKey) {
                const endpoint = new URL("/rest/v1/public_account_deletion_guides", url);
                endpoint.searchParams.set("id", `eq.${id}`);
                endpoint.searchParams.set("limit", "1");
                const response = await fetch(endpoint, {
                    headers: { apikey: publishableKey },
                    signal: AbortSignal.timeout(4000)
                });
                if (!response.ok) throw new Error(`Account deletion API: ${response.status}`);
                const rows = await response.json();
                if (!Array.isArray(rows)) throw new Error("Unexpected account deletion response.");
                return rows[0] ?? null;
            }
        }
    } catch (error) {
        console.warn("Account deletion API unavailable; using bundled data.", error);
    }

    const response = await fetch("data/account-delete.json", { cache: "no-store" });
    if (!response.ok) throw new Error(`Account deletion JSON: ${response.status}`);
    const { apps } = await response.json();
    return apps.find(app => app.id === id) ?? null;
}
