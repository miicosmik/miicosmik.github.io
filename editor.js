let quillInstances = {}; // --> quill
let tabsData = {};
let currentTabId = 'cloud-tab';
let tabCounter = 1;
let isCloudConnected = false;




// Função para inicializar o Quill em um elemento. 
function initializeQuill(elementId) {
    if (quillInstances[elementId]) {
        // Se a instância já existe, apenas atualiza os tópicos para garantir que a lista está correta
        updateTopics(); 
        return quillInstances[elementId];
    }
    const quill = new Quill(`#${elementId}`, {
        theme: 'snow',
        modules: {
            toolbar: null // Desabilitamos a toolbar padrão para usar nossos botões
        },
    });
    quillInstances[elementId] = quill;

    // MODIFICADO: Este listener agora é o coração da atualização
    quill.on('text-change', function(delta, oldDelta, source) {
        // Apenas reage a ações do usuário (digitação, colar, etc.)
        if (source === 'user') {
            
            // <<< ADICIONE A CHAMADA AQUI >>>
            updateTopics(); 
            
            // Lógica para salvar o conteúdo da aba
            if (tabsData.hasOwnProperty(currentTabId)) {
                tabsData[currentTabId] = quill.getContents(); 
            }
        }
    });

    return quill;
}








// Ainda não sei o que faz:

function updateEditorUI() {
    const editor = document.getElementById("editor");
    const cloudEditor = document.getElementById("cloud-editor");
    const cloudSyncContainer = document.getElementById("cloud-sync-container");

    editor.style.display = 'none';
    cloudEditor.style.display = 'none';
    cloudSyncContainer.style.display = 'none';
    document.querySelectorAll('.ql-container').forEach(el => el.style.display = 'none'); //escondendo o quill

    if (currentTabId === 'cloud-tab') {
        if (isCloudConnected) {
            cloudEditor.style.display = 'block';
        } else {
            cloudSyncContainer.style.display = 'block';
        }
    } else {
        editor.style.display = 'block';
    }
}


// --> Abas, criação, troca e fechar ela.


function createTab(title = "Sem título", content = "") {
    const tabId = `tab-${Date.now()}`;
    // MODIFICADO: Salva o conteúdo inicial (pode ser um Delta do Quill ou string)
    tabsData[tabId] = content;

    const tabElem = document.createElement("div");
    tabElem.className = "tab";
    tabElem.dataset.id = tabId;
    tabElem.textContent = title;

    const closeBtn = document.createElement("span");
    closeBtn.textContent = "×";
    closeBtn.className = "close-tab";
    closeBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        closeTab(tabId);
    });

    tabElem.appendChild(closeBtn);
    tabElem.addEventListener("click", () => switchTab(tabId));

    document.getElementById("tabs").appendChild(tabElem);
    switchTab(tabId);
}

function switchTab(tabId) {
    // MODIFICADO: Lógica de salvar e carregar conteúdo adaptada para o Quill
    const currentQuill = quillInstances.editor;
    if (currentTabId !== 'cloud-tab' && tabsData.hasOwnProperty(currentTabId) && currentQuill) {
        // Salva o conteúdo da aba anterior usando a API do Quill
        tabsData[currentTabId] = currentQuill.getContents();
    }

    document.querySelectorAll(".tab").forEach(t => t.classList.remove("active"));
    currentTabId = tabId;
    const activeTabElem = document.querySelector(`.tab[data-id="${tabId}"]`);
    if (activeTabElem) activeTabElem.classList.add("active");

    updateEditorUI(); // Chama antes de carregar o conteúdo para garantir que o editor correto está visível

    if (currentTabId !== 'cloud-tab') {
        const quill = initializeQuill('editor'); // Garante que o Quill está inicializado
        // Carrega o conteúdo na aba atual. Se for string, ele converte.
        quill.setContents(tabsData[currentTabId] || []); 
    } else {
        // Lógica para a aba da nuvem, se necessário
    }
    
    updateTopics();
}

