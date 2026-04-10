import { BrowserRouter, Routes, Route } from 'react-router-dom'

function Placeholder() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background">
      <h1 className="font-display text-3xl font-semibold text-primary">
        CUSDC X-Ray System — Phase 1 Executive Demo
      </h1>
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
