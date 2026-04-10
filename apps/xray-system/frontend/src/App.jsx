import { BrowserRouter, Routes, Route } from 'react-router-dom'

function Placeholder() {
  return (
    <main className="flex min-h-screen items-center justify-center">
      <h1 className="text-2xl">CUSDC X-Ray System — Phase 1 Executive Demo</h1>
    </main>
  )
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Placeholder />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
