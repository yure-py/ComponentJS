export const bindEvents = (container, instance) => {
    // Procura todos os elementos que tenham qualquer atributo começando com 'bind-'
    // Nota: XPath ou TreeWalker seriam mais performáticos, mas querySelectorAll é mais didático
    const allElements = container.querySelectorAll('*');

    allElements.forEach(element => {
        // Itera sobre os atributos do elemento
        Array.from(element.attributes).forEach(attr => {
            if (attr.name.startsWith('bind-')) {

                // Ex: bind-click="exibirAlerta"

                // eventName será "click"
                const eventName = attr.name.replace('bind-', '');

                // functionName será "exibirAlerta"
                const functionName = attr.value;

                // Verifica se a função existe na instância do componente
                if (typeof instance[functionName] === 'function') {
                    // Remove o atributo para limpar o HTML (opcional)
                    element.removeAttribute(attr.name);

                    // ADICIONA O LISTENER REAL
                    // O .bind(instance) é CRUCIAL. Sem ele, o 'this' dentro da função seria o botão HTML, e não a sua classe JS.
                    element.addEventListener(eventName, instance[functionName].bind(instance));
                } else {
                    console.warn(`Função '${functionName}' não encontrada no componente.`);
                }
            }
        });
    });
};