const router = require('express').Router();
const { body, param } = require('express-validator');
const validate = require('../middleware/validate');
const auth = require('../middleware/auth');
const { query } = require('../config/db');

router.use(auth);

// GET /api/v1/tenants — List all tenants (paginated)
router.get('/', async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 20));
    const offset = (page - 1) * limit;
    const search = req.query.search || '';

    let sql = 'SELECT * FROM tenants';
    let countSql = 'SELECT COUNT(*) FROM tenants';
    const params = [];
    const countParams = [];

    if (search) {
      sql += ' WHERE full_name ILIKE $1 OR email ILIKE $1 OR phone ILIKE $1';
      countSql += ' WHERE full_name ILIKE $1 OR email ILIKE $1 OR phone ILIKE $1';
      params.push(`%${search}%`);
      countParams.push(`%${search}%`);
    }

    sql += ` ORDER BY created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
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

// GET /api/v1/tenants/:id
router.get('/:id', [param('id').isInt()], validate, async (req, res, next) => {
  try {
    const result = await query('SELECT * FROM tenants WHERE id = $1', [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Locataire introuvable.' });
    res.json(result.rows[0]);
  } catch (err) { next(err); }
});

// POST /api/v1/tenants
router.post('/', [
  body('full_name').trim().notEmpty().withMessage('Nom complet requis'),
  body('email').optional().isEmail(),
  body('phone').optional().trim(),
], validate, async (req, res, next) => {
  try {
    const { full_name, email, phone, id_number, notes } = req.body;
    const result = await query(
      'INSERT INTO tenants (full_name, email, phone, id_number, notes) VALUES ($1,$2,$3,$4,$5) RETURNING *',
      [full_name, email || null, phone || null, id_number || null, notes || null]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) { next(err); }
});

// PUT /api/v1/tenants/:id
router.put('/:id', [
  param('id').isInt(),
  body('full_name').trim().notEmpty().withMessage('Nom complet requis'),
], validate, async (req, res, next) => {
  try {
    const { full_name, email, phone, id_number, notes } = req.body;
    const result = await query(
      'UPDATE tenants SET full_name=$1, email=$2, phone=$3, id_number=$4, notes=$5, updated_at=NOW() WHERE id=$6 RETURNING *',
      [full_name, email || null, phone || null, id_number || null, notes || null, req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Locataire introuvable.' });
    res.json(result.rows[0]);
  } catch (err) { next(err); }
});

// DELETE /api/v1/tenants/:id
router.delete('/:id', [param('id').isInt()], validate, async (req, res, next) => {
  try {
    const result = await query('DELETE FROM tenants WHERE id = $1 RETURNING id', [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Locataire introuvable.' });
    res.json({ message: 'Locataire supprimé.', id: result.rows[0].id });
  } catch (err) { next(err); }
});

module.exports = router;
