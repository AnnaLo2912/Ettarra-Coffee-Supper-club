import React, {useState} from 'react'
import {Catalog} from './Catalog'
import {post} from './api'

export function Arrow({diagonal = false}) {
  return <svg className="arrow" aria-hidden="true" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="3.5">
    <path d={diagonal ? 'M5 27 27 5M6 5H27V26' : 'M1 16H29M17 4L29 16 17 28'}/>
  </svg>
}

export function Logo() {
  return <a className="logo display" href="#home">Ettara<span>★</span>Club</a>
}

export function Header({member}) {
  const [open, setOpen] = useState(false)
  const strip = <span>Ettara Super Club <i>✳</i> Book now <i>✳</i> Limited slots <i>✳</i></span>
  return <>
    <div className="ticker" aria-hidden="true"><div>{Array.from({length: 12}, (_,i) => <React.Fragment key={i}>{strip}</React.Fragment>)}</div></div>
    <nav onClick={e => {if (e.target.closest('a')) setOpen(false)}}>
      <Logo/>
      <div id="links" className={open ? 'links open' : 'links'}>
        <a href="#events">Book events</a><a href="#menu">Coffee menu</a><a href="#tastings">Private tastings</a>
        <a href="#stories">Stories</a><a href="#admin">Admin ↗</a>
      </div>
      <a className="join display" href="#club">{member ? 'My club' : 'Join the club'} <Arrow diagonal/></a>
      <button className="toggle" aria-label="Toggle navigation" aria-expanded={open} aria-controls="links" onClick={() => setOpen(!open)}>{open ? '×' : '☰'}</button>
    </nav>
  </>
}

function CoffeeStamp() {
  const points = Array.from({length: 40}, (_,i) => {
    const r = i % 2 ? 54 : 64
    return [66 + r * Math.cos(i*Math.PI/20), 66 + r * Math.sin(i*Math.PI/20)].join(',')
  })
  return <svg aria-hidden="true" className="stamp" viewBox="0 0 132 132" stroke="currentColor" strokeWidth="3" fill="none">
    <polygon points={points.join(' ')} fill="var(--lime)"/>
    <g strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M37 55H88Q88 90 63 90T37 55ZM88 59C109 52 106 78 84 76M34 93Q62 100 92 93M52 46C44 40 57 36 51 30M65 46C58 39 72 35 65 27M78 46C70 40 83 36 78 31"/>
      <path d="M55 63v4m15-4v4m-13 7q6 7 12 0"/>
    </g>
  </svg>
}

export function Hero({start}) {
  return <section className="hero">
    <div className="headline">
      <div className="eyebrow reveal"><span/> Coffee Super Club <b>✳</b> Bandra West, Mumbai</div>
      <h1 className="reveal">Brew<br/><em>The</em> Wild</h1>
      <p className="reveal">Ettara is a high-octane ritual for the hyper-caffeinated soul. We manage the vibes, you manage the moments.</p>
      <button className="pop reveal" onClick={() => start()}>Start booking <Arrow diagonal/></button>
    </div>
    <div className="art reveal">
      <div className="sun"/><div className="stripes"/>
      <figure>
        <div className="photo"><img src="/images/cupping.jpg" alt="Two cups of latte art on a sunlit café table" fetchPriority="high"/></div>
        <figcaption><span><strong className="display">Cupping Rituals</strong><small>Friday night &nbsp; / &nbsp; Bandra</small></span><span className="barcode"/></figcaption>
        <CoffeeStamp/>
      </figure>
      <svg className="squiggle" viewBox="0 0 180 82" aria-hidden="true"><path d="M5 64 43 18 56 58 97 13 110 52 151 8 170 43" fill="none" stroke="currentColor" strokeWidth="12"/></svg>
    </div>
  </section>
}

export function Events({start}) {
  const {packages} = React.useContext(Catalog)
  return <section className="events section" id="events">
    <div className="sectionTitle"><h2>Host your<br/><span>vibes</span></h2>
      <p>Full space buyouts, intimate tastings, or board-room takeovers. We curate the coffee, you bring the guests.</p>
    </div>
    <div className="grid">
      {packages.map((event,i) => <article key={event.id} className={'event ' + event.id}>
        <span className="number">0{i+1} / 03</span>
        <div><h3>{event.name}</h3><p>{event.detail}</p></div>
        <button onClick={() => start(event.id)}>{['Request space','Book now','Join waitlist'][i]} <Arrow diagonal/></button>
      </article>)}
    </div>
    <div id="tastings"><h3>Private tastings</h3><p>Explore three single origins with a guided V60 flight for your group.</p>
      <button className="pop" onClick={() => start('board', true)}>Plan a tasting <Arrow diagonal/></button>
    </div>
  </section>
}

export function focusSignup(event) {
  event.preventDefault()
  document.getElementById('newsletter').scrollIntoView()
  document.getElementById('clubEmail').focus({preventScroll:true})
}

export function Footer() {
  const [status,setStatus] = useState('')
  async function join(event) {
    event.preventDefault()
    const form = event.currentTarget
    setStatus('Joining…')
    try {
      await post('members',{email:form.email.value})
      setStatus('You’re on the club list!')
      form.reset()
    } catch (error) {setStatus(error.message)}
  }
  return <footer id="newsletter" className="section">
    <div><h2>Club<br/>updates.</h2><p>Sign up for the event and tasting mailing list.<br/>Just your email. No account needed.</p>
      <form onSubmit={join}><input id="clubEmail" type="email" name="email" autoComplete="email" placeholder="Your email address" aria-label="Club email address" required maxLength="254"/>
        <button disabled={status === 'Joining…'}>Subscribe <Arrow/></button></form>
      <div role="status">{status}</div>
    </div>
    <div><Logo/><p>Bandra West<br/>Mumbai, Maharashtra</p><p>Mon–Sun / 8 AM – Midnight</p><a href="#home">Back to top ↑</a> · <a href="#admin">Club admin ↗</a></div>
  </footer>
}
