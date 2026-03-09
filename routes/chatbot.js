const router = require('express').Router();
const { query } = require('../config/db');

/**
 * POST /api/v1/chatbot/webhook
 * Dialogflow fulfillment webhook — Handles tenant intents
 * 
 * Supported intents:
 *   - DemanderQuittance : Returns the tenant's latest rent receipt PDF
 *   - VoirSolde         : Returns tenant's current balance / pending payments
 *   - Saluer            : Greeting fallback
 */
router.post('/webhook', async (req, res) => {
  try {
    const intent = req.body.queryResult?.intent?.displayName;
    const params = req.body.queryResult?.parameters || {};

    // ── Intent: DemanderQuittance ──
    if (intent === 'DemanderQuittance') {
      const tenantPhone = params.phone;
      if (!tenantPhone) {
        return res.json({ fulfillmentText: "Veuillez fournir votre numéro de téléphone pour retrouver votre quittance." });
      }

      const tenant = await query('SELECT * FROM tenants WHERE phone = $1', [tenantPhone]);

      if (tenant.rows.length > 0) {
        const t = tenant.rows[0];
        const now = new Date();
        const month = now.toLocaleDateString('fr-FR', { month: 'long' });
        const receiptUrl = `https://storage.googleapis.com/immodz-receipts/quittance_${t.id}_${month}.pdf`;

        return res.json({
          fulfillmentText: `Bonjour ${t.full_name} ! Voici votre quittance de ${month} : ${receiptUrl}`,
        });
      } else {
        return res.json({
          fulfillmentText: "Désolé, je ne reconnais pas ce numéro. Veuillez contacter votre agence.",
        });
      }
    }

    // ── Intent: VoirSolde ──
    if (intent === 'VoirSolde') {
      const tenantPhone = params.phone;
      if (!tenantPhone) {
        return res.json({ fulfillmentText: "Veuillez fournir votre numéro de téléphone." });
      }

      const tenant = await query('SELECT * FROM tenants WHERE phone = $1', [tenantPhone]);
      if (tenant.rows.length === 0) {
        return res.json({ fulfillmentText: "Numéro introuvable. Contactez votre agence." });
      }

      const pending = await query(`
        SELECT COALESCE(SUM(t.amount), 0) AS total, COUNT(*) AS count
        FROM transactions t
        JOIN leases l ON t.lease_id = l.id
        WHERE l.tenant_id = $1 AND t.status IN ('pending', 'late')
      `, [tenant.rows[0].id]);

      const total = parseFloat(pending.rows[0].total);
      const count = parseInt(pending.rows[0].count);

      if (count === 0) {
        return res.json({
          fulfillmentText: `Bonjour ${tenant.rows[0].full_name} ! Vous n'avez aucun impayé. Tout est en ordre ✅`,
        });
      }

      return res.json({
        fulfillmentText: `Bonjour ${tenant.rows[0].full_name}. Vous avez ${count} paiement(s) en attente pour un total de ${total.toLocaleString('fr-DZ')} DZD.`,
      });
    }

    // ── Intent: Saluer ──
    if (intent === 'Saluer') {
      return res.json({
        fulfillmentText: "Bonjour ! Je suis l'assistant ImmoDZ 🏢. Je peux vous aider à consulter votre quittance ou votre solde. Envoyez-moi votre numéro de téléphone.",
      });
    }

    // ── Fallback ──
    res.json({
      fulfillmentText: "Je n'ai pas compris. Vous pouvez demander votre quittance ou consulter votre solde.",
    });

  } catch (err) {
    console.error('🔴 Chatbot error:', err.message);
    res.json({
      fulfillmentText: "Une erreur technique est survenue. Veuillez réessayer plus tard.",
    });
  }
});

module.exports = router;
