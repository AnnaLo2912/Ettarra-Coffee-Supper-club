export async function post(path, data) {
  const response = await fetch('/api/' + path, {
    method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify(data)
  }).catch(() => null)
  const result = await response?.json().catch(() => null)
  if (!response?.ok || !result) throw new Error(result?.error || 'Could not reach the club. Please try again.')
  return result
}
