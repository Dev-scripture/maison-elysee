import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom'
import { AuthProvider } from './lib/auth'
import { ToastProvider } from './lib/toast'
import { Nav } from './components/Nav'
import { Footer } from './components/Footer'
import { PageTransition } from './components/PageTransition'
import { RequireAdmin, RequireAuth } from './components/Guards'
import { Home } from './pages/Home'
import { Rooms } from './pages/Rooms'
import { RoomDetail } from './pages/RoomDetail'
import { Dining } from './pages/Dining'
import { Experiences } from './pages/Experiences'
import { Gallery } from './pages/Gallery'
import { About } from './pages/About'
import { Contact } from './pages/Contact'
import { Book } from './pages/Book'
import { Confirmation } from './pages/Confirmation'
import { Login, Register } from './pages/Auth'
import { Account } from './pages/Account'
import { Legal } from './pages/Legal'
import { NotFound } from './pages/NotFound'
import { AdminLayout } from './pages/admin/AdminLayout'
import { AdminOverview } from './pages/admin/AdminOverview'
import { AdminRooms } from './pages/admin/AdminRooms'
import { AdminRoomForm } from './pages/admin/AdminRoomForm'
import { AdminBookings } from './pages/admin/AdminBookings'
import { AdminAvailability } from './pages/admin/AdminAvailability'
import { AdminGuests } from './pages/admin/AdminGuests'
import { AdminMessages } from './pages/admin/AdminMessages'

function AdminRoutes() {
  return (
    <Routes>
      <Route
        path="/admin"
        element={
          <RequireAdmin>
            <AdminLayout />
          </RequireAdmin>
        }
      >
        <Route index element={<AdminOverview />} />
        <Route path="rooms" element={<AdminRooms />} />
        <Route path="rooms/new" element={<AdminRoomForm />} />
        <Route path="rooms/:id/edit" element={<AdminRoomForm />} />
        <Route path="bookings" element={<AdminBookings />} />
        <Route path="availability" element={<AdminAvailability />} />
        <Route path="guests" element={<AdminGuests />} />
        <Route path="messages" element={<AdminMessages />} />
        <Route path="*" element={<AdminOverview />} />
      </Route>
    </Routes>
  )
}

function SiteRoutes() {
  const location = useLocation()
  const isAuth = location.pathname === '/login' || location.pathname === '/register'

  return (
    <div className="page">
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <Nav />
      <main id="main">
        <PageTransition>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/rooms" element={<Rooms />} />
            <Route path="/rooms/:slug" element={<RoomDetail />} />
            <Route path="/dining" element={<Dining />} />
            <Route path="/experiences" element={<Experiences />} />
            <Route path="/gallery" element={<Gallery />} />
            <Route path="/about" element={<About />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/book" element={<Book />} />
            <Route path="/book/confirmation/:reference" element={<Confirmation />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route
              path="/account"
              element={
                <RequireAuth>
                  <Account />
                </RequireAuth>
              }
            />
            <Route path="/privacy" element={<Legal type="privacy" />} />
            <Route path="/terms" element={<Legal type="terms" />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </PageTransition>
      </main>
      {!isAuth ? <Footer /> : null}
    </div>
  )
}

function AppShell() {
  const location = useLocation()
  if (location.pathname.startsWith('/admin')) return <AdminRoutes />
  return <SiteRoutes />
}

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '') || '/'}>
      <AuthProvider>
        <ToastProvider>
          <AppShell />
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}
