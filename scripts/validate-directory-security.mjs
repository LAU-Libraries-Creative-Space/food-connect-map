// Reject unsafe directory links and malformed map coordinates before publication.
export function validateDirectorySecurity(records) {
  if (!Array.isArray(records)) throw Error('Invalid NGO directory');
  for (const record of records) {
    if (!record || !Number.isSafeInteger(record.id) || record.id < 1) throw Error('Invalid NGO ID');
    if (!Number.isFinite(record.lat) || Math.abs(record.lat) > 90 ||
        !Number.isFinite(record.lng) || Math.abs(record.lng) > 180) throw Error('Invalid coordinates for NGO ' + record.id);
    for (const key of ['sourceUrl', 'coordinateSourceUrl']) {
      const value = record[key];
      let url;
      try {
        if (typeof value !== 'string' || !/^https:\/\//i.test(value) || /[\s\u0000-\u001f\u007f\\]/u.test(value)) throw Error('Invalid URL');
        url = new URL(value);
        if (url.protocol !== 'https:' || !url.hostname || url.username || url.password) throw Error('Invalid URL');
      } catch {
        throw Error('Unsafe ' + key + ' for NGO ' + record.id);
      }
    }
  }
}
