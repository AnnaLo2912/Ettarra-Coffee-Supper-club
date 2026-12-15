import React from 'react'
import {subtotal} from '../shared/catalog'
import {Catalog} from './Catalog'
import {Arrow} from './Landing'

export default function Menu({drinks, setDrinks, start}) {
  const {menu} = React.useContext(Catalog)
  const [choices, setChoices] = React.useState({})
  return <section id="menu" className="menu section">
    <h2>Pick your <em>poison</em></h2>
    <p>Customize your coffee lineup. Prices are per serving in USD.</p>
    <div className="drinkGrid">
      {menu.map(({id,name,price,detail,options}) => {
        const quantity = drinks[id]?.quantity || 0
        const option = drinks[id]?.option || choices[id] || options[0]
        function update(count, preference = option) {
          const next = {...drinks}
          if (count) next[id] = {quantity: count, option: preference}
          else delete next[id]
          setDrinks(next)
        }
        return <article key={id} className="drink">
          <div className="photo"><img src={'/images/' + id + '.jpg'} alt="" loading="lazy"/></div>
          <div className="drinkInfo"><h3>{name}<b>${price}</b></h3><p>{detail}</p>
            <select value={option} aria-label={name + ' preference'} onChange={e => {
              setChoices({...choices,[id]:e.target.value})
              update(quantity,e.target.value)
            }}>{options.map(value => <option key={value}>{value}</option>)}</select>
            {quantity ? <div className="counter">
              <button type="button" aria-label={'Remove one ' + name} onClick={() => update(quantity-1)}>−</button>
              <span aria-live="polite">{quantity}</span>
              <button type="button" aria-label={'Add one ' + name} disabled={quantity >= 999} onClick={() => update(quantity+1)}>+</button>
            </div> : <button type="button" onClick={() => update(1)}>Add to package +</button>}
          </div>
        </article>
      })}
    </div>
    <div className="total"><strong aria-live="polite">Drinks subtotal · ${subtotal(drinks,menu)}</strong>
      {start && <button type="button" className="pop" onClick={() => start()}>Start booking <Arrow/></button>}
    </div>
  </section>
}
