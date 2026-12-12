const JSON_HEADERS = {'Content-Type': 'application/json'};

async function request(path, options = {}) {
  const response = await fetch(path, options);
  if (!response.ok) {
    const message = await response.json().catch(() => ({}));
    throw new Error(message.error || 'Không kết nối được dữ liệu dùng chung.');
  }
  return response.status === 204 ? null : response.json();
}

export function getSharedWishes() {
  return request('/api/wishes');
}

export function createSharedWish(wish) {
  return request('/api/wishes', {
    method: 'POST',
    headers: JSON_HEADERS,
    body: JSON.stringify(wish),
  });
}

export function deleteSharedWish(id) {
  return request(`/api/wishes/${encodeURIComponent(id)}`, {method: 'DELETE'});
}

export function getSharedRsvps() {
  return request('/api/rsvps');
}

export function createSharedRsvp(response) {
  return request('/api/rsvps', {
    method: 'POST',
    headers: JSON_HEADERS,
    body: JSON.stringify(response),
  });
}

export function deleteSharedRsvp(id) {
  return request(`/api/rsvps/${encodeURIComponent(id)}`, {method: 'DELETE'});
}

export async function migrateLocalWeddingData() {
  if (localStorage.getItem('wedding-shared-data-migrated') === '1') return;
  try {
    const wishes = JSON.parse(localStorage.getItem('wedding-v3-wishes') || '[]');
    const rawRsvps = JSON.parse(localStorage.getItem('wedding-v3-rsvp') || '[]');
    const rsvps = Array.isArray(rawRsvps) ? rawRsvps : rawRsvps ? [rawRsvps] : [];
    await Promise.all([
      ...wishes.filter(wish => wish?.name && wish?.message).map(createSharedWish),
      ...rsvps.filter(response => response?.name).map(createSharedRsvp),
    ]);
    localStorage.setItem('wedding-shared-data-migrated', '1');
  } catch {
    // Giữ dữ liệu cũ để lần tải sau có thể thử đồng bộ lại.
  }
}
