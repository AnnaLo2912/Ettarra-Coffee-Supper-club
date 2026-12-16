import React from 'react'
import {bestSellers,categories,subtotal} from '../shared/catalog'
import {Catalog} from './Catalog'
import {Arrow} from './Landing'

export default function Menu({drinks, setDrinks, start, mode = 'selection'}) {
  const {menu} = React.useContext(Catalog)
  const [choices, setChoices] = React.useState({})
  const [filter,setFilter] = React.useState('All')
  const featured = mode === 'featured'
  const groups = featured ? [['Best sellers',bestSellers]] :
    Object.entries(categories).filter(([name]) => filter === 'All' || name === filter)
  const Heading = mode === 'full' ? 'h1' : 'h2'
  return <section className={'menu section ' + mode}>
    <Heading>{featured ? <>Best <em>sellers</em></> : <>Coffee <em>menu</em></>}</Heading>
    <p>Customize your lineup. Prices are per serving in USD.</p>
    {featured ? <a href="#menu" className="pop">View full menu <Arrow diagonal/></a> :
      <div className="menuFilters">{['All',...Object.keys(categories)].map(label =>
        <button type="button" key={label} aria-pressed={filter === label} onClick={() => setFilter(label)}>{label}</button>)}</div>}
    {groups.map(([category,ids]) => <div key={category} className="menuGroup">
      {!featured && <h2>{category}</h2>}
      <div className="drinkGrid">
      {ids.map(id => menu.find(item => item.id === id)).filter(Boolean).map(({id,name,price,detail,options}) => {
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
    </div>)}
    <div className="total"><strong aria-live="polite">Drinks subtotal · ${subtotal(drinks,menu)}</strong>
      {start && <button type="button" className="pop" onClick={() => start()}>Start booking <Arrow/></button>}
    </div>
  </section>
}
