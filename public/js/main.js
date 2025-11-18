import { HomePage } from './HomePage.js'
import { MundoDetalhesPage } from './MundoDetalhesPage.js'

const root = document.getElementById('app')

if (root) {
    const normalizedPath = window.location.pathname.replace(/\/+$/, '') || '/'
    const detalhesMatch = normalizedPath.match(/^\/mundos\/([^/]+)$/)

    if (detalhesMatch) {
        const mundoId = decodeURIComponent(detalhesMatch[1])
        const detalhesPage = new MundoDetalhesPage(root, mundoId)
        detalhesPage.init()
    } else {
        const homePage = new HomePage(root)
        homePage.init()
    }
}
