import React, {useState} from 'react'
import {scheduleError, subtotal, times, timeLabel, venueTime} from '../shared/catalog'
import {Catalog} from './Catalog'
import {Arrow, focusSignup} from './Landing'
import Menu from './Menu'
import {post} from './api'

function Pass({event,date,time,guests,drinks}) {
  const {menu} = React.useContext(Catalog)
  return <aside className="pass">
    <h3>Event pass <span>✳</span></h3>
    <p>Ettara Club HQ · Bandra West, Mumbai</p>
    <dl>
      <dt>Package</dt><dd>{event.name}</dd>
      <dt>Date</dt><dd>{date || 'Select date'}</dd>
      <dt>Time</dt><dd>{timeLabel(time)} IST</dd>
      <dt>Guests</dt><dd>{guests || '—'}</dd>
    </dl>
    {menu.filter(item => drinks[item.id]).map(item => <p key={item.id}>{drinks[item.id].quantity} × {item.name} · {drinks[item.id].option}</p>)}
    <strong>Drinks subtotal · ${subtotal(drinks,menu)}</strong>
    <p>Package fees are quoted separately. No payment is taken here.</p>
    <div className="barcode"/>
  </aside>
}

export default function Booking({details, setDetails, drinks, setDrinks, clear}) {
  const {packages,menu} = React.useContext(Catalog)
  const [step,setStep] = useState(1)
  const [pending,setPending] = useState(false)
  const [error,setError] = useState('')
  const [receipt,setReceipt] = useState(null)
  const event = packages.find(item => item.id === details.packageId)
  const waitlist = event.id === 'master'
  const update = changes => {setDetails({...details,...changes}); setError('')}
  function go(next) {
    setStep(next)
    setError('')
    window.scrollTo({top:0,behavior:'instant'})
  }
  async function submit(e) {
    e.preventDefault()
    const issue = scheduleError(details)
    if (issue) {go(1); setError(issue); return}
    if (step < 3) return go(step+1)
    setPending(true)
    try {
      const confirmation = await post('bookings',{...details,drinks,expectedUSD:subtotal(drinks,menu)})
      setReceipt(confirmation)
      clear()
      window.scrollTo(0,0)
    } catch (err) {setError(err.message)}
    finally {setPending(false)}
  }
  if (receipt) return <section className="booking section">
    <h2>{receipt.status === 'waitlisted' ? 'On the waitlist' : 'Request received'}</h2>
    <p>Save your reference <strong>{receipt.reference}</strong></p>
      <p>{receipt.emailStatus === 'accepted' ? 'A receipt is on its way to your email.' : 'Email receipt unavailable. Keep this reference for follow-up.'}</p>
    <p>Your event date is pending confirmation by the club.</p>
    <a className="pop" href="#home">Back home <Arrow/></a>
    <p>Want event updates? <a href="#newsletter" onClick={focusSignup}><u>Subscribe by email ↗</u></a></p>
  </section>
  return <form className="booking section" onSubmit={submit}>
    <div className="eyebrow">Step 0{step} / 03 &nbsp; ✳ &nbsp; {waitlist ? 'Waitlist' : 'Event request'}</div>
    {step === 2 ? <Menu drinks={drinks} setDrinks={setDrinks}/> : <>
      <h1>{step === 1 ? <>Book the <em>vibe</em></> : <>Review <em>request</em></>}</h1>
      <div className="bookGrid">
        {step === 1 ? <div className="fields">
          <fieldset><legend>Select package</legend>
            {packages.map(item => <label className="package" key={item.id}>
              <input type="radio" name="package" checked={event.id === item.id} onChange={() => update({packageId:item.id})}/>
              <span>{item.name}<small>{item.detail}</small></span>
            </label>)}
          </fieldset>
          <label>Preferred date<input type="date" required min={venueTime().slice(0,10)} value={details.date} onChange={e => update({date:e.target.value})}/></label>
          <label>Start time (IST)<select value={details.time} onChange={e => update({time:e.target.value})}>
            {times.map(time => <option key={time} value={time}>{timeLabel(time)}</option>)}</select></label>
          <label>Guests<input type="number" required min="1" max={event.limit || 999} value={details.guests} onChange={e => update({guests:e.target.value === '' ? '' : Number(e.target.value)})}/></label>
        </div> : <div className="fields contact">
          <label>Your name<input autoComplete="name" required maxLength="100" value={details.name} onChange={e => update({name:e.target.value})}/></label>
          <label>Email address<input type="email" autoComplete="email" required maxLength="254" value={details.email} onChange={e => update({email:e.target.value})}/></label>
          <label>Event notes (optional)<textarea rows="5" maxLength="600" value={details.notes} onChange={e => update({notes:e.target.value})}/></label>
          <p>We’ll save these details for the club to review. This request does not reserve a time slot.</p>
        </div>}
        <Pass {...details} event={event} drinks={drinks}/>
      </div>
    </>}
    {error && <p role="alert">{error}</p>}
    <div className="actions">
      <button type="button" disabled={pending} onClick={() => step === 1 ? location.hash = 'events' : go(step-1)}>← Back</button>
      <button className="pop" type="submit" disabled={pending}>{pending ? 'Saving…' : step === 1 ? 'Choose drinks' : step === 2 ? 'Review request' : waitlist ? 'Join waitlist' : 'Send request'} <Arrow/></button>
    </div>
  </form>
}
