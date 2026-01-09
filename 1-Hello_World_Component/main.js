import { loader } from './core/services/component-loader.js';

loader('shared/components/card/card.html', 'card', {
    titulo: "Hello, World!"
});

loader('shared/components/card/card.html', 'card-2', {
    titulo: "Hello, World!"
});