function closeTab(tabId) {
    if (tabId === 'cloud-tab') return;
    delete tabsData[tabId];
    const tabElem = document.querySelector(`.tab[data-id="${tabId}"]`);
    if (tabElem) tabElem.remove();

    if (currentTabId === tabId) {
        switchTab('cloud-tab');
    }
}






function formatOnEnter() {
    const selection = window.getSelection();
    if (!selection.rangeCount) return;

    const range = selection.getRangeAt(0);
    let node = range.startContainer;

    if (node.nodeType !== Node.TEXT_NODE) {
        if (node.lastChild && node.lastChild.nodeType === Node.TEXT_NODE) {
            node = node.lastChild;
        } else {
            return;
        }
    }

}


function updateTopicsOnHash(node) {
    if (!node || node.nodeType !== Node.TEXT_NODE) return;

    const text = node.textContent.trim();
    const topicList = document.getElementById("topic-list");
    const parent = node.parentElement;

    if (text.startsWith("# ")) {
        let topicId = parent.id || `topic-${Date.now()}`;
        parent.id = topicId;
        parent.classList.add("topic-heading");

        if (!document.querySelector(`#topic-list li a[href="#${topicId}"]`)) {
            const listItem = document.createElement("li");
            const link = document.createElement("a");
            link.href = `#${topicId}`;
            link.textContent = text.slice(2);
            link.onclick = (e) => {
                e.preventDefault();
                const targetEl = document.getElementById(topicId);
                if (targetEl) targetEl.scrollIntoView({ behavior: "smooth", block: "start" });
            };
            listItem.appendChild(link);
            topicList.appendChild(listItem);
        }

    } else {
        if (parent.classList.contains("topic-heading")) {
            const topicId = parent.id;
            const listItem = topicList.querySelector(`li a[href="#${topicId}"]`)?.parentElement;
            if (listItem) listItem.remove();
            parent.classList.remove("topic-heading");
            parent.removeAttribute("id");
        }
    }
}

// VERSÃO REVISADA E MAIS ROBUSTA
function updateTopics() {
    const topicList = document.getElementById("topic-list");
    topicList.innerHTML = ""; 

    const activeQuill = quillInstances[currentTabId === 'cloud-tab' ? 'cloud-editor' : 'editor'];
    if (!activeQuill) return;

    const editorContentElement = activeQuill.root;
    const nodes = editorContentElement.childNodes;

    nodes.forEach((node) => {
        // Ignora qualquer coisa que não seja um elemento HTML (ex: nós de texto vazios)
        if (node.nodeType !== 1) return;

        const isHeading = node.textContent.trim().startsWith("# ");

        if (isHeading) {
            // Se É um título, adiciona a classe e cria o link
            node.classList.add('topic-heading');
            
            // Lógica para criar o link na barra lateral (sem alterações)
            const titleText = node.textContent.trim().substring(2);
            let topicId = node.id || `topic-${Date.now()}-${Math.random()}`;
            node.id = topicId;
            
            const listItem = document.createElement("li");
            const link = document.createElement("a");
            link.href = `#${topicId}`;
            link.textContent = titleText;
            
            link.onclick = (e) => {
                e.preventDefault();
                document.getElementById(topicId)?.scrollIntoView({ behavior: "smooth" });
            };

            listItem.appendChild(link);
            topicList.appendChild(listItem);

        } else {
            // Se NÃO é um título, remove a classe.
            // É ESTA PARTE que corrige a nova linha após pressionar Enter!
            node.classList.remove('topic-heading');
        }
    });
}


