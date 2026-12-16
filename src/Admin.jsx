import React, {useEffect, useState} from 'react'
import {menu, packages, timeLabel} from '../shared/catalog'
import {Arrow, Logo} from './Landing'
import './admin.css'
import {sampleStories} from '../shared/stories'
import {CatalogEditor,defaults} from './Catalog'

const statuses = {requested:'Pending',waitlisted:'Waitlisted',confirmed:'Confirmed',declined:'Declined'}
const title = event => event.packageName || packages.find(p => p.id === event.packageId)?.name || event.packageId
const eventTime = event => timeLabel(event.time) + (event.timeZone === 'Asia/Kolkata' ? ' IST' : ' ET (legacy)')
const dateText = date => new Date(date).toLocaleDateString('en-US',{
  month:'short',day:'numeric',year:'numeric',timeZone:'UTC'
})

async function request(path, method = 'GET', data) {
  const response = await fetch('/api/admin/' + path, {
    method,headers:{'Content-Type':'application/json'},body:JSON.stringify(data)
  })
  const result = await response.json().catch(() => null)
  if (!response.ok || !result) {
    const error = new Error(response.status === 404 || !result
      ? 'Staff access is temporarily unavailable. Please try again shortly.'
      : result.error)
    error.status = response.status
    throw error
  }
  return result
}

function SignIn({login, busy, error, signup}) {
  return <div className="staffEntry">
    <form onSubmit={e => {e.preventDefault(); login(Object.fromEntries(new FormData(e.currentTarget)))}}>
      <div className="eyebrow">Mumbai HQ / Staff only</div>
      <h1>Staff <em>{signup ? 'sign up' : 'login'}</em></h1>
      {signup && <label>Invitation code from the club owner<input name="code" type="password" autoComplete="off" required/></label>}
      <label>Staff email<input type="email" name="email" autoComplete="username" required/></label>
      <label>{signup ? 'Choose a password (12–128 characters)' : 'Password'}
        <input name="password" type="password" minLength={12} maxLength={128} autoComplete={signup ? 'new-password' : 'current-password'} required/>
      </label>
      {error && <p role="alert">{error}</p>}
      <button className="pop" disabled={busy}>{busy ? 'Connecting…' : signup ? 'Create staff account' : 'Sign in'} <Arrow/></button>
      <a href={signup ? '#admin' : '#admin-signup'}>{signup ? 'Already on staff? Sign in' : 'Have an invitation? Sign up'}</a>
      <a href="#admin-demo">Explore the demo with sample data ↗</a>
    </form>
  </div>
}

function Ticket({event,save,busy}) {
  const [next,setNext] = useState(event.status)
  return <aside className="ticket">
    <div className="eyebrow">{event.tastingId ? 'Tasting' : 'Booking'} details <span>✳</span></div>
    <h3>{event.name}</h3>
    <a href={'mailto:' + encodeURIComponent(event.email).replace('%40','@')}>{event.email}</a>
    <p>Ref. {event._id}</p>
    <div className="ticketLine">
      <strong>{title(event)}</strong>
      <p>{dateText(event.date)} · {eventTime(event)}</p>
      <p>{event.guests} {event.guests === 1 ? 'guest' : 'guests'}</p>
      {event.notes && <p className="staffNote">{event.notes}</p>}
    </div>
    {!event.tastingId && <div className="ticketLine">
      {event.items.length ? event.items.map(item => <p key={item.id}>{item.quantity} × {item.name || menu.find(d => d.id === item.id)?.name || item.id} · {item.option}</p>) : <p>No drinks selected</p>}
      <strong>Drinks subtotal · ${event.drinksUSD}</strong>
    </div>}
    <label>Booking status
      <select value={next} onChange={e => setNext(e.target.value)} disabled={busy}>
        {Object.entries(statuses).map(([id,label]) => <option key={id} value={id}>{label}</option>)}
      </select>
    </label>
    <button disabled={busy || next === event.status} onClick={() => save(event,next)}>Save status <Arrow/></button>
    <small>Saving a change requests an email update for the guest.</small>
  </aside>
}

