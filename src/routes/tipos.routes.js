import { Router } from 'express'
import { getTiposEntidades, getTiposEstruturas, getTiposPortais } from '../controllers/tipos.controller.js'

const router = Router()

router.get('/entidades', getTiposEntidades)
router.get('/estruturas', getTiposEstruturas)
router.get('/portais', getTiposPortais)

export default router
