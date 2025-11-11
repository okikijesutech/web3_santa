import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  Gift,
  Zap,
  Users,
  ShieldCheck,
  Menu,
  X,
  ArrowRight,
  MapPin,
  Mail,
  Phone,
  Clock,
  Twitter,
  Instagram,
  MessageSquare,
  Globe,
} from "lucide-react";

// --- Firebase Imports and Setup (MANDATORY) ---
import { initializeApp } from "firebase/app";
import {
  getAuth,
  signInAnonymously,
  signInWithCustomToken,
  onAuthStateChanged,
} from "firebase/auth";
import {
  getFirestore,
  collection,
  addDoc,
  serverTimestamp,
} from "firebase/firestore";

// Global variables provided by the Canvas environment
const appId = typeof __app_id !== "undefined" ? __app_id : "default-app-id";
const firebaseConfig =
  typeof __firebase_config !== "undefined" ? JSON.parse(__firebase_config) : {};
const initialAuthToken =
  typeof __initial_auth_token !== "undefined" ? __initial_auth_token : "";

// --- FESTIVE COLOR SCHEME ---
const PRIMARY_COLOR = "red"; // Christmas Red
const ACCENT_COLOR = "green"; // Christmas Green (used for buttons/highlights)

// New mock data for the components (The Big Event Features)
const focusAreas = [
  {
    icon: <Gift className='w-8 h-8 text-white' />,
    title: "Live Music, Games & Giveaways",
    description:
      "Experience high-energy performances, play exclusive Web3 games, and win festive NFT drops.",
    color: "bg-green-600",
  },
  {
    icon: <ShieldCheck className='w-8 h-8 text-white' />,
    title: "NFT Showcases & Installations",
    description:
      "Explore immersive digital art galleries and mixed-reality installations by top Web3 creators.",
    color: "bg-red-600",
  },
  {
    icon: <Users className='w-8 h-8 text-white' />,
    title: "Community Meetups & DAO Hubs",
    description:
      "Network, collaborate, and celebrate with innovators, investors, and builders across the ecosystem.",
    color: "bg-amber-500", // Gold accent
  },
];

// Mock Metrics for the Web3 Event
const ImpactMetric = ({ value, label }) => (
  <div className='text-center p-4'>
    <div className={`text-4xl font-extrabold text-${PRIMARY_COLOR}-600`}>
      {value}
    </div>
    <div className='text-sm font-medium text-gray-600 uppercase tracking-wider'>
      {label}
    </div>
  </div>
);

