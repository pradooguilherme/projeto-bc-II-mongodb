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
            <section class="minecraft-page">
                <div class="minecraft-hero">
                    <h1 class="minecraft-title">Mundos cadastrados</h1>
                </div>
                <div data-component="worlds-grid" class="minecraft-grid"></div>
            </section>
        `
        this.listContainer = this.root.querySelector('[data-component="worlds-grid"]')
    }

    #setLoadingState() {
        this.listContainer.innerHTML = `
            <div class="minecraft-state">
                <p>Carregando mundos...</p>
            </div>
        `
    }

    #showEmptyState() {
        this.listContainer.innerHTML = `
            <div class="minecraft-state minecraft-empty">
                <p>Nenhum mundo cadastrado.</p>
            </div>
        `
    }

    #showError(message) {
        this.listContainer.innerHTML = `
            <div class="minecraft-state minecraft-state--error">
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
            <p class="minecraft-card__meta">
                <strong>${label}:</strong> <span class="minecraft-card__value">${value ?? '—'}</span>
            </p>
        `

        return `
            <article class="minecraft-card minecraft-card--stacked">
                <h2 class="minecraft-card__title">${mundo.nome}</h2>
                ${formatMeta('Seed', mundo.seed)}
                ${formatMeta('Tick Rate', mundo.tick_rate ?? mundo.tickRate)}
                <div class="minecraft-card__actions">
                    <a class="minecraft-button" href="${detalhesUrl}">Ver detalhes e visualização →</a>
                </div>
            </article>
        `
    }
}
