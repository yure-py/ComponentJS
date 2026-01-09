export default class CardComponent {
    constructor(props) {
        this.titulo = props.titulo || "Título Padrão";
    }
    mudarCor(evento) {
        var letters = '0123456789ABCDEF';
        var color = '#';
        for (var i = 0; i < 6; i++) {
            color += letters[Math.floor(Math.random() * 16)];
        }

        evento.target.style.backgroundColor = color;
    }
}