// Custom Button Component using Material-inspired elevation/ripple effect
const MuiButton = ({
  children,
  variant = "primary",
  size = "md",
  className = "",
  ...props
}) => {
  let baseClasses =
    "font-semibold rounded-full transition duration-300 transform active:scale-95 shadow-lg hover:shadow-xl focus:outline-none focus:ring-4";
  let colorClasses;
  let paddingClasses;

  switch (variant) {
    case "primary": // Join Waitlist (Red)
      colorClasses = `bg-${PRIMARY_COLOR}-600 text-white hover:bg-${PRIMARY_COLOR}-700 focus:ring-${PRIMARY_COLOR}-500/50`;
      break;
    case "secondary": // Become a Sponsor (White/Outline)
      colorClasses = `bg-white text-${ACCENT_COLOR}-600 border border-${ACCENT_COLOR}-300 hover:bg-${ACCENT_COLOR}-50 focus:ring-${ACCENT_COLOR}-200/50`;
      break;
    case "accent": // Festive Green
      colorClasses = `bg-${ACCENT_COLOR}-500 text-${PRIMARY_COLOR}-900 hover:bg-${ACCENT_COLOR}-600 focus:ring-${ACCENT_COLOR}-400/50`;
      break;
    default:
      colorClasses =
        "bg-gray-500 text-white hover:bg-gray-600 focus:ring-gray-400/50";
  }

  switch (size) {
    case "sm":
      paddingClasses = "py-1 px-4 text-sm";
      break;
    case "lg":
      paddingClasses = "py-3 px-8 text-lg";
      break;
    case "md":
    default:
      paddingClasses = "py-2 px-6";
  }

  return (
    <button
      className={`${baseClasses} ${colorClasses} ${paddingClasses} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
};

const App = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [db, setDb] = useState(null);
  const [auth, setAuth] = useState(null);
  const [userId, setUserId] = useState(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [volunteerEmail, setVolunteerEmail] = useState("");
  const [submissionMessage, setSubmissionMessage] = useState({
    type: "",
    text: "",
  });

  // --- 1. Firebase Initialization and Authentication ---
  useEffect(() => {
    if (Object.keys(firebaseConfig).length === 0) {
      console.error("Firebase configuration is missing or empty.");
      setIsAuthReady(true);
      return;
    }

    try {
      const app = initializeApp(firebaseConfig);
      const newAuth = getAuth(app);
      const newDb = getFirestore(app);

      setAuth(newAuth);
      setDb(newDb);

      const unsubscribe = onAuthStateChanged(newAuth, async (user) => {
        if (user) {
          setUserId(user.uid);
        } else {
          try {
            if (initialAuthToken) {
              await signInWithCustomToken(newAuth, initialAuthToken);
            } else {
              await signInAnonymously(newAuth);
            }
          } catch (error) {
            console.error("Firebase sign-in failed:", error);
          }
        }
        setIsAuthReady(true);
      });

      return () => unsubscribe();
    } catch (error) {
      console.error("Failed to initialize Firebase:", error);
      setIsAuthReady(true);
    }
  }, []);

  // Handler for Join Waitlist
  const handleWaitlistSubmit = async (e) => {
    e.preventDefault();
    if (!db || !isAuthReady || !userId) {
      setSubmissionMessage({
        type: "error",
        text: "Application is not ready. Please wait a moment.",
      });
      return;
    }

    if (!volunteerEmail || !volunteerEmail.includes("@")) {
      setSubmissionMessage({
        type: "error",
        text: "Please enter a valid email address.",
      });
      return;
    }

    setIsSubmitting(true);
    setSubmissionMessage({ type: "", text: "" });

    try {
      // Data path: /artifacts/{appId}/public/data/waitlist
      const waitlistCollectionRef = collection(
        db,
        `artifacts/${appId}/public/data/waitlist`
      );

      await addDoc(waitlistCollectionRef, {
        email: volunteerEmail,
        userId: userId,
        type: "waitlist",
        submittedAt: serverTimestamp(),
      });

      setSubmissionMessage({
        type: "success",
        text: "Jingle bells! You are on the waitlist and will get early updates!",
      });
      setVolunteerEmail("");
    } catch (error) {
      console.error("Error submitting waitlist form:", error);
      setSubmissionMessage({
        type: "error",
        text: `Submission failed. Error: ${error.message}`,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // --- Helper Components (Header, Section, etc.) ---

  const NavItem = ({ href, children }) => (
    <a
      href={href}
      onClick={() => setIsMenuOpen(false)}
      className={`text-gray-700 hover:text-${PRIMARY_COLOR}-600 font-medium transition duration-150`}
    >
      {children}
    </a>
  );

  const Header = () => (
    <header className='sticky top-0 z-40 bg-white/95 backdrop-blur-sm shadow-md'>
      <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8'>
        <div className='flex justify-between items-center h-20'>
          {/* Logo */}
          <a href='#' className='flex items-center space-x-2'>
            <Gift
              className={`w-8 h-8 text-${PRIMARY_COLOR}-600`}
              fill={`currentColor`}
            />
            <span
              className={`text-xl font-bold tracking-tight text-${PRIMARY_COLOR}-800`}
            >
              WEB3 SANTA
            </span>
          </a>

          {/* Desktop Navigation */}
          <nav className='hidden md:flex space-x-6 items-center'>
            <NavItem href='#about'>About</NavItem>
            <NavItem href='#event'>The Big Event</NavItem>
            <NavItem href='#whyjoin'>Why Join</NavItem>
            <NavItem href='#sponsor'>Partner</NavItem>
            <MuiButton
              variant='primary'
              size='sm'
              className='ml-4'
              onClick={() =>
                document
                  .getElementById("waitlist")
                  .scrollIntoView({ behavior: "smooth" })
              }
            >
              Join the Waitlist
            </MuiButton>
            <MuiButton variant='secondary' size='sm'>
              Become a Sponsor
            </MuiButton>
          </nav>

          {/* Mobile Menu Button */}
          <div className='md:hidden'>
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className={`p-2 rounded-md text-gray-700 hover:bg-gray-100 transition duration-150`}
            >
              {isMenuOpen ? (
                <X className='w-6 h-6' />
              ) : (
                <Menu className='w-6 h-6' />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      {isMenuOpen && (
        <div className='md:hidden bg-white shadow-lg pb-4'>
          <div className='flex flex-col space-y-3 px-4 sm:px-6'>
            <NavItem href='#about'>About</NavItem>
            <NavItem href='#event'>The Big Event</NavItem>
            <NavItem href='#whyjoin'>Why Join</NavItem>
            <NavItem href='#sponsor'>Partner</NavItem>
            <MuiButton
              variant='primary'
              className='w-full mt-2'
              onClick={() =>
                document
                  .getElementById("waitlist")
                  .scrollIntoView({ behavior: "smooth" })
              }
            >
              Join the Waitlist
            </MuiButton>
            <MuiButton variant='secondary' className='w-full mt-2'>
              Become a Sponsor
            </MuiButton>
          </div>
        </div>
      )}
    </header>
  );

  const Footer = () => (
    <footer className={`bg-${PRIMARY_COLOR}-900 text-white pt-12 pb-8`}>
      <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8'>
        <div className='grid grid-cols-1 md:grid-cols-4 gap-8'>
          {/* Section 1: Logo and Mission */}
          <div>
            <div className='flex items-center space-x-2 mb-4'>
              <Gift className='w-6 h-6 text-white' fill='currentColor' />
              <span className='text-xl font-bold tracking-tight'>
                WEB3 SANTA
              </span>
            </div>
            <p className='text-sm text-red-200'>
              The ultimate holiday celebration for creators, brands, and
              communities building the future of fun.
            </p>
          </div>

          {/* Section 2: Event Details */}
          <div>
            <h3 className='text-lg font-semibold mb-4 text-red-100'>
              Event Info
            </h3>
            <div className='space-y-3 text-sm text-red-200'>
              <p className='flex items-start'>
                <Clock className='w-4 h-4 mr-3 mt-1 flex-shrink-0' />
                Date: December 27th, 2025
              </p>
              <p className='flex items-start'>
                <MapPin className='w-4 h-4 mr-3 mt-1 flex-shrink-0' />
                Location: Lagos, Nigeria + Metaverse Stream
              </p>
              <p className='flex items-start'>
                <Zap className='w-4 h-4 mr-3 mt-1 flex-shrink-0' />
                Theme: The Future Is Festive
              </p>
            </div>
          </div>

          {/* Section 3: Quick Links */}
          <div>
            <h3 className='text-lg font-semibold mb-4 text-red-100'>
              Quick Links
            </h3>
            <ul className='space-y-2 text-sm'>
              <li>
                <a
                  href='#about'
                  className='text-red-200 hover:text-white transition duration-150'
                >
                  About Web3 Santa
                </a>
              </li>
              <li>
                <a
                  href='#sponsor'
                  className='text-red-200 hover:text-white transition duration-150'
                >
                  Partner with Us
                </a>
              </li>
              <li>
                <a
                  href='#waitlist'
                  className='text-red-200 hover:text-white transition duration-150'
                >
                  Join the Waitlist
                </a>
              </li>
            </ul>
          </div>

          {/* Section 4: Socials */}
          <div>
            <h3 className='text-lg font-semibold mb-4 text-red-100'>
              Follow the Jingle Trail
            </h3>
            <div className='flex space-x-4'>
              <a
                href='#'
                className='text-red-200 hover:text-white transition duration-150'
              >
                <Twitter className='w-6 h-6' />
              </a>
              <a
                href='#'
                className='text-red-200 hover:text-white transition duration-150'
              >
                <Instagram className='w-6 h-6' />
              </a>
              <a
                href='#'
                className='text-red-200 hover:text-white transition duration-150'
              >
                <MessageSquare className='w-6 h-6' />
              </a>
              <a
                href='#'
                className='text-red-200 hover:text-white transition duration-150'
              >
                <Globe className='w-6 h-6' />
              </a>
            </div>
          </div>
        </div>
        <div className='mt-8 pt-6 border-t border-red-700 text-center text-sm text-red-300'>
          &copy; {new Date().getFullYear()} WEB3 SANTA. All rights reserved.
        </div>
        <p className='text-xs text-center text-red-300 mt-2'>
          User ID: {userId || "Authenticating..."}
        </p>
      </div>
    </footer>
  );

  return (
    <div className='min-h-screen antialiased'>
      <Header />

      <main>
        {/* --- 1. Hero Section --- */}
        <section className={`relative bg-${PRIMARY_COLOR}-50`} id='hero'>
          <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-28 md:pt-32 md:pb-40'>
            <div className='md:w-3/5 lg:w-1/2'>
              <p
                className={`text-lg font-semibold text-${PRIMARY_COLOR}-600 uppercase mb-3`}
              >
                Where Christmas Meets the Metaverse
              </p>
              <h1 className='text-5xl md:text-6xl lg:text-7xl font-extrabold tracking-tight text-gray-900 mb-6 leading-tight'>
                WEB3 SANTA — The{" "}
                <span className={`text-${PRIMARY_COLOR}-600`}>
                  Future Is Festive
                </span>
                .
              </h1>
              <p className='text-xl text-gray-600 mb-10'>
                The ultimate holiday celebration for creators, brands, and
                communities building the future of fun. This is Christmas
                reimagined with a twist of technology.
              </p>
              <div className='flex flex-col sm:flex-row space-y-4 sm:space-y-0 sm:space-x-4'>
                <MuiButton
                  variant='primary'
                  size='lg'
                  onClick={() =>
                    document
                      .getElementById("waitlist")
                      .scrollIntoView({ behavior: "smooth" })
                  }
                >
                  Join the Waitlist{" "}
                  <ArrowRight className='w-5 h-5 ml-2 inline-block' />
                </MuiButton>
                <MuiButton
                  variant='secondary'
                  size='lg'
                  onClick={() =>
                    document
                      .getElementById("sponsor")
                      .scrollIntoView({ behavior: "smooth" })
                  }
                >
                  Become a Sponsor
                </MuiButton>
              </div>
            </div>
          </div>
        </section>

        {/* --- 2. Why Join Section (Repurposed Impact Metrics) --- */}
        <section
          className={`bg-white py-16 md:py-24 shadow-inner`}
          id='whyjoin'
        >
          <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8'>
            <h2 className='text-3xl md:text-4xl font-extrabold text-gray-900 text-center mb-12'>
              Why Join the Celebration
            </h2>
            <div className='grid grid-cols-2 md:grid-cols-4 gap-8'>
              <ImpactMetric value='5,000+' label='Attendees (IRL + Virtual)' />
              <ImpactMetric value='100+ ETH' label='NFT Prize Pool' />
              <ImpactMetric value='50+' label='Speakers & Guests' />
              <ImpactMetric value='30+' label='Community DAOs' />
            </div>
          </div>
        </section>

        {/* --- 3. About Web3 Santa Section --- */}
        <section className={`bg-${PRIMARY_COLOR}-50 py-20 md:py-32`} id='about'>
          <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8'>
            <div className='lg:grid lg:grid-cols-2 lg:gap-16 items-center'>
              <div className='mb-10 lg:mb-0'>
                <div className='relative overflow-hidden rounded-xl shadow-2xl h-96'>
                  <img
                    src='https://placehold.co/800x600/ef4444/ffffff?text=Web3+Metaverse+Christmas'
                    alt='Image showing a festive metaverse scene'
                    className='object-cover w-full h-full'
                    onError={(e) => {
                      e.target.onerror = null;
                      e.target.src =
                        "https://placehold.co/800x600/ef4444/ffffff?text=Web3+Metaverse+Christmas";
                    }}
                  />
                </div>
              </div>
              <div>
                <span
                  className={`text-base font-semibold tracking-wide text-${PRIMARY_COLOR}-600 uppercase`}
                >
                  🎅🏾 About Web3 Santa
                </span>
                <h2 className='mt-2 text-3xl md:text-4xl font-extrabold tracking-tight text-gray-900'>
                  Sliding Down the Blockchain Chimney.
                </h2>
                <p className='mt-4 text-gray-600 text-lg'>
                  This December, Web3 Santa is sliding down the blockchain
                  chimney to deliver joy, connection, and creativity across the
                  digital world. We’re blending **NFTs, communities, games, and
                  real-world magic** in one immersive experience.
                </p>
                <p className='mt-4 text-gray-600 text-lg font-bold'>
                  Our Mission:{" "}
                  <span className={`text-${ACCENT_COLOR}-600`}>
                    To spark joy, collaboration, and generosity across the Web3
                    ecosystem — one Christmas moment at a time.
                  </span>
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* --- 4. The Big Event / Programs --- */}
        <section className='bg-white py-20 md:py-32' id='event'>
          <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8'>
            <div className='text-center'>
              <span
                className={`text-base font-semibold tracking-wide text-${PRIMARY_COLOR}-600 uppercase`}
              >
                🎁 The Big Event
              </span>
              <h2 className='mt-2 text-3xl md:text-4xl font-extrabold text-gray-900'>
                The First-Ever Web3 Christmas Festival
              </h2>
              <p className='mt-4 mb-16 text-xl text-gray-600 max-w-3xl mx-auto'>
                Join us in **Lagos, Nigeria** (and via our Metaverse stream) on
                **December 27th, 2025** for a day of festive future fun.
              </p>
            </div>

            <div className='grid grid-cols-1 md:grid-cols-3 gap-8'>
              {focusAreas.map((area, index) => (
                <div
                  key={index}
                  className='bg-white p-8 rounded-xl shadow-xl transition duration-300 hover:shadow-2xl hover:translate-y-[-4px] border border-gray-100'
                >
                  <div
                    className={`${area.color} w-16 h-16 rounded-full flex items-center justify-center mb-6 shadow-md`}
                  >
                    {area.icon}
                  </div>
                  <h3 className='text-xl font-bold text-gray-900 mb-3'>
                    {area.title}
                  </h3>
                  <p className='text-gray-600'>{area.description}</p>
                </div>
              ))}
            </div>
            <div className='text-center mt-12'>
              <MuiButton
                variant='primary'
                size='lg'
                onClick={() =>
                  document
                    .getElementById("waitlist")
                    .scrollIntoView({ behavior: "smooth" })
                }
              >
                <Zap className='w-5 h-5 mr-2 inline-block' /> Join the Waitlist
              </MuiButton>
            </div>
          </div>
        </section>

        {/* --- 5. Join the Community / Waitlist (Using Firestore) --- */}
        <section
          className={`bg-${ACCENT_COLOR}-800 py-20 md:py-24`}
          id='waitlist'
        >
          <div className='max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center'>
            <h2 className='text-3xl md:text-4xl font-extrabold text-white'>
              🌐 Join the Community & Get Early Access
            </h2>
            <p className='mt-4 text-xl text-green-200'>
              Follow the jingle trail, or drop your email to get early updates,
              gifts, and access passes.
            </p>

            <form
              onSubmit={handleWaitlistSubmit}
              className='mt-8 flex flex-col md:flex-row max-w-md mx-auto space-y-4 md:space-y-0 md:space-x-4'
            >
              <input
                type='email'
                placeholder='Enter your email to join the waitlist'
                value={volunteerEmail}
                onChange={(e) => setVolunteerEmail(e.target.value)}
                required
                className='w-full p-3 rounded-full border border-green-400 focus:ring-2 focus:ring-green-300 focus:border-green-300 text-gray-800 shadow-inner transition duration-150'
                disabled={isSubmitting}
              />
              <MuiButton
                variant='primary'
                size='md'
                type='submit'
                className='w-full md:w-auto px-10'
                disabled={isSubmitting}
              >
                {isSubmitting ? "Submitting..." : "Join the Waitlist"}
              </MuiButton>
            </form>

            {submissionMessage.text && (
              <div
                className={`mt-4 p-3 rounded-lg max-w-md mx-auto ${
                  submissionMessage.type === "success"
                    ? "bg-red-500 text-white"
                    : "bg-red-900 text-white"
                }`}
              >
                {submissionMessage.text}
              </div>
            )}
            <p className='mt-6 text-sm text-green-300'>
              Submission uses Firebase Firestore for persistent storage.
            </p>
          </div>
        </section>

        {/* --- 6. Partner with Us CTA --- */}
        <section className='bg-white py-16' id='sponsor'>
          <div className='max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center'>
            <h2 className='text-3xl font-extrabold text-gray-900'>
              💝 Partner with Us — Let Your Brand Shine
            </h2>
            <p className='mt-4 text-xl text-gray-600'>
              As a sponsor, you’ll connect with a young, digital-savvy audience
              that loves creativity, culture, and innovation. Get featured
              across live events, digital campaigns, and NFT activations.
            </p>
            <div className='mt-8'>
              <MuiButton variant='primary' size='lg' className='shadow-2xl'>
                <Zap className='w-5 h-5 mr-2 inline-block' /> Become a Sponsor
              </MuiButton>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default App;
