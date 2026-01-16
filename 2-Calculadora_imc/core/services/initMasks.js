/**
 * Inicializa máscaras de input para elementos num contêiner.
 * A máscara é aplicada a qualquer input que possua o atributo `data-mask`.
 * O caractere '#' no `data-mask` é um placeholder para dígitos.
 *
 * @example
 * <!-- Exemplo de uso em HTML -->
 * <input type="text" data-mask="###.###.###-##">
 *
 * @param {HTMLElement} container O elemento contêiner para buscar os inputs.
 */
export const initMasks = (container) => {
    const inputs = container.querySelectorAll('[data-mask]');

    inputs.forEach(input => {
        input.addEventListener('input', () => {
            const mask = input.dataset.mask;
            const value = input.value.replace(/\D/g, ''); // Remove tudo que não é dígito

            // Tenta identificar se é uma máscara numérica (ex: "###.##")
            const separator = (mask.match(/[^#]/) || [])[0];
            const isNumericMask = separator &&
                                  mask.split(separator).length === 2 &&
                                  mask.replace(new RegExp(`\\${separator}|#`, 'g'), '') === '';

            if (isNumericMask) {
                // Lógica para máscaras numéricas dinâmicas (o ponto "flutua")
                const decimalPlaces = mask.split(separator)[1].length;
                let formattedValue = value;

                if (value.length > decimalPlaces) {
                    const integerPart = value.slice(0, value.length - decimalPlaces);
                    const decimalPart = value.slice(-decimalPlaces);
                    formattedValue = `${integerPart}${separator}${decimalPart}`;
                }
                input.value = formattedValue;
            } else {
                // Lógica original para máscaras estáticas (CPF, etc.)
                let formattedValue = '';
                let valueIndex = 0;
                for (let i = 0; i < mask.length; i++) {
                    if (valueIndex >= value.length) break;
                    formattedValue += mask[i] === '#' ? value[valueIndex++] : mask[i];
                }
                input.value = formattedValue;
            }
        });
    });
};