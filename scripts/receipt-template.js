/**
 * ImmoDZ — Bilingual Rent Receipt Generator (Quittance de loyer)
 * Generates professional HTML receipts ready for PDF conversion
 * 
 * Usage: const html = generateReceipt({ tenant_name, unit_number, ... });
 */

function generateReceipt({
  tenant_name = 'Locataire',
  unit_number = 'N/A',
  address = '',
  period = '',
  amount = 0,
  stamp_tax = 0,
  paid_date = new Date().toISOString().split('T')[0],
  receipt_number = `REC-${Date.now()}`,
}) {
  const formattedAmount = new Intl.NumberFormat('fr-DZ', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);

  const formattedStamp = new Intl.NumberFormat('fr-DZ', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(stamp_tax);

  return `
<!DOCTYPE html>
<html lang="fr" dir="ltr">
<head>
  <meta charset="UTF-8">
  <title>Quittance de loyer - ${receipt_number}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Segoe UI', Arial, sans-serif; background: #f5f5f5; padding: 20px; }
    .receipt {
      max-width: 650px; margin: 0 auto; background: #fff;
      border: 2px solid #1a1f35; border-radius: 8px; padding: 40px;
      box-shadow: 0 4px 20px rgba(0,0,0,0.1);
    }
    .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 30px; }
    .brand h2 { color: #6366f1; font-size: 22px; }
    .brand p { color: #666; font-size: 13px; }
    .ar-title { text-align: right; font-family: 'Segoe UI', 'Tahoma', sans-serif; }
    .ar-title h2 { font-size: 20px; color: #1a1f35; }
    .ar-title p { color: #888; font-size: 12px; direction: rtl; }
    hr { border: none; border-top: 2px solid #e5e7eb; margin: 20px 0; }
    .meta { display: flex; justify-content: space-between; font-size: 13px; color: #666; margin-bottom: 20px; }
    .info-row { margin-bottom: 12px; font-size: 15px; }
    .info-row strong { color: #1a1f35; }
    .info-row .ar { float: right; color: #888; font-size: 13px; direction: rtl; }
    table { width: 100%; border-collapse: collapse; margin: 25px 0; }
    thead th {
      background: #1a1f35; color: #fff; padding: 12px 16px;
      text-align: left; font-size: 13px; text-transform: uppercase; letter-spacing: 0.05em;
    }
    thead th:last-child { text-align: right; }
    tbody td { padding: 14px 16px; border-bottom: 1px solid #e5e7eb; font-size: 15px; }
    tbody td:last-child { text-align: right; font-weight: 700; font-size: 18px; color: #059669; }
    .stamp { font-size: 12px; color: #888; margin-top: 5px; }
    .footer { text-align: center; margin-top: 35px; padding-top: 20px; border-top: 1px dashed #ddd; }
    .footer .qr { width: 80px; height: 80px; background: #1a1f35; margin: 0 auto 10px; border-radius: 8px; }
    .footer p { font-size: 10px; color: #aaa; }
    .signature { margin-top: 30px; display: flex; justify-content: space-between; }
    .signature div { text-align: center; }
    .signature .line { width: 150px; border-top: 1px solid #333; margin-top: 40px; padding-top: 5px; font-size: 12px; color: #666; }
  </style>
</head>
<body>
  <div class="receipt">
    <div class="header">
      <div class="brand">
        <h2>🏢 ImmoDZ SaaS</h2>
        <p>Gestion Immobilière Intelligente</p>
      </div>
      <div class="ar-title">
        <h2>وصل إيجار</h2>
        <p>REÇU DE LOYER / RENT RECEIPT</p>
      </div>
    </div>

    <hr>

    <div class="meta">
      <span>N° ${receipt_number}</span>
      <span>Date: ${paid_date}</span>
    </div>

    <div class="info-row">
      <strong>Locataire / المستأجر:</strong> ${tenant_name}
    </div>
    <div class="info-row">
      <strong>Unité / الوحدة:</strong> ${unit_number} ${address ? '— ' + address : ''}
    </div>

    <table>
      <thead>
        <tr>
          <th>Période / الفترة</th>
          <th>Montant / المبلغ</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>${period}</td>
          <td>${formattedAmount} DZD</td>
        </tr>
      </tbody>
    </table>

    <div class="stamp">
      Dont Timbre Fiscal / يشمل الطابع الجبائي: ${formattedStamp} DZD
    </div>

    <div class="signature">
      <div>
        <div class="line">Le bailleur / المؤجر</div>
      </div>
      <div>
        <div class="line">Le locataire / المستأجر</div>
      </div>
    </div>

    <div class="footer">
      <div class="qr"></div>
      <p>Scannez pour vérifier l'authenticité / امسح للتحقق من الأصالة</p>
      <p style="margin-top:5px;">Généré par ImmoDZ SaaS — immodz.com</p>
    </div>
  </div>
</body>
</html>`;
}

module.exports = { generateReceipt };
