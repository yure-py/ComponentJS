import {checkCache, componentCache} from './cache-utils.js';
import {generateHash} from './hash-generator.js';
import {getComponentBasePath, resolveRelativePath} from './pathUtils.js';
import {bindEvents} from './bind-loader.js';
import {interpolate} from './interpolate.js';
import {initMasks} from "./initMasks.js";

/**
 * Garante que um script externo seja carregado apenas uma vez no documento.
 * Verifica se um script com a mesma URL de origem já existe no DOM.
 * Se não existir, cria um novo elemento de script, copia os atributos do original
 * e o anexa ao `document.body` para carregamento e execução.
 *
 * @param {HTMLScriptElement} scriptEl - O elemento de script original encontrado no HTML do componente.
 * @param {string} src - A URL de origem (resolvida) do script a ser carregado.
 */
const ensureExternalScriptLoaded = (scriptEl, src) => {
    if (document.querySelector(`script[src="${src}"]`)) return;

    const newScript = document.createElement('script');
    Array.from(scriptEl.attributes).forEach((attr) => {
        newScript.setAttribute(attr.name, attr.value);
    });
    document.body.appendChild(newScript);
};

/**
 * Busca, processa e escopa os estilos de um componente para evitar conflitos globais.
 * A função encontra todas as tags `<link rel="stylesheet">` dentro do contêiner do componente,
 * busca o conteúdo de cada folha de estilo, e reescreve as regras de CSS para que se apliquem
 * apenas ao componente atual, usando um hash exclusivo como seletor de escopo.
 * URLs relativas nos `href`s são resolvidas com base no caminho do componente.
 * As tags `<link>` originais são removidas e substituídas por tags `<style>` com o CSS escopado.
 *
 * @param {HTMLElement} container - O elemento contêiner temporário que contém o DOM do componente.
 * @param {string} basePath - O caminho base do arquivo do componente, usado para resolver caminhos relativos nos links CSS.
 * @param {string} hash - Um hash exclusivo gerado para o componente, usado para escopar os seletores de CSS.
 * @returns {Promise<void>} Uma promessa que é resolvida quando todos os estilos foram processados e aplicados. Rejeita se uma folha de estilo não puder ser encontrada.
 */
