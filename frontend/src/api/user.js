const jsonHeaders = {
  'Content-Type': 'application/json',
}

function getToken() {
  return window.localStorage.getItem('aci-access-token')
}

async function requestJson(path, options = {}) {
  const token = getToken()
  const response = await fetch(path, {
    ...options,
    headers: {
      ...(options.body ? jsonHeaders : {}),
      ...(options.headers || {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  })

  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(data.message || 'Request failed')
  }
  return data
}

export function getManagedUsers() {
  return requestJson('/api/admin/users')
}

export function createManagedUser(payload) {
  return requestJson('/api/admin/users', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function updateManagedUser(userId, payload) {
  return requestJson(`/api/admin/users/${userId}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}

export function deleteManagedUser(userId) {
  return requestJson(`/api/admin/users/${userId}`, {
    method: 'DELETE',
  })
}
