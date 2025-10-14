import jogadoresRoutes from './jogadores.routes.js'

export function registerRoutes(app) {
    app.use('/jogadores', jogadoresRoutes)
}