const processStyles = async (container, basePath, hash) => {
    const links = Array.from(container.querySelectorAll('link[rel="stylesheet"]'));
    const tarefas = links.map(async (linkEl) => {
        const rawHref = linkEl.getAttribute('href');
        const resolvedHref = resolveRelativePath(basePath, rawHref);

        if (resolvedHref && resolvedHref !== rawHref) {
            linkEl.setAttribute('href', resolvedHref);
        }

        const style_searched = await fetch(resolvedHref);
        if (!style_searched.ok) throw new Error(`CSS não encontrado: ${resolvedHref}`);
        const css_raw = await style_searched.text();

        const style_element = document.createElement('style');
        style_element.setAttribute('data-origin', hash);
        style_element.textContent = css_raw.replace(/([^{]+)({)/g, (match, selectorPart, brace) => {
            const selectors = selectorPart.split(',');
            const scopedSelectors = selectors.map(s => {
                const trimmed = s.trim();
                if (!trimmed || trimmed.startsWith('@') || trimmed.includes('keyframes')) return trimmed;
                if (trimmed === ':host') return `[scopedId="${hash}"]`;
                return `${trimmed}[scopedId="${hash}"]`;
            });
            return scopedSelectors.join(', ') + ' ' + brace;
        });
        container.appendChild(style_element);
        linkEl.remove();
    });
    await Promise.all(tarefas);
};

/**
 * Processa e separa os scripts de um componente em externos e inline.
 * Scripts externos (com atributo `src`) são carregados de forma única no documento.
 * Scripts inline (sem `src`) são extraídos e retornados para serem executados
 * posteriormente, no contexto do componente renderizado.
 *
 * @param {HTMLElement} container - O contêiner temporário com o DOM do componente.
 * @param {string} basePath - O caminho base do componente para resolver URLs relativas de scripts.
 * @returns {HTMLScriptElement[]} Um array de elementos de script inline prontos para serem anexados ao DOM.
 */
const processScripts = (container, basePath) => {
    const inlineScripts = [];
    container.querySelectorAll('script').forEach((scriptEl) => {
        if (scriptEl.hasAttribute('src')) {
            const rawSrc = scriptEl.getAttribute('src');
            const resolvedSrc = resolveRelativePath(basePath, rawSrc);
            if (resolvedSrc) {
                if (resolvedSrc !== rawSrc) scriptEl.setAttribute('src', resolvedSrc);
                ensureExternalScriptLoaded(scriptEl, resolvedSrc);
            }
            scriptEl.remove();
        } else {
            const inlineScript = document.createElement('script');
            inlineScript.textContent = scriptEl.textContent ?? '';
            inlineScripts.push(inlineScript);
            scriptEl.remove();
        }
    });
    return inlineScripts;
};

/**
 * Resolve os caminhos de todas as imagens (`<img>`) dentro de um componente.
 * A função percorre todas as tags de imagem e ajusta o atributo `src` para
 * que seja um caminho absoluto, garantindo que as imagens sejam carregadas
 * corretamente, independentemente de onde o componente é renderizado.
 *
 * @param {HTMLElement} container - O contêiner temporário com o DOM do componente.
 * @param {string} basePath - O caminho base do componente para resolver URLs relativas de imagens.
 */
const processImages = (container, basePath) => {
    container.querySelectorAll('img[src]').forEach((imgEl) => {
        const rawSrc = imgEl.getAttribute('src');
        const resolvedSrc = resolveRelativePath(basePath, rawSrc);
        if (resolvedSrc && resolvedSrc !== rawSrc) {
            imgEl.setAttribute('src', resolvedSrc);
        }
    });
};

/**
 * Prepara o DOM de um componente para renderização, aplicando escopo e processando estilos.
 * Cria um contêiner temporário, insere o HTML do componente, adiciona um atributo de escopo
 * (`scopedId`) a cada elemento para isolamento de estilo, e invoca o processamento de CSS.
 *
 * @param {HTMLElement} target - O elemento de destino onde o componente será renderizado (usado para feedback de erro).
 * @param {string} html - A string HTML bruta do componente.
 * @param {string} componentBasePath - O caminho base do componente para resolver seus recursos.
 * @param {string} hash - O hash exclusivo gerado para o escopo de CSS e identificação.
 * @returns {Promise<HTMLElement|undefined>} O contêiner temporário com o DOM processado e estilizado, ou `undefined` em caso de erro.
 */
const scopeBind = async (target, html, componentBasePath, hash) => {
    try {
        const tempContainer = document.createElement('div');
        tempContainer.innerHTML = html;
        tempContainer.querySelectorAll('*').forEach(item => {
            item.setAttribute('scopedId', hash);
        });
        await processStyles(tempContainer, componentBasePath, hash);
        return tempContainer;
    } catch (error) {
        console.error('Erro no scopeBind do Component Loader:', error);
        target.innerHTML = `<div style="color: red; padding: 10px;">Erro ao carregar componente.</div>`;
    }
};

/**
 * Carrega o módulo de controle (JavaScript) associado a um componente e vincula seus eventos.
 * Por convenção, busca um arquivo `.js` com o mesmo nome do arquivo `.html` do componente.
 * Se um módulo com uma classe de exportação padrão for encontrado, ele é instanciado e
 * seus métodos são vinculados aos eventos declarados no HTML (ex: `click="metodo"`).
 *
 * @param {string} path - O caminho para o arquivo HTML do componente.
 * @param {string} componentBasePath - O caminho base do componente para resolver o caminho do script.
 * @param {HTMLElement} tempContainer - O contêiner temporário com o DOM do componente.
 * @returns {Promise<HTMLScriptElement[]>} Uma promessa que resolve com um array de scripts inline a serem executados.
 */
const eventLoader = async (path, componentBasePath, tempContainer, props) => {
    const scriptName = path.split('/').pop().replace('.html', '.js');
    const relativeJsPath = resolveRelativePath(componentBasePath, scriptName);
    try {
        const absoluteJsUrl = new URL(relativeJsPath, document.baseURI).href;
        const module = await import(absoluteJsUrl);
        const ComponentClass = module.default;
        if (ComponentClass) {
            const instance = new ComponentClass(props);
            const currentHTML = tempContainer.innerHTML;
            tempContainer.innerHTML = interpolate(currentHTML, instance);

            bindEvents(tempContainer, instance);
        }
    } catch (e) {
        console.log(`Info: Nenhum script de controle (JS) encontrado para: ${relativeJsPath}`);
    }

    initMasks(tempContainer);

    return processScripts(tempContainer, componentBasePath);
};

/**
 * Finaliza o processo de renderização movendo o conteúdo do componente para o DOM principal.
 * Limpa o elemento de destino e transfere todos os nós (elementos, estilos) do contêiner
 * temporário para o elemento de destino. Por fim, anexa os scripts inline, o que
 * aciona sua execução no contexto final.
 *
 * @param {HTMLElement} targetEl - O elemento de destino final no DOM principal.
 * @param {HTMLElement} tempContainer - O contêiner temporário com o conteúdo processado do componente.
 * @param {HTMLScriptElement[]} inlineScripts - Um array de scripts inline para serem anexados e executados.
 */
const renderComponent = (targetEl, tempContainer, inlineScripts) => {
    targetEl.innerHTML = '';
    while (tempContainer.firstChild) {
        targetEl.appendChild(tempContainer.firstChild);
    }
    inlineScripts.forEach((s) => targetEl.appendChild(s));
};

/**
 * Orquestra o ciclo de vida completo de carregamento e renderização de um componente.
 * Esta é a função principal que executa os seguintes passos:
 * 1. Localiza o elemento de destino no DOM.
 * 2. Busca o HTML do componente (utilizando cache).
 * 3. Prepara o DOM, escopa o CSS e processa os estilos (`scopeBind`).
 * 4. Resolve os caminhos das imagens (`processImages`).
 * 5. Carrega o script de controle, vincula eventos e processa outros scripts (`eventLoader`).
 * 6. Renderiza o resultado final no DOM (`renderComponent`).
 *
 * @param {string} path - O caminho para o arquivo HTML do componente a ser carregado.
 * @param {string} id - O ID do elemento DOM de destino onde o componente será renderizado.
 * @returns {Promise<void>} Uma promessa que é resolvida quando o componente é totalmente renderizado.
 */
export const loader = async (path, id, props = {}) => {
    const targetEl = document.getElementById(id);
    if (!targetEl) return;

    checkCache(path);

    const html = await componentCache.get(path);
    const componentBasePath = getComponentBasePath(path);
    const hash = generateHash();
    const tempContainer = await scopeBind(targetEl, html, componentBasePath, hash);

    if (!tempContainer) return;

    processImages(tempContainer, componentBasePath);

    const inlineScripts = await eventLoader(path, componentBasePath, tempContainer, props);

    renderComponent(targetEl, tempContainer, inlineScripts);
};