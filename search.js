function searchTabs(query) {
    const results = [];

    if (!query) return results;

    for (const [tabId, content] of Object.entries(tabsData)) {
        const text = content.replace(/<[^>]*>/g, "");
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