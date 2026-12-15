import {packages,menu} from '../shared/catalog.js'

export async function readCatalog(db) {
  const current = await db.collection('settings').findOne({_id:'catalog'})
  return current ? {packages:current.packages,menu:current.menu} : {packages,menu}
}

export function parseCatalog(input) {
  function apply(item) {
    const group = item.price === undefined ? input?.packages : input?.menu
    const value = Array.isArray(group) && group.find(row => row?.id === item.id)
    if (!value || typeof value.name !== 'string' || !value.name.trim() || value.name.length > 35 ||
        typeof value.detail !== 'string' || !value.detail.trim() || value.detail.length > 110) return null
    const result = {...item,name:value.name.trim(),detail:value.detail.trim()}
    if (item.price !== undefined) {
      if (!Number.isInteger(value.price) || value.price < 1 || value.price > 999) return null
      result.price = value.price
    }
    return result
  }
  const next = {packages:packages.map(apply),menu:menu.map(apply)}
  return [...next.packages,...next.menu].every(Boolean) ? next : null
}
