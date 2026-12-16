import React,{useState} from 'react'
import {Arrow} from './Landing'
import {tastings,times,timeLabel,venueTime} from '../shared/catalog'
import {post} from './api'
import './tastings.css'

export default function Tastings({member}) {
  const [choice,setChoice] = useState(tastings[0])
  const [busy,setBusy] = useState(false)
  const [error,setError] = useState('')
  const [receipt,setReceipt] = useState(null)
  async function submit(e) {
    e.preventDefault()
    const fields = Object.fromEntries(new FormData(e.currentTarget))
    setError('')
    setBusy(true)
    try {
      const response = await post('tastings',{...fields,tastingId:choice.id,guests:Number(fields.guests)})
      setReceipt({...response,...fields})
      window.scrollTo(0,0)
    } catch (err) {setError(err.message)}
    finally {setBusy(false)}
  }
  return <section className="tastingPage section">
    <div className="eyebrow">Bandra West · Mumbai</div>
    <h1>Private <em>tastings</em></h1>
    <div className="tastingLayout">
      <aside>
        <img src={'/images/'+choice.cover+'.jpg'} alt=""/>
        <h2>{choice.name}</h2>
        <p>{choice.detail}</p>
        <small>Guided session · Pricing confirmed by the club</small>
      </aside>
      {receipt ? <div className="tastingForm" role="status">
        <h2>Request received</h2>
        <p>{receipt.date} · {timeLabel(receipt.time)} IST · Group of {receipt.guests}</p>
        <p>Save your tasting reference <strong>{receipt.reference}</strong>.</p>
      <p>{receipt.emailStatus === 'accepted' ? 'A receipt is on its way to your email.' : 'Email receipt unavailable. Keep this reference for follow-up.'}</p>
        <p>The club will review your preferred time before confirming.</p>
        <a className="pop" href="#home">Back home <Arrow/></a>
      </div> : <form onSubmit={submit} className="tastingForm">
        <h2>Plan your session</h2>
        <label>Choose a tasting<select value={choice.id} onChange={e => setChoice(tastings.find(item => item.id === e.target.value))}>
          {tastings.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select></label>
        <div className="tastingWhen">
          <label>Preferred date<input type="date" name="date" min={venueTime().slice(0,10)} required/></label>
          <label>Start time (IST)<select name="time">{times.map(time => <option key={time} value={time}>{timeLabel(time)}</option>)}</select></label>
          <label>Guests<input type="number" name="guests" min="1" max="999" defaultValue="2" required/></label>
        </div>
        <label>Your name<input name="name" autoComplete="name" defaultValue={member?.name} maxLength={100} required/></label>
        <label>Email address<input name="email" autoComplete="email" defaultValue={member?.email} type="email" maxLength={254} required/></label>
        <label>Tasting preferences (optional)<textarea name="notes" rows="3" maxLength={600} placeholder="Tell us what your group would like to explore."/></label>
        {error && <p role="alert">{error}</p>}
        <button className="pop" disabled={busy}>{busy ? 'Saving…' : 'Request tasting'} <Arrow/></button>
      </form>}
    </div>
  </section>
}
