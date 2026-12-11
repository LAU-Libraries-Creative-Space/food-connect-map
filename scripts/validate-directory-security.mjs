// Reject unsafe directory links and malformed map coordinates before publication.
function validateUrl(value, label, id) {
  try {
    if (typeof value !== 'string' || !/^https:\/\//i.test(value) || /[\s\u0000-\u001f\u007f\\]/u.test(value)) throw Error('Invalid URL');
    const url = new URL(value);
    if (url.protocol !== 'https:' || !url.hostname || url.username || url.password) throw Error('Invalid URL');
  } catch {
    throw Error('Unsafe ' + label + ' for NGO ' + id);
  }
}
function validateCoordinates(record, id) {
  if (!Number.isFinite(record.lat) || Math.abs(record.lat) > 90 ||
      !Number.isFinite(record.lng) || Math.abs(record.lng) > 180) throw Error('Invalid coordinates for NGO ' + id);
}
export function validateDirectorySecurity(records) {
  if (!Array.isArray(records)) throw Error('Invalid NGO directory');
  for (const record of records) {
    if (!record || !Number.isSafeInteger(record.id) || record.id < 1) throw Error('Invalid NGO ID');
    validateCoordinates(record, record.id);
    for (const key of ['sourceUrl','coordinateSourceUrl']) validateUrl(record[key],key,record.id);
    if (record.locationOptions !== undefined) {
      if (!Array.isArray(record.locationOptions)) throw Error('Invalid alternate locations for NGO ' + record.id);
      for (const place of record.locationOptions) {
        if (!place || typeof place !== 'object') throw Error('Invalid alternate location for NGO ' + record.id);
        validateCoordinates(place,record.id);
        validateUrl(place.url,'locationOptions.url',record.id);
      }
    }
    for (const key of ['officeHours','hoursResearch','donationHours']) {
      const value = record[key];
      if (value == null) continue;
      if (typeof value !== 'object' || Array.isArray(value)) throw Error('Invalid ' + key + ' for NGO ' + record.id);
      if (value.sourceUrl != null && value.sourceUrl !== '') validateUrl(value.sourceUrl,key+'.sourceUrl',record.id);
    }
  }
}