document.addEventListener("DOMContentLoaded", () => {
    // MODIFICADO: Conecta os botões de formatação à API do Quill
    const formatButtons = document.querySelectorAll(".format-button");
    formatButtons.forEach(button => {
        button.addEventListener("click", () => {
            // Pega a instância do Quill ativa no momento
            const activeQuill = quillInstances[currentTabId === 'cloud-tab' ? 'cloud-editor' : 'editor'];
            if (!activeQuill) return;

            let format = '';
            if (button.id === 'bold-btn') format = 'bold';
            if (button.id === 'italic-btn') format = 'italic';
            if (button.id === 'underline-btn') format = 'underline';

            if (format) {
                // Usa a API do Quill para formatar o texto selecionado
                activeQuill.format(format, !activeQuill.getFormat()[format]);
            }
        });
    });

    // ... (resto do seu código de inicialização, como new-tab-btn, toggle-sidebar-btn, etc) ...
    // REMOVIDO: O listener de 'keydown' para formatação manual
    // editor.addEventListener("keydown", (e) => { ... });

    // REMOVIDO: O listener de 'input' que agora é substituído pelo 'text-change' do Quill
    // editor.addEventListener("input", (e) => { ... });

    // O restante do seu código pode permanecer em grande parte o mesmo
    const nomesArquivoAleatorio = [
        "meow", "mew", "mrrow", "mrrp", "prrr", "nya", "nyan", "Nyanyame..."
    ];

    document.getElementById("new-tab-btn").addEventListener("click", () => {
        const nome = nomesArquivoAleatorio[Math.floor(Math.random() * nomesArquivoAleatorio.length)];
        createTab(nome);
    });

    document.querySelector(".tab[data-id='cloud-tab']").addEventListener("click", () => switchTab('cloud-tab'));
    
    const sidebar = document.getElementById('sidebar');
    const toggleBtn = document.getElementById('toggle-sidebar-btn');
    toggleBtn.addEventListener('click', () => sidebar.classList.toggle('closed'));

    updateEditorUI();

    window.onload = function() {
        const nome = nomesArquivoAleatorio[Math.floor(Math.random() * nomesArquivoAleatorio.length)];
        createTab(nome);
    };
});








// parte de pesquisa:

function searchTabs(query) {
    const results = [];
    if (!query) return results;

    for (const [tabId, contentDelta] of Object.entries(tabsData)) {
        // MODIFICADO: Extrai texto do Delta do Quill
        // O Delta é um objeto, não HTML. Precisamos extrair o texto dele.
        let text = '';
        if (contentDelta && contentDelta.ops) {
            text = contentDelta.ops.map(op => (typeof op.insert === 'string') ? op.insert : '').join('');
        }
        
        if (text.toLowerCase().includes(query.toLowerCase())) {
            results.push(tabId);
        }
    }
    return results;
}


function showSearchResults(query) {
    const resultsContainer = document.getElementById("search-results");
    resultsContainer.innerHTML = ""; // limpa resultados antigos

    const results = searchTabs(query);

    if (results.length === 0) {
        resultsContainer.textContent = "Nenhuma aba contém o texto pesquisado.";
        return;
    }

    results.forEach(tabId => {
        const tabElem = document.querySelector(`.tab[data-id="${tabId}"]`);
        if (!tabElem) return;

        const resultItem = document.createElement("div");
        resultItem.className = "search-result";
        resultItem.textContent = tabElem.textContent.replace("×", "").trim(); // mostra só o título
        resultItem.addEventListener("click", () => switchTab(tabId));
        resultsContainer.appendChild(resultItem);
    });
}

document.getElementById("search-input").addEventListener("input", (e) => {
    showSearchResults(e.target.value);
});






// load_save.js - VERSÃO CORRIGIDA E FINAL

