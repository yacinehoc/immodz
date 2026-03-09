const router = require('express').Router();
const { body, param } = require('express-validator');
const validate = require('../middleware/validate');
const auth = require('../middleware/auth');
const { query } = require('../config/db');

router.use(auth);

// GET /api/v1/payments — List payments (paginated, filterable)
router.get('/', async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 20));
    const offset = (page - 1) * limit;
    const status = req.query.status || '';

    let where = '';
    const params = [];
    const countParams = [];

    if (status && ['pending', 'paid', 'late', 'cancelled'].includes(status)) {
      where = 'WHERE t.status = $1';
      params.push(status);
      countParams.push(status);
    }

    const sql = `
      SELECT t.*, te.full_name AS tenant_name, u.unit_number
      FROM transactions t
      JOIN leases l ON t.lease_id = l.id
      JOIN tenants te ON l.tenant_id = te.id
      JOIN units u ON l.unit_id = u.id
      ${where}
      ORDER BY t.due_date DESC
      LIMIT $${params.length + 1} OFFSET $${params.length + 2}
    `;
    params.push(limit, offset);

    const countSql = `SELECT COUNT(*) FROM transactions t ${where}`;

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

// GET /api/v1/payments/late — Late payments (the core business)
router.get('/late', async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 20));
    const offset = (page - 1) * limit;

    const sql = `
      SELECT t.id, t.amount, t.due_date, t.type, t.notes,
             te.full_name AS tenant_name, te.phone AS tenant_phone, te.email AS tenant_email,
             u.unit_number, u.address,
             CURRENT_DATE - t.due_date AS days_late
      FROM transactions t
      JOIN leases l ON t.lease_id = l.id
      JOIN tenants te ON l.tenant_id = te.id
      JOIN units u ON l.unit_id = u.id
      WHERE t.status IN ('pending', 'late') AND t.due_date < CURRENT_DATE
      ORDER BY t.due_date ASC
      LIMIT $1 OFFSET $2
    `;

    const countSql = `
      SELECT COUNT(*) FROM transactions t
      WHERE t.status IN ('pending', 'late') AND t.due_date < CURRENT_DATE
    `;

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

// GET /api/v1/payments/:id
router.get('/:id', [param('id').isInt()], validate, async (req, res, next) => {
  try {
    const result = await query(`
      SELECT t.*, te.full_name AS tenant_name, u.unit_number
      FROM transactions t
      JOIN leases l ON t.lease_id = l.id
      JOIN tenants te ON l.tenant_id = te.id
      JOIN units u ON l.unit_id = u.id
      WHERE t.id = $1
    `, [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Transaction introuvable.' });
    res.json(result.rows[0]);
  } catch (err) { next(err); }
});

// POST /api/v1/payments
router.post('/', [
  body('lease_id').isInt().withMessage('ID du bail requis'),
  body('amount').isFloat({ min: 0 }).withMessage('Montant invalide'),
  body('due_date').isDate().withMessage('Date d\'échéance invalide'),
  body('type').optional().isIn(['rent', 'deposit', 'penalty', 'other']),
], validate, async (req, res, next) => {
  try {
    const { lease_id, amount, type, due_date, notes } = req.body;
    const result = await query(
      'INSERT INTO transactions (lease_id, amount, type, due_date, notes) VALUES ($1,$2,$3,$4,$5) RETURNING *',
      [lease_id, amount, type || 'rent', due_date, notes || null]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) { next(err); }
});

// PUT /api/v1/payments/:id  — Update payment (mark as paid, etc.)
router.put('/:id', [
  param('id').isInt(),
  body('status').isIn(['pending', 'paid', 'late', 'cancelled']).withMessage('Statut invalide'),
], validate, async (req, res, next) => {
  try {
    const { amount, status, type, due_date, paid_date, notes } = req.body;
    const result = await query(
      `UPDATE transactions SET amount=COALESCE($1,amount), status=$2, type=COALESCE($3,type),
       due_date=COALESCE($4,due_date), paid_date=$5, notes=COALESCE($6,notes), updated_at=NOW()
       WHERE id=$7 RETURNING *`,
      [amount, status, type, due_date, paid_date || null, notes, req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Transaction introuvable.' });
    res.json(result.rows[0]);
  } catch (err) { next(err); }
});

// DELETE /api/v1/payments/:id
router.delete('/:id', [param('id').isInt()], validate, async (req, res, next) => {
  try {
    const result = await query('DELETE FROM transactions WHERE id = $1 RETURNING id', [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Transaction introuvable.' });
    res.json({ message: 'Transaction supprimée.', id: result.rows[0].id });
  } catch (err) { next(err); }
});

module.exports = router;
