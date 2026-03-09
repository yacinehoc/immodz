const router = require('express').Router();
const auth = require('../middleware/auth');
const { query } = require('../config/db');

router.use(auth);

// GET /api/v1/dashboard/stats
router.get('/stats', async (req, res, next) => {
  try {
    const [
      totalTenants,
      totalUnits,
      occupiedUnits,
      activeLeases,
      totalRevenue,
      latePayments,
      recentPayments,
    ] = await Promise.all([
      query('SELECT COUNT(*) FROM tenants'),
      query('SELECT COUNT(*) FROM units'),
      query("SELECT COUNT(*) FROM units WHERE status = 'occupied'"),
      query("SELECT COUNT(*) FROM leases WHERE status = 'active'"),
      query("SELECT COALESCE(SUM(amount), 0) AS total FROM transactions WHERE status = 'paid'"),
      query("SELECT COUNT(*) FROM transactions WHERE status IN ('pending','late') AND due_date < CURRENT_DATE"),
      query(`
        SELECT t.amount, t.due_date, t.status, te.full_name AS tenant_name, u.unit_number
        FROM transactions t
        JOIN leases l ON t.lease_id = l.id
        JOIN tenants te ON l.tenant_id = te.id
        JOIN units u ON l.unit_id = u.id
        ORDER BY t.created_at DESC LIMIT 5
      `),
    ]);

    const totalUnitsCount = parseInt(totalUnits.rows[0].count);
    const occupiedCount = parseInt(occupiedUnits.rows[0].count);

    res.json({
      tenants: parseInt(totalTenants.rows[0].count),
      units: totalUnitsCount,
      occupied_units: occupiedCount,
      occupancy_rate: totalUnitsCount > 0 ? Math.round((occupiedCount / totalUnitsCount) * 100) : 0,
      active_leases: parseInt(activeLeases.rows[0].count),
      total_revenue: parseFloat(totalRevenue.rows[0].total),
      late_payments: parseInt(latePayments.rows[0].count),
      recent_transactions: recentPayments.rows,
    });
  } catch (err) { next(err); }
});

module.exports = router;
