/**
 * Simple client-side CSV parser for room lists and schedules
 */

export function parseCSV(csvText) {
  if (!csvText || typeof csvText !== 'string') return [];
  const lines = csvText.trim().split(/\r?\n/);
  if (lines.length < 2) return [];

  // Parse header
  const headers = lines[0].split(',').map(h => h.trim().replace(/^["']|["']$/g, ''));

  const results = [];
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    // Handle comma within quotes if needed
    const values = [];
    let inQuotes = false;
    let currentValue = '';

    for (let char of line) {
      if (char === '"' || char === "'") {
        inQuotes = !inQuotes;
      } else if (char === ',' && !inQuotes) {
        values.push(currentValue.trim().replace(/^["']|["']$/g, ''));
        currentValue = '';
      } else {
        currentValue += char;
      }
    }
    values.push(currentValue.trim().replace(/^["']|["']$/g, ''));

    const obj = {};
    headers.forEach((header, index) => {
      let val = values[index] !== undefined ? values[index] : '';
      // Type coercion for numeric fields
      if (header === 'capacity' || header === 'floor') {
        val = Number(val) || 0;
      }
      obj[header] = val;
    });

    results.push(obj);
  }

  return results;
}

export function validateRoomsCSV(data) {
  const required = ['roomId', 'name', 'building'];
  return data.every(row => required.every(field => row[field] && String(row[field]).trim().length > 0));
}

export function validateScheduleCSV(data) {
  const required = ['roomId', 'startTime', 'endTime', 'bookedBy'];
  return data.every(row => required.every(field => row[field] && String(row[field]).trim().length > 0));
}
