let firebaseApp = null;
let db = null;
let currentDocRef = null;
let unsubscribeFromDoc = null;
let debounceTimer = null;

/**
 * Inicializa Firebase a partir de um input base64
 */
document.getElementById('loadConfig').addEventListener('click', () => {
    const base64 = document.getElementById('firebaseInput').value;

    try {
        const jsonString = atob(base64);
        const firebaseConfig = JSON.parse(jsonString);

        // Inicializa Firebase
        firebaseApp = firebase.initializeApp(firebaseConfig);

        // Inicializa Firestore
        db = firebaseApp.firestore();

        console.log('Firebase inicializado com sucesso!');
        window.dispatchEvent(new CustomEvent('cloud:status', {
            detail: { message: "Firebase inicializado", status: "ready" }
        }));
    } catch (err) {
        console.error('Erro ao carregar Firebase Config:', err);
        window.dispatchEvent(new CustomEvent('cloud:status', {
            detail: { message: "Erro ao inicializar Firebase", status: "error" }
        }));
    }
});

/**
 * Conecta a um documento no Firestore
 * @param {string} docId
 */
function connect(docId) {
    if (!db) return console.error("Firestore não inicializado.");

    if (unsubscribeFromDoc) {
        unsubscribeFromDoc();
    }

    window.dispatchEvent(new CustomEvent('cloud:status', {
        detail: { message: "Conectando...", status: "loading" }
    }));

    currentDocRef = db.collection("documentos").doc(docId);

    unsubscribeFromDoc = currentDocRef.onSnapshot(docSnap => {
        const content = docSnap.exists ? docSnap.data().conteudo : "<div># Documento não encontrado. Começando um novo!</div>";

        window.dispatchEvent(new CustomEvent('cloud:dataReceived', { detail: { content } }));
        window.dispatchEvent(new CustomEvent('cloud:status', {
            detail: { message: `Conectado a: ${docId}`, status: "connected" }
        }));
    }, error => {
        console.error("Erro no listener do Firestore: ", error);
        window.dispatchEvent(new CustomEvent('cloud:status', {
            detail: { message: "Erro de conexão. Verifique o console.", status: "error" }
        }));
    });
}

/**
 * Salva o conteúdo no documento atual
 * @param {string} content
 */
function save(content) {
    if (!db || !currentDocRef) return;

    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
        currentDocRef.set({ conteudo: content }, { merge: true })
            .catch(error => {
                console.error("Erro ao salvar na nuvem: ", error);
                window.dispatchEvent(new CustomEvent('cloud:status', {
                    detail: { message: "Erro ao salvar.", status: "error" }
                }));
            });
    }, 1000);
}

// Eventos globais
window.addEventListener('cloud:connect', (event) => connect(event.detail.docId));
window.addEventListener('cloud:save', (event) => save(event.detail.content));
