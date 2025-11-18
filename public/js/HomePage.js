export class HomePage {
    constructor(root) {
        this.root = root
        this.state = {
            mundos: [],
            loading: true,
            error: null
        }
        this.#renderShell()
    }

    async init() {
        await this.#loadMundos()
    }

    async #loadMundos() {
        this.#setLoadingState()
        try {
            const response = await fetch('/mundos')
            if (!response.ok) {
                throw new Error('Falha ao carregar os mundos')
            }
            const mundos = await response.json()
            this.state = { mundos, loading: false, error: null }
            this.#renderMundos()
        } catch (error) {
            console.error(error)
            this.state = { mundos: [], loading: false, error: error.message }
            this.#showError(error.message)
        }
    }

    #renderShell() {
        this.root.innerHTML = `
            <section>
                <h1>Mundos cadastrados</h1>
                <div data-component="worlds-grid" class="worlds-grid"></div>
            </section>
        `
        this.listContainer = this.root.querySelector('[data-component="worlds-grid"]')
    }

    #setLoadingState() {
        this.listContainer.innerHTML = `
            <div class="state-message">
                <p>Carregando mundos...</p>
            </div>
        `
    }

    #showEmptyState() {
        this.listContainer.innerHTML = `
            <div class="state-message state-message--empty">
                <p>Nenhum mundo cadastrado.</p>
            </div>
        `
    }

    #showError(message) {
        this.listContainer.innerHTML = `
            <div class="state-message state-message--error">
                <p>${message ?? 'Erro ao carregar mundos.'}</p>
            </div>
        `
    }

    #renderMundos() {
        if (!this.state.mundos.length) {
            this.#showEmptyState()
            return
        }

        const cards = this.state.mundos.map(mundo => this.#createWorldCard(mundo))
        this.listContainer.innerHTML = cards.join('')
    }

    #createWorldCard(mundo) {
        const detalhesUrl = `/mundos/${encodeURIComponent(mundo.id)}`
        const formatMeta = (label, value) => `
            <div class="world-card__meta">
                ${label}: <span class="world-card__value">${value ?? '—'}</span>
            </div>
        `

        return `
            <article class="world-card">
                <h2 class="world-card__title">${mundo.nome}</h2>
                ${formatMeta('Seed', mundo.seed)}
                ${formatMeta('Tick Rate', mundo.tick_rate ?? mundo.tickRate)}
                <div class="world-card__actions">
                    <a class="world-card__link" href="${detalhesUrl}">Ver detalhes →</a>
                </div>
            </article>
        `
    }
}