function Dashboard({records,save,refresh,busy,demo,tastingMode}) {
  const [view,setView] = useState('all')
  const [query,setQuery] = useState('')
  const [id,setId] = useState('')
  const [mailing,setMailing] = useState(false)
  const {members,subscribers = []} = records
  const events = tastingMode ? records.tastings || [] : records.events
  const isMembers = view === 'members'
  const matches = text => text.toLowerCase().includes(query.trim().toLowerCase())
  const rows = isMembers ? (mailing ? subscribers : members).filter(m => matches([m.name,m.email].join(' '))) : events.filter(e =>
    (view === 'all' || view === e.status) && matches([e.name,e.email,title(e),e._id,e.date].join(' ')))
  const selected = rows.find(e => e._id === id) || rows[0]
  function switchView(value) {
    setView(value)
    setMailing(false)
    setQuery('')
    setId('')
  }
  const counts = {all:tastingMode ? 'Tastings' : 'All events',requested:'Pending',confirmed:'Confirmed',waitlisted:'Waitlist'}
  if (!tastingMode) counts.members = 'Members'
  return <div className="staffDesk">
    <div className="staffTitle">
      <div><div className="eyebrow">Ettara Coffee Super Club / Mumbai HQ</div>
        <h1>Club <em>admin</em></h1></div>
      <button disabled={busy} onClick={refresh}>{demo ? 'Reset demo' : 'Refresh'} ↻</button>
    </div>
    <div className="stats">
      {Object.entries(counts).map(([key,label]) => <button key={key} aria-pressed={view === key} onClick={() => switchView(key)}>
        {label}<b>{key === 'members' ? members.length : key === 'all' ? events.length : events.filter(e => e.status === key).length}</b>
      </button>)}
    </div>
    <div className={'records' + (isMembers || !selected ? ' single' : '')}>
      <section>
        <div className="staffTools">
          <h2>{isMembers ? 'Club members' : tastingMode ? 'Private tastings' : 'Bookings'}</h2>
          {isMembers && <button onClick={() => {setMailing(!mailing);setQuery('')}}>{mailing ? 'Member accounts' : 'Mailing list'}</button>}
          {!isMembers && <select aria-label="Filter bookings" value={view} onChange={e => switchView(e.target.value)}>
            <option value="all">All statuses</option>
            {Object.entries(statuses).map(([key,label]) => <option key={key} value={key}>{label}</option>)}
          </select>}
        </div>
        <input type="search" value={query} onChange={e => setQuery(e.target.value)} aria-label="Search records"
          placeholder={isMembers ? 'Search by email' : 'Search by name, email, package or reference'}/>
        {isMembers && <p className="listHint">{mailing ? 'Mailing list' : 'Member accounts'} · Most recent signups first</p>}
        {!rows.length && <p className="empty">{query ? 'No results. Try a different search.' : isMembers ? 'No email signups yet.' : 'No bookings in this view.'}</p>}
        <div className="rowList">
          {rows.map(row => isMembers ?
            <div key={row._id} className="member"><div>{row.name && <p>{row.name}</p>}<a href={'mailto:' + encodeURIComponent(row.email).replace('%40','@')}>{row.email}</a></div><span>Joined {dateText(row.joinedAt)}</span></div> :
            <button key={row._id} className="bookingRow" aria-pressed={selected._id === row._id} onClick={() => setId(row._id)}>
              <span><strong>{row.name}</strong><small>{title(row)} · {row.guests} guests</small>
                <small>{dateText(row.date)} · {eventTime(row)}</small></span>
              <span className={'tag ' + row.status}>{statuses[row.status]}</span>
            </button>)}
        </div>
      </section>
      {!isMembers && selected && <Ticket key={selected._id+selected.status} event={selected} save={save} busy={busy}/>}
    </div>
  </div>
}

