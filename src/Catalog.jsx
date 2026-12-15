import React,{createContext,useState,useEffect} from 'react'
import {packages,menu} from '../shared/catalog'

export const defaults = {packages,menu}
export const Catalog = createContext(defaults)

export function CatalogEditor({value,save,busy}) {
  const [draft,setDraft] = useState(value)
  useEffect(() => setDraft(value),[value])
  function update(group,item,field,value) {
    setDraft({...draft,[group]:draft[group].map(row =>
      row.id === item.id ? {...row,[field]:value} : row)})
  }
  return <form className="catalogEditor" onSubmit={e => {e.preventDefault();save(draft)}}>
    <h2>Event & menu editor</h2>
    <p>Changes apply to new bookings. Social gatherings still have a 25-person limit and masterclasses use the waitlist.</p>
    {['packages','menu'].map(group => <fieldset key={group}>
      <legend>{group === 'packages' ? 'Event packages' : 'Coffee menu'}</legend>
      {draft[group].map(item => <div key={item.id}>
        <label>Name<input required maxLength={35} value={item.name} onChange={e => update(group,item,'name',e.target.value)}/></label>
        <label>Description<input required maxLength={110} value={item.detail} onChange={e => update(group,item,'detail',e.target.value)}/></label>
        {group === 'menu' && <label>Price (USD)<input required type="number" min="1" max="999" value={item.price}
          onChange={e => update(group,item,'price',e.target.value === '' ? '' : Number(e.target.value))}/></label>}
      </div>)}
    </fieldset>)}
    <button className="pop" disabled={busy}>Save catalog</button>
  </form>
}
