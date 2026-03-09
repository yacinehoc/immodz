const router = require('express').Router();
const { body, param } = require('express-validator');
const validate = require('../middleware/validate');
const auth = require('../middleware/auth');
const { query } = require('../config/db');

router.use(auth);

// GET /api/v1/leases
router.get('/', async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 20));
    const offset = (page - 1) * limit;

    const sql = `
      SELECT l.*, t.full_name AS tenant_name, u.unit_number
      FROM leases l
      JOIN tenants t ON l.tenant_id = t.id
      JOIN units u ON l.unit_id = u.id
      ORDER BY l.start_date DESC
      LIMIT $1 OFFSET $2
    `;
    const countSql = 'SELECT COUNT(*) FROM leases';

    const [result, total] = await Promise.all([
      query(sql, [limit, offset]),
      query(countSql),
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

// GET /api/v1/leases/:id
router.get('/:id', [param('id').isInt()], validate, async (req, res, next) => {
  try {
    const result = await query(`
      SELECT l.*, t.full_name AS tenant_name, t.email AS tenant_email, u.unit_number, u.address
      FROM leases l
      JOIN tenants t ON l.tenant_id = t.id
      JOIN units u ON l.unit_id = u.id
      WHERE l.id = $1
    `, [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Bail introuvable.' });
    res.json(result.rows[0]);
  } catch (err) { next(err); }
});

// POST /api/v1/leases
router.post('/', [
  body('tenant_id').isInt().withMessage('ID du locataire requis'),
  body('unit_id').isInt().withMessage('ID de l\'unité requis'),
  body('start_date').isDate().withMessage('Date de début invalide'),
  body('end_date').isDate().withMessage('Date de fin invalide'),
  body('monthly_rent').isFloat({ min: 0 }).withMessage('Loyer mensuel invalide'),
], validate, async (req, res, next) => {
  try {
    const { tenant_id, unit_id, start_date, end_date, monthly_rent, deposit } = req.body;

    // Mark unit as occupied
    await query('UPDATE units SET status = $1, updated_at = NOW() WHERE id = $2', ['occupied', unit_id]);

    const result = await query(
      `INSERT INTO leases (tenant_id, unit_id, start_date, end_date, monthly_rent, deposit)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [tenant_id, unit_id, start_date, end_date, monthly_rent, deposit || 0]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) { next(err); }
});

// PUT /api/v1/leases/:id
router.put('/:id', [
  param('id').isInt(),
  body('start_date').isDate(),
  body('end_date').isDate(),
  body('monthly_rent').isFloat({ min: 0 }),
], validate, async (req, res, next) => {
  try {
    const { tenant_id, unit_id, start_date, end_date, monthly_rent, deposit, status } = req.body;
    const result = await query(
      `UPDATE leases SET tenant_id=$1, unit_id=$2, start_date=$3, end_date=$4, monthly_rent=$5,
       deposit=$6, status=$7, updated_at=NOW() WHERE id=$8 RETURNING *`,
      [tenant_id, unit_id, start_date, end_date, monthly_rent, deposit || 0, status || 'active', req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Bail introuvable.' });
    res.json(result.rows[0]);
  } catch (err) { next(err); }
});

// DELETE /api/v1/leases/:id
router.delete('/:id', [param('id').isInt()], validate, async (req, res, next) => {
  try {
    // Free up the unit
    const lease = await query('SELECT unit_id FROM leases WHERE id = $1', [req.params.id]);
    if (lease.rows.length > 0) {
      await query('UPDATE units SET status = $1, updated_at = NOW() WHERE id = $2', ['vacant', lease.rows[0].unit_id]);
    }

    const result = await query('DELETE FROM leases WHERE id = $1 RETURNING id', [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Bail introuvable.' });
    res.json({ message: 'Bail supprimé.', id: result.rows[0].id });
  } catch (err) { next(err); }
});

module.exports = router;