document.addEventListener("DOMContentLoaded", () => {
    const saveBtn = document.getElementById("save-btn");
    const loadBtn = document.getElementById("load-btn");
    const fileInput = document.getElementById("file-input");

    // --- 1. LÓGICA DE SALVAR REVISADA ---
    saveBtn.addEventListener("click", () => {
        // Pega a instância do Quill que está ativa.
        // As variáveis 'quillInstances' e 'currentTabId' devem estar acessíveis globalmente.
        const activeQuill = quillInstances[currentTabId === 'cloud-tab' ? 'cloud-editor' : 'editor'];
        if (!activeQuill) {
            alert("Nenhum editor ativo para salvar.");
            return;
        }

        // Pega o HTML limpo de DENTRO do editor, sem a interface do Quill.
            const contentHTML = activeQuill.root.innerHTML;

        // Pega o nome da aba para o arquivo.
        const activeTabElem = document.querySelector('.tab.active');
        const fileName = activeTabElem ? activeTabElem.textContent.replace("×", "").trim() : "documento";

        // Define apenas os estilos ESSENCIAIS para a visualização do arquivo salvo.
        // Incluímos o estilo do nosso título customizado.
        const essentialStyles = `
            body { 
                font-family: sans-serif; 
                line-height: 1.6; 
                padding: 2rem; 
                max-width: 800px; 
                margin: auto; 
            }
            .topic-heading { 
                font-size: 1.5em; 
                font-weight: 600; 
                color: #2c3e50; 
                margin-top: 1em;
                margin-bottom: 0.5em;
            }
            /* Adicione aqui outros estilos que você queira exportar */
        `;

        // Cria o conteúdo final do arquivo HTML.
        // A PARTE MAIS IMPORTANTE: envolvemos nosso conteúdo em um <div id="memocat-content">.
        // Este é o nosso "marcador especial".
        const fullHTML = `
            <!DOCTYPE html>
            <html lang="pt-BR">
            <head>
                <meta charset="UTF-8">
                <title>${fileName}</title>
                <style>${essentialStyles}</style>
            </head>
            <body>
                <div id="memocat-content">
                    ${contentHTML}
                </div>
            </body>
            </html>
        `;

        // Lógica padrão para criar e baixar o arquivo.
        const blob = new Blob([fullHTML], { type: "text/html" });
        const link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = `${fileName}.html`;
        link.click();
        URL.revokeObjectURL(link.href);
    });

    // --- 2. LÓGICA DE CARREGAR REVISADA ---
    loadBtn.addEventListener("click", () => {
        fileInput.click();
    });

    fileInput.addEventListener("change", (event) => {
        const file = event.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            const fileContent = e.target.result;

            const activeQuill = quillInstances[currentTabId === 'cloud-tab' ? 'cloud-editor' : 'editor'];
            if (!activeQuill) {
                alert("Nenhum editor ativo para carregar o conteúdo.");
                return;
            }

            try {
                // Analisa o HTML do arquivo em um documento virtual, sem afetar a página atual.
                const parser = new DOMParser();
                const doc = parser.parseFromString(fileContent, "text/html");

                // A PARTE MAIS IMPORTANTE: Procuramos pelo nosso "marcador especial".
                const contentContainer = doc.getElementById('memocat-content');
                let contentToLoad;

                if (contentContainer) {
                    // Se encontramos o marcador, pegamos APENAS o conteúdo de dentro dele.
                    contentToLoad = contentContainer.innerHTML;
                } else {
                    // Se não encontramos (ex: é um arquivo HTML qualquer), usamos o body como um palpite.
                    console.warn("Arquivo não parece ter sido salvo pelo memocat, carregando o conteúdo do <body>.");
                    contentToLoad = doc.body.innerHTML;
                }

                // Usa a API do Quill para inserir o conteúdo de forma segura, sem quebrar o editor.
                activeQuill.setContents([]); // Limpa o editor antes de carregar
                activeQuill.clipboard.dangerouslyPasteHTML(0, contentToLoad);

            } catch (error) {
                console.error("Erro ao carregar o arquivo:", error);
                alert("Não foi possível carregar o arquivo.");
            }
        };

        reader.readAsText(file);
        event.target.value = '';
    });
});