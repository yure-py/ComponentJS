export const getComponentBasePath = (path) => {
    const lastSlashIndex = path.lastIndexOf('/');
    return lastSlashIndex !== -1 ? path.substring(0, lastSlashIndex) : '.';
};

export const resolveRelativePath = (basePath, value) => {
    if (!value) return value;
    if (value.startsWith('http') || value.startsWith('/') || value.startsWith('data:')) return value;
    return `${basePath}/${value}`;
};