import { Routes, Route, useLocation } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { useSectionSnap } from "./hooks/useSectionSnap";
import Header from "./components/Header/Header.jsx";
import Hero from "./components/Hero/Hero.jsx";
import About from "./components/About/About.jsx";
import Services from "./components/Services/Services.jsx";
import Ministries from "./components/Ministries/Ministries";
import News from "./components/News/News.jsx";
import InvitationBanner from "./components/Invitation/InvitationBanner.jsx";
import NewsDetail from "./pages/NewsDetailPage";
import NewsArchive from "./pages/NewsPage";
import Contact from "./components/Contact/Contact.jsx";
import Footer from "./components/Footer/Footer.jsx";
import Login from "./pages/LoginPage";
import ResetPasswordHandler from "./pages/AuthActionPage";
import ProtectedRoute from "./components/Auth/ProtectedRoute";
import AdminDashboard from "./pages/AdminDashboardPage";
import PastorDashboard from "./pages/PastorDashboardPage";
import ComunicacionesDashboard from "./pages/ComunicacionesDashboardPage";
import CoroDashboard from "./pages/CoroDashboardPage";

function Home() {
  useSectionSnap();

  return (
    <>
      <Hero />
      <About />
      <Services />
      <Ministries />
      <News />
      <InvitationBanner />
      <Contact />
    </>
  );
}

function App() {
  const location = useLocation();
  const isDashboardRoute =
    location.pathname.startsWith("/admin") ||
    location.pathname.startsWith("/pastor") ||
    location.pathname.startsWith("/comunicaciones") ||
    location.pathname.startsWith("/coro");

  const isAuthRoute =
    location.pathname === "/login" ||
    location.pathname === "/auth/action";

  const hideLayout = isDashboardRoute || isAuthRoute;

  return (
    <AuthProvider>
      <div
        className={`flex flex-col min-h-screen ${hideLayout ? "h-screen overflow-hidden" : ""}`}
      >
        {!hideLayout && <Header />}
        <main className={hideLayout ? "h-full w-full" : "flex-grow"}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/auth/action" element={<ResetPasswordHandler />} />
            <Route path="/noticias" element={<NewsArchive />} />
            <Route path="/noticia/:id" element={<NewsDetail />} />
            <Route
              path="/admin"
              element={
                <ProtectedRoute roleRequired="admin">
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/pastor"
              element={
                <ProtectedRoute roleRequired="pastor">
                  <PastorDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/comunicaciones"
              element={
                <ProtectedRoute roleRequired="comunicaciones">
                  <ComunicacionesDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/coro"
              element={
                <ProtectedRoute roleRequired={["jefe_coro_instrumental", "admin"]}>
                  <CoroDashboard />
                </ProtectedRoute>
              }
            />
          </Routes>
        </main>
        {!hideLayout && <Footer />}
      </div>
    </AuthProvider>
  );
}

export default App;
