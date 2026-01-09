export const componentCache = new Map();

export const checkCache = (path) => {
    if (!componentCache.has(path)) {
        const fetchPromise = fetch(path).then(
            async (response) => {
                if (!response.ok)
                    throw new Error(`Erro ${response.status}: ${response.statusText}`);
                return response.text();
            });
        componentCache.set(path, fetchPromise);
    }
}