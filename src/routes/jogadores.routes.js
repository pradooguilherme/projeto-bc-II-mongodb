import { Router } from "express";
import { query } from "../db/index.js";

const router = Router()

router.get('/:id', async (req, res, next) => {

    try {
        const id = Number.parseInt(req.params.id, 10)
        if (Number.isNaN(id)) return res.status(400).json({message: 'Erro: id inválido'})

        const {rows} = await query(
            'SELECT * FROM jogador'
        )
        
        if(!rows[0]) return res.status(404).json({message: 'Jogador não encontrado'})
        res.json(rows)
    } catch (e) {
        next(e)
    }
})

export default router