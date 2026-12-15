import React, {useEffect,useState} from 'react'
import {covers,sampleStories} from '../shared/stories'
import {venueTime} from '../shared/catalog'
import {Arrow} from './Landing'
import {post} from './api'
import './stories.css'

function Composer({member,onCancel,onPublish}) {
  const [cover,setCover] = useState('cupping')
  const [busy,setBusy] = useState(false)
  const [error,setError] = useState('')
  async function publish(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const fields = Object.fromEntries(new FormData(event.currentTarget))
      const {story} = await post('community/stories',{...fields,cover})
      onPublish(story)
    } catch (err) {setError(err.message)}
    finally {setBusy(false)}
  }
  return <form className="clubForm composer" onSubmit={publish}>
    <h2>Tell your story</h2>
    <p>Posting publicly as <strong>{member.name}</strong>. Leave private details out of your post.</p>
    <label>Story title<input name="title" required maxLength={90} placeholder="Give your memory a title"/></label>
    <label>Event date<input type="date" name="date" required max={venueTime().slice(0,10)}/></label>
    <label>What happened?<textarea rows={5} name="body" required maxLength={2000} placeholder="Tell us about the event…"/></label>
    <fieldset><legend>Choose a cover</legend>
      <div className="coverOptions">{Object.entries(covers).map(([id,name]) =>
        <button type="button" key={id} aria-pressed={cover === id} onClick={() => setCover(id)}>
          <img src={'/images/'+id+'.jpg'} alt={name}/>
        </button>)}</div>
    </fieldset>
    {error && <p role="alert">{error}</p>}
    <button disabled={busy} className="pop">{busy ? 'Publishing…' : 'Publish story'} <Arrow/></button>
    <button type="button" className="textLink" disabled={busy} onClick={onCancel}>Cancel</button>
  </form>
}

function Story({story}) {
  const [open,setOpen] = useState(false)
  const long = story.body.length > 230
  return <article className="memory">
    <div className="photo">
      <img src={'/images/'+story.cover+'.jpg'} alt=""/>
      <time dateTime={story.date}>{new Date(story.date).toLocaleDateString('en-US',{
        month:'short',day:'numeric',year:'numeric',timeZone:'UTC'
      })}</time>
    </div>
    <div className="memoryCopy">
      <div className="byline">✳ {story.author} {story.sample && <b>Sample</b>}</div>
      <h2>{story.title}</h2>
      <p>{long && !open ? story.body.slice(0,230)+'…' : story.body}</p>
      {long && <button className="textLink" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Show less' : 'Read full story'}</button>}
    </div>
  </article>
}

export default function Stories({club}) {
  const [stories,setStories] = useState(null)
  const [writing,setWriting] = useState(false)
  const [message,setMessage] = useState('')
  const [query,setQuery] = useState('')
  const [samples,setSamples] = useState(true)

  useEffect(() => {
    const controller = new AbortController()
    fetch('/api/community/stories',{signal:controller.signal}).then(r => r.json()).then(data => {
      if (!Array.isArray(data.stories)) throw new Error()
      setStories(data.stories)
    }).catch(() => {
      if (controller.signal.aborted) return
      setStories(sampleStories)
      setMessage('Showing sample stories. Connect to the full site for live posts.')
    })
    return () => controller.abort()
  },[])

  const visible = stories?.filter(story => (samples || !story.sample) &&
    [story.title,story.author,story.body].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
  function published(story) {
    setStories([story,...stories])
    setWriting(false)
    setMessage('Your story is published.')
    setQuery('')
    window.scrollTo(0,0)
  }

  return <section className="journal">
    <div className="eyebrow">Ettara ★ Member journal</div>
    <div className="journalHead">
      <h1>Club <em>stories</em></h1>
      {!writing && (club.member ?
        <button disabled={!stories} className="pop" onClick={() => {setWriting(true);setMessage('')}}>Write a story <Arrow diagonal/></button> :
        <a href="#club" className="pop">Join to post <Arrow diagonal/></a>)}
    </div>
    <p>{club.member ? 'Welcome, '+club.member.name+'. Share a moment from a past event.' : 'Past events through the eyes of our members.'}</p>
    {message && <p role="status">{message}</p>}
    {writing && <Composer member={club.member} onCancel={() => setWriting(false)} onPublish={published}/>}
    <div className="storyFilters">
      <input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search stories or authors" aria-label="Search stories"/>
      {stories?.some(s => s.sample) && <label><input type="checkbox" checked={samples} onChange={e => setSamples(e.target.checked)}/> Show samples</label>}
    </div>
    {!stories ? <p>Loading stories…</p> : !visible.length ? <p>{query ? 'No matching stories.' : 'Be the first member to share a story.'}</p> :
      <div className="memories">{visible.map(story => <Story key={story._id} story={story}/>)}</div>}
  </section>
}
