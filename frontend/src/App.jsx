/**
 * @file Root component — the route table.
 *
 * Navbar sits outside <Routes> so it renders on every page; individual pages
 * must not render their own.
 */

import { Routes, Route } from 'react-router-dom'
import Home from './components/Home'
import Login from './components/Login'
import Signup from './components/Signup'
import Navbar from './components/Navbar'

/**
 * @returns {JSX.Element} The navbar plus the component matching the URL.
 */
function App() {
  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
      </Routes>
    </>
  )
}

export default App
