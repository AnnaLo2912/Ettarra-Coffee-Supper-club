import React, {useEffect, useState} from 'react'
import {createRoot} from 'react-dom/client'
import '@fontsource/archivo-black/latin-400.css'
import '@fontsource/space-grotesk/latin-600.css'
import '@fontsource/space-grotesk/latin-700.css'
import {Header, Hero, Events, Footer} from './Landing'
import Menu from './Menu'
import Booking from './Booking'
import Admin from './Admin'
import Club, {useMembership} from './Club'
import Stories from './Stories'
import {Catalog, defaults} from './Catalog'
import './styles.css'
import './sections.css'

const initial = {packageId:'social',date:'',time:'19:00',guests:1,name:'',email:'',notes:''}

function App() {
  const club = useMembership()
  const [hash,setHash] = useState(location.hash)
  const [catalog,setCatalog] = useState(defaults)
  useEffect(() => {
    const controller = new AbortController()
    fetch('/api/catalog',{signal:controller.signal}).then(r => r.json()).then(data => {
      if (data.menu && data.packages) setCatalog(data)
    }).catch(() => {
      // Standalone frontend previews use the bundled catalog.
    })
    return () => controller.abort()
  },[hash])
  const [details,setDetails] = useState(initial)
  const [drinks,setDrinks] = useState({})
  useEffect(() => {
    const change = () => setHash(location.hash)
    window.addEventListener('hashchange',change)
    return () => window.removeEventListener('hashchange',change)
  },[])
  useEffect(() => {
    const section = document.getElementById(hash.slice(1))
    if (section) section.scrollIntoView()
    else window.scrollTo(0,0)
  },[hash])
  function start(packageId = details.packageId, tasting = false) {
    setDetails({...details,packageId,notes:tasting ? 'Private V60 tasting' : details.notes})
    if (tasting && !drinks.flight) setDrinks({...drinks,flight:{option:'Original',quantity:1}})
    location.hash = 'booking'
  }
  if (hash === '#admin' || hash === '#admin-demo')
    return <Admin key={hash} demo={hash === '#admin-demo'}/>
  return <Catalog.Provider value={catalog}><div id="home">
    <Header member={club.member}/>
    <main>{hash === '#stories' ? <Stories club={club}/> :
      hash === '#menu' ? <Menu {...{drinks,setDrinks,start}} mode="full"/> :
      hash === '#club' ? <Club club={club} afterJoin="#stories"/> : hash === '#booking' ?
      <Booking {...{details,setDetails,drinks,setDrinks}} clear={() => {setDetails(initial);setDrinks({})}}/> :
      <><Hero start={start}/><Events start={start}/><Menu {...{drinks,setDrinks,start}} mode="featured"/></>}
    </main>
    <Footer/>
  </div></Catalog.Provider>
}

createRoot(document.getElementById('root')).render(<App/>)
