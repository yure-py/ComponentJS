/**
 * Substitui padrões {{ variavel }} no HTML pelos valores da instância.
 * @param {string} html - O HTML em formato de string.
 * @param {object} instance - A instância da classe do componente com os dados.
 * @returns {string} O HTML com os valores preenchidos.
 */
export const interpolate = (html, instance) => {
    return html.replace(/\{\{\s*(\w+)\s*\}\}/g, (match, variableName) => {
        const value = instance[variableName];
        return value !== undefined ? value : '';
    });
};