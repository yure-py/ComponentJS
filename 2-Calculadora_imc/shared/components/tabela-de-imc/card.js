export default class CardComponent {
    constructor() {
        console.log("Componente Carregado! Versão 2")
    }

    /**
     * Intercepta o evento de submissão, valida os dados numéricos dos inputs
     * de altura e peso, aplica normalização em alturas fora do padrão (cm para m),
     * calcula o Índice de Massa Corporal (IMC) e atualiza o DOM com o resultado.
     *
     * @param {Event} evento - O objeto de evento nativo disparado pelo gatilho da ação.
     */
    enviarParaBackend(evento) {
        evento.preventDefault();

        const alturaInput = document.getElementById('altura_input');
        const pesoInput = document.getElementById('peso_input');
        const resultadoContainer = document.getElementById('resultado-container');
        const resultadoElemento = document.getElementById('resultado-imc');

        let altura = parseFloat(alturaInput.value);
        const peso = parseFloat(pesoInput.value);

        if (isNaN(altura) || isNaN(peso) || altura <= 0 || peso <= 0) {
            alert("Por favor, insira valores válidos para altura e peso.");
            return;
        }

        if (altura > 3) {
            altura = altura / 100;
            alturaInput.value = altura.toFixed(2);
        }

        const imc = peso / (altura * altura);

        resultadoElemento.textContent = `Seu IMC é ${imc.toFixed(2)}`;
        resultadoContainer.style.display = 'block';
    }
}
