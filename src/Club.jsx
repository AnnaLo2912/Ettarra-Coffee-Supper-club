import React, {useEffect, useState} from 'react'
import {post} from './api'
import {Arrow} from './Landing'
import './club.css'

export function useMembership() {
  const [member,setMember] = useState(null)
  const [ready,setReady] = useState(false)
  const [offline,setOffline] = useState(false)
  useEffect(() => {
    fetch('/api/community/me').then(res => res.json()).then(data => {
      if (!('member' in data)) throw new Error()
      setMember(data.member)
    }).catch(() => setOffline(true)).finally(() => setReady(true))
  },[])
  return {member,setMember,ready,offline}
}

export default function Club({club,afterJoin = '#home'}) {
  const {member,setMember,ready,offline} = club
  const [login,setLogin] = useState(false)
  const [busy,setBusy] = useState(false)
  const [error,setError] = useState('')
  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    const action = member ? 'logout' : login ? 'login' : 'join'
    try {
      const data = Object.fromEntries(new FormData(e.currentTarget))
      const result = await post('community/'+action,data)
      setMember(result.member)
      if (result.member && afterJoin !== '#home') location.hash = afterJoin
      setLogin(false)
    } catch (err) {setError(err.message)}
    finally {setBusy(false)}
  }
  return <section className="clubPage">
    <div className="clubCard">
      <div className="clubCover">
        <span className="display">Ettara ★ Club</span>
        <h1>{member ? 'My club' : login ? 'Welcome back' : 'Join the club'}</h1>
      </div>
      <form onSubmit={submit} className="clubForm">
        <div className="eyebrow">Member access ✳ Brooklyn</div>
        {!ready ? <p>Checking membership…</p> : offline ?
          <p role="alert">Membership requires the full site. Start it with npm run dev and open the server address.</p> :
          member ? <>
            <h2>Hi, {member.name}!</h2>
            <p>Signed in as {member.email}</p>
            <a className="pop" href={afterJoin}>Continue <Arrow/></a>
            <button disabled={busy}>Sign out</button>
          </> : <>
            <h2>{login ? 'Sign in' : 'Become a member'}</h2>
            <p>Share memories from past events under your display name. Your email stays private.</p>
            {!login && <label>Public display name<input name="name" required maxLength={40} autoComplete="nickname"/></label>}
            <label>Email address<input name="email" type="email" autoComplete="email" maxLength={254} required/></label>
            <label>Password · 10 or more characters<input name="password" type="password" required minLength={10} maxLength={128} autoComplete={login ? 'current-password' : 'new-password'}/></label>
            <button className="pop" disabled={busy}>{busy ? 'Please wait…' : login ? 'Sign in' : 'Join the club'} <Arrow/></button>
            <button type="button" className="textLink" disabled={busy} onClick={() => {setLogin(!login);setError('')}}>
              {login ? 'New here? Join the club' : 'Already a member? Sign in'}
            </button>
          </>}
        {error && <p role="alert">{error}</p>}
        <a className="textLink" href="#admin">Staff? Open Club admin ↗</a>
      </form>
    </div>
  </section>
}
