import React, {useEffect, useState} from 'react'
import {createRoot} from 'react-dom/client'
import '@fontsource/archivo-black/latin-400.css'
import '@fontsource/space-grotesk/latin-600.css'
import '@fontsource/space-grotesk/latin-700.css'
import {Header, Hero, Events} from './Landing'
import './styles.css'
import './sections.css'


function App() {
  return <div id="home"><Header/><main><Hero start={() => location.hash = "events"}/><Events/></main></div>
}

createRoot(document.getElementById('root')).render(<App/>)
