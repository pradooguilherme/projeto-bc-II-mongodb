export class HomePage {
    constructor(root) {
        this.root = root
        this.state = {
            mundos: [],
            loading: true,
            error: null
        }
        this.activeModal = null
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
                <div class="actions-row">
                    <button class="minecraft-button" data-action="open-create-world">Adicionar Mundo</button>
                </div>
                <div data-component="worlds-grid" class="minecraft-grid"></div>
                <div data-component="modal-root"></div>
            </section>
        `
        this.listContainer = this.root.querySelector('[data-component="worlds-grid"]')
        this.modalRoot = this.root.querySelector('[data-component="modal-root"]')
        this.actionsContainer = this.root.querySelector('.actions-row')
        this.#setupActions()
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

    #setupActions() {
        if (!this.actionsContainer) return
        this.actionsContainer.addEventListener('click', (event) => {
            const action = event.target?.dataset?.action
            if (action === 'open-create-world') {
                event.preventDefault()
                this.#openCreateWorldModal()
            }
        })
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

    #openCreateWorldModal() {
        if (!this.modalRoot) return
        this.#closeModal()

        const modal = document.createElement('div')
        modal.className = 'mc-modal'
        modal.innerHTML = `
            <div class="mc-modal__backdrop" data-close-modal="true"></div>
            <div class="mc-modal__content">
                <header class="mc-modal__header">
                    <h3>Adicionar Mundo</h3>
                    <button type="button" class="mc-modal__close" data-close-modal="true">×</button>
                </header>
                <form class="mc-form" data-form="create-world">
                    <label>
                        <span>Nome</span>
                        <input type="text" name="nome" required />
                    </label>
                    <label>
                        <span>Seed</span>
                        <input type="number" name="seed" required />
                    </label>
                    <label>
                        <span>Tick Rate</span>
                        <input type="number" name="tick_rate" required />
                    </label>
                    <div class="mc-form__actions">
                        <button type="submit" class="minecraft-button">Salvar</button>
                        <button type="button" class="minecraft-button minecraft-button--secondary" data-close-modal="true">Cancelar</button>
                    </div>
                </form>
            </div>
        `

        modal.addEventListener('click', (event) => {
            if (event.target.classList.contains('mc-modal') || event.target.dataset?.closeModal === 'true') {
                this.#closeModal()
            }
        })

        const form = modal.querySelector('[data-form="create-world"]')
        form?.addEventListener('submit', (event) => {
            event.preventDefault()
            this.#handleCreateWorldSubmit(event.currentTarget)
        })

        this.modalRoot.appendChild(modal)
        this.activeModal = modal
    }

    async #handleCreateWorldSubmit(form) {
        try {
            await this.#submitNovoMundo(form)
            this.#closeModal()
            await this.#loadMundos()
        } catch (error) {
            alert(error.message ?? 'Falha ao criar mundo')
        }
    }

    async #submitNovoMundo(form) {
        const formData = new FormData(form)
        const payload = {
            nome: (formData.get('nome') ?? '').trim(),
            seed: this.#getNumericValue(formData, 'seed'),
            tick_rate: this.#getNumericValue(formData, 'tick_rate')
        }

        if (!payload.nome || payload.seed === undefined || payload.tick_rate === undefined) {
            throw new Error('Preencha todos os campos obrigatórios')
        }

        const response = await fetch('/mundos', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        })

        if (!response.ok) {
            const data = await response.json().catch(() => ({}))
            throw new Error(data.message ?? 'Falha ao criar mundo')
        }

        return response.json().catch(() => ({}))
    }

    #getNumericValue(formData, key) {
        const value = formData.get(key)
        if (value === null || value === '') {
            return undefined
        }
        const parsed = Number(value)
        if (Number.isNaN(parsed)) {
            return undefined
        }
        return parsed
    }

    #closeModal() {
        if (this.activeModal) {
            this.activeModal.remove()
            this.activeModal = null
        }
    }
}
