export class MundoDetalhesPage {
    constructor(root, worldId) {
        this.root = root
        this.worldId = worldId
        this.state = {
            loading: true,
            error: null,
            data: null
        }
        this.stats = {
            loading: true,
            error: null,
            data: null
        }
        this.typeOptions = {
            entidades: [],
            estruturas: [],
            portais: []
        }
        this.allMundos = []
        this.activeModal = null
        this.#renderShell()
    }

    async init() {
        await Promise.all([
            this.#loadTiposBasicos(),
            this.#loadTodosMundos()
        ])

        await Promise.all([
            this.#loadDetalhes(),
            this.#loadEstatisticas()
        ])
    }

    async #loadDetalhes() {
        this.#setLoadingState()
        try {
            const response = await fetch(`/mundos/${encodeURIComponent(this.worldId)}/detalhes`)
            if (!response.ok) {
                throw new Error('Falha ao carregar os detalhes do mundo')
            }
            const data = await response.json()
            this.state = { loading: false, error: null, data }
            this.#renderDetalhes()
        } catch (error) {
            console.error(error)
            this.state = { loading: false, error: error.message, data: null }
            this.#showError(error.message)
        }
    }

    #renderShell() {
        this.root.innerHTML = `
            <section class="details-page minecraft-page">
                <div class="details-page__header">
                    <a class="minecraft-button minecraft-button--secondary back-link" href="/">← Voltar</a>
                    <div>
                        <p class="details-page__subtitle">Visualizando mundo</p>
                        <h1 class="details-page__title" data-component="world-title">Carregando...</h1>
                    </div>
                </div>
                <div class="actions-row">
                    <button class="minecraft-button" data-action="open-entity">Adicionar Entidade</button>
                    <button class="minecraft-button" data-action="open-structure">Adicionar Estrutura</button>
                    <button class="minecraft-button" data-action="open-portal">Adicionar Portal</button>
                </div>
                <div data-component="world-visualization"></div>
                <div data-component="details-content"></div>
                <div data-component="modal-root"></div>
            </section>
        `

        this.titleElement = this.root.querySelector('[data-component="world-title"]')
        this.visualizationContainer = this.root.querySelector('[data-component="world-visualization"]')
        this.contentElement = this.root.querySelector('[data-component="details-content"]')
        this.modalRoot = this.root.querySelector('[data-component="modal-root"]')
        this.actionsContainer = this.root.querySelector('.actions-row')

        this.#setupActions()
        this.#setupEntityDetailsListener()
    }

    #setLoadingState() {
        this.contentElement.innerHTML = `
            <div class="minecraft-state">
                <p>Carregando detalhes...</p>
            </div>
        `
    }

    #setupActions() {
        if (!this.actionsContainer) return
        this.actionsContainer.addEventListener('click', (event) => {
            const action = event.target?.dataset?.action
            if (!action) return
            event.preventDefault()

            if (action === 'open-entity') {
                this.#openModal('entity')
            } else if (action === 'open-structure') {
                this.#openModal('structure')
            } else if (action === 'open-portal') {
                this.#openModal('portal')
            }
        })
    }

    #setupEntityDetailsListener() {
        if (!this.contentElement) return

        this.contentElement.addEventListener('click', (event) => {
            const card = this.#getEntityCardFromEvent(event)
            if (!card) return
            this.#handleEntitySelection(card)
        })

        this.contentElement.addEventListener('keydown', (event) => {
            if (event.key !== 'Enter' && event.key !== ' ') return
            const card = this.#getEntityCardFromEvent(event)
            if (!card) return
            event.preventDefault()
            this.#handleEntitySelection(card)
        })
    }

    #getEntityCardFromEvent(event) {
        const target = event.target
        if (!target || typeof target.closest !== 'function') return null
        return target.closest('[data-entity-card]')
    }

    #handleEntitySelection(card) {
        const entidadeId = Number(card?.dataset?.entityId)
        if (Number.isNaN(entidadeId)) return
        const entidade = this.state?.data?.entidades?.find((item) => item.id === entidadeId)
        if (entidade) {
            this.#openEntityDetailsModal(entidade)
        }
    }

    #showError(message) {
        this.contentElement.innerHTML = `
            <div class="minecraft-state minecraft-state--error">
                <p>${message ?? 'Erro ao carregar detalhes do mundo.'}</p>
            </div>
        `
    }

    #renderDetalhes() {
        const { mundo, portais, biomas, estruturas, entidades } = this.state.data
        this.titleElement.textContent = mundo.nome

        this.#updateVisualization()

        this.contentElement.innerHTML = `
            ${this.#renderInformacoes(mundo)}
            ${this.#renderBiomas(biomas)}
            ${this.#renderPortais(portais)}
            ${this.#renderEstruturas(estruturas)}
            ${this.#renderEntidades(entidades)}
        `
    }

    async #loadEstatisticas() {
        this.stats = { loading: true, error: null, data: null }
        try {
            const response = await fetch(`/mundos/${encodeURIComponent(this.worldId)}/estatisticas`)
            if (!response.ok) {
                throw new Error('Falha ao carregar estatísticas do mundo')
            }
            const data = await response.json()
            this.stats = { loading: false, error: null, data }
        } catch (error) {
            console.error('Erro ao carregar estatísticas:', error)
            this.stats = { loading: false, error: error.message, data: null }
        } finally {
            this.#updateVisualization()
        }
    }

    async #loadTiposBasicos() {
        try {
            const [entidades, estruturas, portais] = await Promise.all([
                fetch('/tipos/entidades'),
                fetch('/tipos/estruturas'),
                fetch('/tipos/portais')
            ])

            const resultados = await Promise.all([
                entidades.json(),
                estruturas.json(),
                portais.json()
            ])

            this.typeOptions = {
                entidades: Array.isArray(resultados[0]) ? resultados[0] : [],
                estruturas: Array.isArray(resultados[1]) ? resultados[1] : [],
                portais: Array.isArray(resultados[2]) ? resultados[2] : []
            }
        } catch (error) {
            console.error('Erro ao carregar os tipos disponíveis', error)
        }
    }

    async #loadTodosMundos() {
        try {
            const response = await fetch('/mundos')
            if (!response.ok) {
                throw new Error('Falha ao carregar lista de mundos')
            }
            const data = await response.json()
            this.allMundos = Array.isArray(data) ? data : []
        } catch (error) {
            console.error('Erro ao carregar mundos', error)
            this.allMundos = []
        }
    }

    #renderSection(title, body) {
        return `
            <section class="details-section minecraft-section">
                <div class="details-section__header">
                    <h2>${title}</h2>
                </div>
                ${body}
            </section>
        `
    }

    #renderInformacoes(mundo) {
        const body = `
            <div class="details-grid details-grid--info">
                ${this.#infoCard('Nome', mundo.nome)}
                ${this.#infoCard('Seed', mundo.seed ?? '—')}
                ${this.#infoCard('Tick Rate', mundo.tick_rate ?? mundo.tickRate ?? '—')}
            </div>
        `
        return this.#renderSection('Informações do mundo', body)
    }

    #infoCard(label, value) {
        return `
            <div class="details-card">
                <span class="details-card__label">${label}</span>
                <strong class="details-card__value">${value}</strong>
            </div>
        `
    }

    #renderPortais(portais = []) {
        if (!portais?.length) {
            return this.#renderSection('Portais conectados', this.#renderEmptyMessage('Nenhum portal conectado a este mundo.'))
        }

        const cards = portais.map((portal) => `
            <article class="details-card details-card--stacked">
                <h3 class="details-card__title">${portal.tipo_portal}</h3>
                <p class="details-card__meta"><strong>Origem:</strong> ${portal.origem_mundo}</p>
                <p class="details-card__meta"><strong>Destino:</strong> ${portal.destino_mundo}</p>
            </article>
        `)

        const body = `<div class="details-grid">${cards.join('')}</div>`
        return this.#renderSection('Portais conectados', body)
    }

    #renderEstruturas(estruturas = []) {
        if (!estruturas?.length) {
            return this.#renderSection('Estruturas registradas', this.#renderEmptyMessage('Nenhuma estrutura cadastrada neste mundo.'))
        }

        const cards = estruturas.map((estrutura) => `
            <article class="details-card details-card--stacked">
                <h3 class="details-card__title">${estrutura.tipo}</h3>
                <p class="details-card__meta"><strong>ID:</strong> ${estrutura.id}</p>
                <p class="details-card__meta"><strong>Posição:</strong> (${estrutura.x}, ${estrutura.y}, ${estrutura.z})</p>
            </article>
        `)

        const body = `<div class="details-grid">${cards.join('')}</div>`
        return this.#renderSection('Estruturas registradas', body)
    }

    #renderBiomas(biomas = []) {
        if (!biomas?.length) {
            return this.#renderSection('Biomas do mundo', this.#renderEmptyMessage('Nenhum bioma associado.'))
        }

        const cards = biomas.map((bioma) => `
            <article class="details-card details-card--center">
                <h3 class="details-card__title">${bioma.nome}</h3>
            </article>
        `)

        const body = `<div class="details-grid details-grid--compact">${cards.join('')}</div>`
        return this.#renderSection('Biomas do mundo', body)
    }

    #renderEntidades(entidades = []) {
        if (!entidades?.length) {
            return this.#renderSection('Entidades presentes no mundo', this.#renderEmptyMessage('Nenhuma entidade foi localizada neste mundo.'))
        }

        const cards = entidades.map((entidade) => {
            const hasCoordinates = [entidade.x, entidade.y, entidade.z].some((value) => value !== null && value !== undefined)
            const coords = hasCoordinates
                ? `<p class="details-card__meta"><strong>Coordenadas:</strong> (${entidade.x ?? '—'}, ${entidade.y ?? '—'}, ${entidade.z ?? '—'})</p>`
                : ''

            return `
                <article 
                    class="details-card details-card--stacked"
                    data-entity-card="true"
                    data-entity-id="${entidade.id}"
                    role="button"
                    tabindex="0"
                >
                    <h3 class="details-card__title">${entidade.nome}</h3>
                    <p class="details-card__meta"><strong>Tipo:</strong> ${entidade.tipo}</p>
                    <p class="details-card__meta"><strong>Vida atual:</strong> ${entidade.vida_atual ?? '—'}</p>
                    <p class="details-card__meta"><strong>Inventário:</strong> ${this.#formatInventario(entidade.inventario)}</p>
                    ${coords}
                </article>
            `
        })

        const body = `<div class="details-grid">${cards.join('')}</div>`
        return this.#renderSection('Entidades presentes no mundo', body)
    }

    #renderEntityDetailsContent(entidade) {
        const itens = Array.isArray(entidade?.itens) ? entidade.itens : []
        return `
            <div class="details-grid">
                <article class="details-card details-card--stacked">
                    <h3 class="details-card__title">${entidade.nome}</h3>
                    <p class="details-card__meta"><strong>Tipo:</strong> ${entidade.tipo}</p>
                    <p class="details-card__meta"><strong>Vida atual:</strong> ${entidade.vida_atual ?? '—'}</p>
                    <p class="details-card__meta"><strong>Inventário:</strong> ${this.#formatInventario(entidade.inventario)}</p>
                    <p class="details-card__meta"><strong>Coordenadas:</strong> ${this.#formatCoordinates(entidade)}</p>
                </article>
                <article class="details-card details-card--stacked">
                    <h3 class="details-card__title">Itens carregados</h3>
                    ${this.#renderEntityItems(itens)}
                </article>
            </div>
        `
    }

    #renderEntityItems(items = []) {
        if (!items.length) {
            return `<p class="details-card__meta">Nenhum item carregado.</p>`
        }

        return items.map((item) => `
            <p class="details-card__meta">
                <strong>${item.tipo_item}</strong> — Durabilidade: ${this.#formatDurabilidade(item.durabilidade)}
            </p>
        `).join('')
    }

    #renderEmptyMessage(message) {
        return `
            <div class="details-empty">${message}</div>
        `
    }

    #formatInventario(inventario) {
        if (inventario === null || inventario === undefined || inventario === '') {
            return '—'
        }

        if (typeof inventario === 'object') {
            try {
                return JSON.stringify(inventario)
            } catch (error) {
                return '—'
            }
        }

        return String(inventario)
    }

    #formatCoordinates(entidade) {
        const values = [entidade?.x, entidade?.y, entidade?.z]
        const hasCoordinate = values.some((value) => value !== null && value !== undefined)
        if (!hasCoordinate) {
            return '—'
        }
        return `(${entidade.x ?? '—'}, ${entidade.y ?? '—'}, ${entidade.z ?? '—'})`
    }

    #formatDurabilidade(value) {
        if (value === null || value === undefined || value === '') {
            return '—'
        }
        return String(value)
    }

    #updateVisualization() {
        if (!this.visualizationContainer) return
        this.visualizationContainer.innerHTML = this.#renderVisualization()
    }

    #renderVisualization() {
        const sectionStart = `
            <section class="details-section minecraft-section">
                <div class="details-section__header">
                    <h2>Visualização do mundo</h2>
                </div>
        `

        if (this.stats.loading) {
            return `${sectionStart}<div class="minecraft-state"><p>Carregando visualização...</p></div></section>`
        }

        if (this.stats.error) {
            return `${sectionStart}<div class="minecraft-state minecraft-state--error"><p>${this.stats.error}</p></div></section>`
        }

        if (!this.stats.data) {
            return `${sectionStart}<p>Nada registrado para este mundo.</p></section>`
        }

        const entidades = this.stats.data.entidades ?? []
        const estruturas = this.stats.data.estruturas ?? []
        const hasData = entidades.length || estruturas.length

        if (!hasData) {
            return `${sectionStart}<p>Nada registrado para este mundo.</p></section>`
        }

        const renderList = (title, items) => {
            if (!items.length) {
                return `
                    <article class="details-card details-card--stacked">
                        <h3 class="details-card__title">${title}</h3>
                        <p>Nenhum registro encontrado.</p>
                    </article>
                `
            }

            const rows = items.map(item => `<li><strong>${item.tipo}</strong>: ${item.quantidade}</li>`).join('')
            return `
                <article class="details-card details-card--stacked">
                    <h3 class="details-card__title">${title}</h3>
                    <ul>
                        ${rows}
                    </ul>
                </article>
            `
        }

        return `
            ${sectionStart}
            <div class="details-grid">
                ${renderList('Entidades por tipo', entidades)}
                ${renderList('Estruturas por tipo', estruturas)}
            </div>
            </section>
        `
    }

    #openModal(type) {
        if (!this.modalRoot) return

        this.#closeModal()

        const modal = document.createElement('div')
        modal.className = 'mc-modal'
        modal.innerHTML = this.#getModalTemplate(type)

        modal.addEventListener('click', (event) => {
            if (event.target.classList.contains('mc-modal') || event.target.dataset.closeModal === 'true') {
                this.#closeModal()
            }
        })

        const form = modal.querySelector('form')
        this.#populateFormOptions(form, type)

        form?.addEventListener('submit', (event) => {
            event.preventDefault()
            this.#handleFormSubmit(type, event.currentTarget)
        })

        this.modalRoot.appendChild(modal)
        this.activeModal = modal
    }

    #openEntityDetailsModal(entidade) {
        if (!this.modalRoot || !entidade) return

        this.#closeModal()

        const modal = document.createElement('div')
        modal.className = 'mc-modal'
        modal.innerHTML = `
            <div class="mc-modal__backdrop" data-close-modal="true"></div>
            <div class="mc-modal__content">
                <header class="mc-modal__header">
                    <h3>Detalhes da Entidade</h3>
                    <button type="button" class="mc-modal__close" data-close-modal="true">×</button>
                </header>
                <div class="mc-form">
                    ${this.#renderEntityDetailsContent(entidade)}
                </div>
                <div class="mc-form__actions">
                    <button type="button" class="minecraft-button minecraft-button--secondary" data-close-modal="true">Fechar</button>
                </div>
            </div>
        `

        modal.addEventListener('click', (event) => {
            if (event.target.classList.contains('mc-modal') || event.target.dataset.closeModal === 'true') {
                this.#closeModal()
            }
        })

        this.modalRoot.appendChild(modal)
        this.activeModal = modal
    }

    #getModalTemplate(type) {
        const titles = {
            entity: 'Adicionar Entidade',
            structure: 'Adicionar Estrutura',
            portal: 'Adicionar Portal'
        }

        return `
            <div class="mc-modal__backdrop" data-close-modal="true"></div>
            <div class="mc-modal__content">
                <header class="mc-modal__header">
                    <h3>${titles[type] ?? 'Modal'}</h3>
                    <button type="button" class="mc-modal__close" data-close-modal="true">×</button>
                </header>
                <form class="mc-form" data-modal-form="${type}">
                    ${this.#renderFormFields(type)}
                    <div class="mc-form__actions">
                        <button type="submit" class="minecraft-button">Salvar</button>
                        <button type="button" class="minecraft-button minecraft-button--secondary" data-close-modal="true">Cancelar</button>
                    </div>
                </form>
            </div>
        `
    }

    #renderFormFields(type) {
        if (type === 'entity') {
            return `
                <label>
                    <span>Tipo da entidade</span>
                    <select name="tipo_id"></select>
                </label>
                <label>
                    <span>Nome</span>
                    <input type="text" name="nome" required />
                </label>
                <label>
                    <span>Vida atual</span>
                    <input type="number" name="vida_atual" />
                </label>
                <label>
                    <span>Inventário</span>
                    <input type="text" name="inventario" />
                </label>
                ${this.#renderCoordinateFields()}
            `
        }

        if (type === 'structure') {
            return `
                <label>
                    <span>Tipo da estrutura</span>
                    <select name="tipo_id"></select>
                </label>
                ${this.#renderCoordinateFields(true)}
            `
        }

        if (type === 'portal') {
            return `
                <label>
                    <span>Tipo de portal</span>
                    <select name="tipo_id"></select>
                </label>
                <label>
                    <span>Destino</span>
                    <select name="destino_mundo_id"></select>
                </label>
                ${this.#renderCoordinateFields(true)}
            `
        }

        return ''
    }

    #renderCoordinateFields(required = false) {
        const attrs = required ? 'required' : ''
        return `
            <div class="mc-form__coordinates coord-grid">
                <div>
                    <label>
                        <span>X</span>
                        <input type="number" name="x" ${attrs} />
                    </label>
                </div>
                <div>
                    <label>
                        <span>Y</span>
                        <input type="number" name="y" ${attrs} />
                    </label>
                </div>
                <div>
                    <label>
                        <span>Z</span>
                        <input type="number" name="z" ${attrs} />
                    </label>
                </div>
            </div>
        `
    }

    #closeModal() {
        if (this.activeModal) {
            this.activeModal.remove()
            this.activeModal = null
        }
    }

    #populateFormOptions(form, type) {
        if (!form) return

        if (type === 'entity') {
            this.#fillSelect(form.querySelector('select[name="tipo_id"]'), this.typeOptions.entidades)
        }

        if (type === 'structure') {
            this.#fillSelect(form.querySelector('select[name="tipo_id"]'), this.typeOptions.estruturas)
        }

        if (type === 'portal') {
            const tipoSelect = form.querySelector('select[name="tipo_id"]')
            const destinoSelect = form.querySelector('select[name="destino_mundo_id"]')
            this.#fillSelect(tipoSelect, this.typeOptions.portais)
            this.#renderPortalDestinos(tipoSelect, destinoSelect)
            tipoSelect?.addEventListener('change', () => this.#renderPortalDestinos(tipoSelect, destinoSelect))
        }
    }

    #fillSelect(selectEl, options) {
        if (!selectEl) return
        const opts = Array.isArray(options) ? options : []
        const items = opts.map((item) => `<option value="${item.id}">${item.nome}</option>`)
        selectEl.innerHTML = `<option value="">Selecione</option>${items.join('')}`
    }

    #renderPortalDestinos(tipoSelect, destinoSelect) {
        if (!destinoSelect) return
        const tipoId = Number(tipoSelect?.value)
        const tipo = this.typeOptions.portais.find((item) => item.id === tipoId)
        const origemDimensao = this.state.data?.mundo?.dimensao ?? null

        const options = this.allMundos.filter((mundo) => {
            if (!tipo) return true
            if (!origemDimensao || !mundo.dimensao) return true
            return this.#portalCompatibilidade(tipo.nome, origemDimensao, mundo.dimensao)
        })

        const html = options.map((mundo) => `<option value="${mundo.id}">${mundo.nome}</option>`)
        destinoSelect.innerHTML = `<option value="">Selecione</option>${html.join('')}`
    }

    #portalCompatibilidade(tipoNome, origemDimensao, destinoDimensao) {
        const baseTipo = (tipoNome ?? '').toLowerCase()
        const origem = (origemDimensao ?? '').toLowerCase()
        const destino = (destinoDimensao ?? '').toLowerCase()
        const conjunto = new Set([origem, destino])

        if (baseTipo.includes('nether')) {
            return conjunto.has('overworld') && conjunto.has('nether')
        }

        if (baseTipo.includes('end')) {
            return conjunto.has('overworld') && conjunto.has('end')
        }

        return true
    }

    async #handleFormSubmit(type, form) {
        if (!form) return

        try {
            if (type === 'entity') {
                await this.#submitEntidade(form)
            } else if (type === 'structure') {
                await this.#submitEstrutura(form)
            } else if (type === 'portal') {
                await this.#submitPortal(form)
            }

            this.#closeModal()
            await Promise.all([
                this.#loadDetalhes(),
                this.#loadEstatisticas()
            ])
        } catch (error) {
            alert(error.message ?? 'Falha ao salvar dados')
        }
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

    async #submitEntidade(form) {
        const formData = new FormData(form)
        const payload = {
            tipo_id: Number(formData.get('tipo_id')),
            nome: formData.get('nome'),
            vida_atual: this.#getNumericValue(formData, 'vida_atual'),
            inventario: formData.get('inventario'),
            x: this.#getNumericValue(formData, 'x'),
            y: this.#getNumericValue(formData, 'y'),
            z: this.#getNumericValue(formData, 'z')
        }

        if (!payload.tipo_id || !payload.nome) {
            throw new Error('Preencha os campos obrigatórios')
        }

        await this.#postJson(`/mundos/${encodeURIComponent(this.worldId)}/entidades`, payload)
    }

    async #submitEstrutura(form) {
        const formData = new FormData(form)
        const payload = {
            tipo_id: Number(formData.get('tipo_id')),
            x: this.#getNumericValue(formData, 'x'),
            y: this.#getNumericValue(formData, 'y'),
            z: this.#getNumericValue(formData, 'z')
        }

        if (!payload.tipo_id || payload.x === undefined || payload.y === undefined || payload.z === undefined) {
            throw new Error('Preencha todos os campos obrigatórios')
        }

        await this.#postJson(`/mundos/${encodeURIComponent(this.worldId)}/estruturas`, payload)
    }

    async #submitPortal(form) {
        const formData = new FormData(form)
        const payload = {
            tipo_id: Number(formData.get('tipo_id')),
            destino_mundo_id: Number(formData.get('destino_mundo_id')),
            x: this.#getNumericValue(formData, 'x'),
            y: this.#getNumericValue(formData, 'y'),
            z: this.#getNumericValue(formData, 'z')
        }

        if (!payload.tipo_id || !payload.destino_mundo_id || payload.x === undefined || payload.y === undefined || payload.z === undefined) {
            throw new Error('Preencha todos os campos obrigatórios do portal')
        }

        await this.#postJson(`/mundos/${encodeURIComponent(this.worldId)}/portais`, payload)
    }

    async #postJson(url, body) {
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        })

        if (!response.ok) {
            const data = await response.json().catch(() => ({}))
            throw new Error(data.message ?? 'Falha na requisição')
        }

        return response.json().catch(() => ({}))
    }
}