export default function Admin({demo,signup}) {
  const [tab,setTab] = useState('Bookings & members')
  const [records,setRecords] = useState(null)
  const [busy,setBusy] = useState(true)
  const [error,setError] = useState('')
  const [notice,setNotice] = useState('')
  async function run(action,initial = false) {
    setError('')
    setNotice('')
    setBusy(true)
    try {await action()} catch (err) {
      if (err.status === 401) setRecords(null)
      if (!initial || err.status !== 401) setError(err.message)
    } finally {setBusy(false)}
  }
  async function load() {
    setRecords(demo ? {...(await import('./demo')).sample,stories:sampleStories,catalog:defaults} : await request('overview'))
  }
  useEffect(() => {run(load,true)},[])
  const login = credentials => run(async () => {
    await request(signup ? 'signup' : 'login','POST',credentials)
    await load()
  })
  const logout = () => run(async () => {
    await request('logout','POST',{})
    setRecords(null)
    window.location.hash = 'admin'
  })
  const saveCatalog = draft => run(async () => {
    const catalog = demo ? draft : await request('catalog','PUT',draft)
    setRecords({...records,catalog})
    setNotice(demo ? 'Demo catalog updated.' : 'Catalog saved. New prices are live.')
    window.scrollTo(0,0)
  })
  const toggleStory = story => run(async () => {
    const hidden = !story.hidden
    if (!demo) await request('stories/'+story._id,'PATCH',{hidden})
    setRecords({...records,stories:records.stories.map(s => s._id === story._id ? {...s,hidden} : s)})
    setNotice(hidden ? 'Story hidden from the public page.' : 'Story restored.')
  })
  const save = (event,status) => run(async () => {
    const group = event.tastingId ? 'tastings' : 'events'
    const endpoint = event.tastingId ? 'tastings/' : 'bookings/'
    const result = demo ? null : await request(endpoint + event._id,'PATCH',{status,previous:event.status})
    setRecords({...records,[group]:records[group].map(e => e._id === event._id ? {...e,status} : e)})
    setNotice((demo ? 'Demo updated' : 'Status saved') + ' · ' + event.name + ' · ' + statuses[status] +
      (demo ? '' : result.emailStatus === 'accepted' ? ' · Email queued' : ' · Email unavailable. Contact the guest directly.'))
  })
  return <div className="staff">
    <nav><Logo/><div className="staffNav">
      <a href="#home">View site ↗</a>
      {demo ? <a className="join display" href="#admin">Exit demo</a> :
        records && <button className="join" disabled={busy} onClick={logout}>Sign out</button>}
    </div></nav>
    {demo && <p className="demoBar">Demo · Fictional records · Changes stay in this preview</p>}
    <main>
      {records ? <>
        {error && <p className="staffMessage" role="alert">{error}</p>}
        {notice && <p className="staffMessage" role="status">{notice}</p>}
        <div className="staffTabs">
          {['Bookings & members','Tastings','Stories','Events & menu'].map(name =>
            <button key={name} aria-pressed={tab === name} onClick={() => {setTab(name);setNotice('');setError('')}}>{name}</button>)}
        </div>
        {tab === 'Events & menu' ? <CatalogEditor value={records.catalog || defaults} save={saveCatalog} busy={busy}/> :
          tab === 'Stories' ? <section className="moderate">
          <div className="staffTools"><h2>Club stories</h2>
            <button disabled={busy} onClick={() => run(load)}>{demo ? 'Reset demo' : 'Refresh'}</button>
          </div>
          {!records.stories?.length && <p>No stories yet.</p>}
          {records.stories?.map(story => <article key={story._id}>
            <img src={'/images/'+story.cover+'.jpg'} alt=""/>
            <div><p>{story.author} · {dateText(story.date)} · {story.hidden ? 'Hidden' : 'Public'} {story.sample && '· Sample'}</p>
              <h3>{story.title}</h3><p>{story.body}</p></div>
            <button disabled={busy} onClick={() => toggleStory(story)}>{story.hidden ? 'Restore' : 'Hide'}</button>
          </article>)}
        </section> : <Dashboard key={tab} tastingMode={tab === 'Tastings'} {...{records,save,busy,demo}} refresh={() => run(load)}/>}
      </> : <SignIn {...{login,busy,error,signup}}/>}
    </main>
  </div>
}
