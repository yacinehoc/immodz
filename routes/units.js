const router = require('express').Router();
const { body, param } = require('express-validator');
const validate = require('../middleware/validate');
const auth = require('../middleware/auth');
const { query } = require('../config/db');

router.use(auth);

// GET /api/v1/units — List all units (paginated)
router.get('/', async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 20));
    const offset = (page - 1) * limit;
    const status = req.query.status || '';

    let sql = 'SELECT * FROM units';
    let countSql = 'SELECT COUNT(*) FROM units';
    const params = [];
    const countParams = [];

    if (status && ['occupied', 'vacant', 'maintenance'].includes(status)) {
      sql += ' WHERE status = $1';
      countSql += ' WHERE status = $1';
      params.push(status);
      countParams.push(status);
    }

    sql += ` ORDER BY unit_number ASC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(limit, offset);

    const [result, total] = await Promise.all([
      query(sql, params),
      query(countSql, countParams),
    ]);

    res.json({
      data: result.rows,
      pagination: {
        page, limit,
        total: parseInt(total.rows[0].count),
        pages: Math.ceil(parseInt(total.rows[0].count) / limit),
      },
    });
  } catch (err) { next(err); }
});

// GET /api/v1/units/:id
router.get('/:id', [param('id').isInt()], validate, async (req, res, next) => {
  try {
    const result = await query('SELECT * FROM units WHERE id = $1', [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Unité introuvable.' });
    res.json(result.rows[0]);
  } catch (err) { next(err); }
});

// POST /api/v1/units
router.post('/', [
  body('unit_number').trim().notEmpty().withMessage('Numéro d\'unité requis'),
  body('address').trim().notEmpty().withMessage('Adresse requise'),
  body('rent_amount').isFloat({ min: 0 }).withMessage('Montant du loyer invalide'),
  body('type').optional().isIn(['apartment', 'studio', 'villa', 'commercial', 'parking']),
], validate, async (req, res, next) => {
  try {
    const { unit_number, address, type, rent_amount, status, bedrooms, bathrooms, area_sqm } = req.body;
    const result = await query(
      `INSERT INTO units (unit_number, address, type, rent_amount, status, bedrooms, bathrooms, area_sqm)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
      [unit_number, address, type || 'apartment', rent_amount, status || 'vacant',
       bedrooms || 1, bathrooms || 1, area_sqm || null]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) { next(err); }
});

// PUT /api/v1/units/:id
router.put('/:id', [
  param('id').isInt(),
  body('unit_number').trim().notEmpty(),
  body('address').trim().notEmpty(),
  body('rent_amount').isFloat({ min: 0 }),
], validate, async (req, res, next) => {
  try {
    const { unit_number, address, type, rent_amount, status, bedrooms, bathrooms, area_sqm } = req.body;
    const result = await query(
      `UPDATE units SET unit_number=$1, address=$2, type=$3, rent_amount=$4, status=$5,
       bedrooms=$6, bathrooms=$7, area_sqm=$8, updated_at=NOW() WHERE id=$9 RETURNING *`,
      [unit_number, address, type || 'apartment', rent_amount, status || 'vacant',
       bedrooms || 1, bathrooms || 1, area_sqm || null, req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Unité introuvable.' });
    res.json(result.rows[0]);
  } catch (err) { next(err); }
});

// DELETE /api/v1/units/:id
router.delete('/:id', [param('id').isInt()], validate, async (req, res, next) => {
  try {
    const result = await query('DELETE FROM units WHERE id = $1 RETURNING id', [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Unité introuvable.' });
    res.json({ message: 'Unité supprimée.', id: result.rows[0].id });
  } catch (err) { next(err); }
});

module.exports = router;
