import { Router } from "express";

const router = Router()

router.get('/:id', (req, res) => {
    return res.status(404).json({ message: 'Recurso de jogadores não está disponível no modelo MongoDB.' })
})

export default router
