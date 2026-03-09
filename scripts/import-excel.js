/**
 * ImmoDZ — Excel Import Script
 * Import tenant/property data from Excel spreadsheets
 * 
 * Usage: node scripts/import-excel.js ./liste_locataires.xlsx
 */

const xlsx = require('xlsx');

function importProperties(filePath) {
  const workbook = xlsx.readFile(filePath);
  const sheetName = workbook.SheetNames[0];
  const data = xlsx.utils.sheet_to_json(workbook.Sheets[sheetName]);

  return data.map(row => ({
    nom_locataire: row['Nom'] || row['الاسم'] || 'Inconnu',
    appartement:   row['N° Appt'] || row['رقم الشقة'] || 'N/A',
    loyer:         parseFloat(row['Loyer DZD'] || row['الإيجار'] || 0),
    statut:        (row['Statut'] === 'Payé' || row['الحالة'] === 'مدفوع') ? 'paid' : 'pending',
    date_entree:   row['Date'] ? new Date(row['Date']) : new Date(),
    telephone:     row['Téléphone'] || row['الهاتف'] || null,
    email:         row['Email'] || null,
  }));
}

function importUnits(filePath) {
  const workbook = xlsx.readFile(filePath);
  const sheetName = workbook.SheetNames[0];
  const data = xlsx.utils.sheet_to_json(workbook.Sheets[sheetName]);

  return data.map(row => ({
    unit_number: row['N° Unité'] || row['رقم الوحدة'] || 'N/A',
    address:     row['Adresse'] || row['العنوان'] || '',
    type:        row['Type'] || 'apartment',
    rent_amount: parseFloat(row['Loyer'] || row['الإيجار'] || 0),
    bedrooms:    parseInt(row['Chambres'] || 1),
    bathrooms:   parseInt(row['SDB'] || 1),
    area_sqm:    parseFloat(row['Surface m²'] || 0) || null,
  }));
}

// CLI usage
if (require.main === module) {
  const filePath = process.argv[2];
  if (!filePath) {
    console.log('Usage: node scripts/import-excel.js <fichier.xlsx>');
    console.log('');
    console.log('Colonnes attendues pour les locataires:');
    console.log('  Nom, N° Appt, Loyer DZD, Statut, Date, Téléphone, Email');
    console.log('');
    console.log('Colonnes attendues pour les unités:');
    console.log('  N° Unité, Adresse, Type, Loyer, Chambres, SDB, Surface m²');
    process.exit(1);
  }

  try {
    const tenants = importProperties(filePath);
    console.log(`\n✅ ${tenants.length} enregistrement(s) importé(s):\n`);
    console.table(tenants.slice(0, 10));
    if (tenants.length > 10) console.log(`... et ${tenants.length - 10} de plus`);
  } catch (err) {
    console.error('❌ Erreur:', err.message);
  }
}

module.exports = { importProperties, importUnits };
