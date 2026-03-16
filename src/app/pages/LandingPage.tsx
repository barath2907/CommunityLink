import { useState, useEffect } from "react";
import { Link } from "react-router";
import { useTranslation } from 'react-i18next';
import {
  MapPin,
  Users,
  Wrench,
  Utensils,
  ShieldCheck,
  Award
} from "lucide-react";
import Logo from "../components/Logo";
import { LanguageSwitcher } from "../components/LanguageSwitcher";

export default function LandingPage() {
  const { t } = useTranslation();
  const [currentSlide, setCurrentSlide] = useState(0);

  const slides = [
    {
      id: 1,
      title1: t('landing.connecting'),
      title2: t('landing.communities'),
      title3: t('landing.through'),
      highlight: t('landing.smart'),
      title4: t('landing.localSupport'),
      desc: t('landing.desc1'),
      btn1: t('landing.findServices'),
      btn2: t('landing.donateFood'),
      icon1: Wrench,
      icon2: Utensils,
    },
    {
      id: 2,
      title1: "",
      title2: t('landing.nearbyHelp'),
      title3: "",
      highlight: t('landing.aroundYou'),
      title4: "",
      desc: t('landing.desc2'),
      btn1: t('landing.nearbyServices'),
      btn2: t('landing.shareFood'),
      icon1: MapPin,
      icon2: Utensils,
    },
    {
      id: 3,
      title1: t('landing.empowering'),
      title2: t('landing.communities'),
      title3: "",
      highlight: t('landing.withLocalServices'),
      title4: "",
      desc: t('landing.desc3'),
      btn1: t('landing.findServices'),
      btn2: t('landing.donateFood'),
      icon1: Users,
      icon2: Award,
    }
  ];

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 4500);
    return () => clearInterval(timer);
  }, []);

  const slide = slides[currentSlide];

  return (
    <div className="min-h-screen bg-[#FDFDFD] flex flex-col font-sans relative overflow-x-hidden selection:bg-orange-100">

      {/* Soft Background Blobs */}
      <div
        className="absolute top-[-10%] left-[-10%] w-[50vw] h-[50vw] bg-orange-100/50 rounded-full blur-[100px] pointer-events-none transition-transform duration-1000 ease-in-out"
        style={{ transform: `translate(${currentSlide * 5}%, ${currentSlide * 2}%)` }}
      />
      <div
        className="absolute bottom-[-10%] right-[-5%] w-[60vw] h-[60vw] bg-rose-50/60 rounded-full blur-[120px] pointer-events-none transition-transform duration-1000 ease-in-out"
        style={{ transform: `translate(-${currentSlide * 5}%, -${currentSlide * 2}%)` }}
      />

      {/* Navbar */}
      <nav className="relative z-20 p-6 md:px-12 md:py-8 flex justify-between items-center max-w-7xl mx-auto w-full">
        <Logo />
        <div className="flex items-center gap-4 md:gap-6">
          <LanguageSwitcher />
          <Link to="/login" className="text-sm md:text-base font-medium text-[#64748B] hover:text-[#0F172A] transition-colors hidden sm:block">
            {t('landing.login')}
          </Link>
          <Link to="/setup" className="text-sm md:text-base font-medium text-[#64748B] hover:text-[#0F172A] transition-colors">
            {t('landing.setupGuide')}
          </Link>
        </div>
      </nav>

      {/* Main Carousel Area */}
      <main className="flex-1 flex flex-col items-center justify-center relative z-10 px-6 pt-2 pb-40 max-w-3xl mx-auto w-full text-center">

        <div className="min-h-[260px] flex flex-col items-center justify-center w-full transition-opacity duration-500">
          <h1 className="text-[2.75rem] md:text-6xl font-extrabold text-[#1E293B] tracking-tight leading-[1.15] mb-6">
            {slide.title1 && <>{slide.title1} <br className="hidden md:block" /></>}
            {slide.title2 && <>{slide.title2} <br className="hidden md:block" /></>}
            {slide.title3 && <>{slide.title3} </>}
            <span className="text-[#F97316]">{slide.highlight}</span>
            {slide.title4 && <><br className="hidden md:block" /> <span className="text-[#F97316]">{slide.title4}</span></>}
          </h1>

          <p className="text-lg md:text-xl text-[#64748B] max-w-lg mb-10 leading-relaxed font-medium">
            {slide.desc}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto relative z-20">
          <Link to="/role-selection?intent=customer" className="w-full sm:w-auto group">
            <button className="w-full sm:w-56 h-14 md:h-16 px-6 rounded-2xl bg-[#F97316] hover:bg-[#EA580C] text-white font-semibold text-base md:text-lg flex items-center justify-center shadow-xl shadow-orange-500/25 transition-all group-hover:-translate-y-0.5">
              <slide.icon1 className="mr-2 h-5 w-5" />
              {slide.btn1}
            </button>
          </Link>
          <Link to="/role-selection?intent=donor" className="w-full sm:w-auto group">
            <button className="w-full sm:w-56 h-14 md:h-16 px-6 rounded-2xl bg-white border border-[#E2E8F0] text-[#334155] font-semibold text-base md:text-lg flex items-center justify-center shadow-lg shadow-slate-200/50 hover:bg-gray-50 transition-all group-hover:-translate-y-0.5">
              <slide.icon2 className="mr-2 h-5 w-5 text-[#F59E0B]" />
              {slide.btn2}
            </button>
          </Link>
        </div>

        {/* Carousel Dots */}
        <div className="flex gap-2.5 mt-16">
          {slides.map((s, i) => (
            <button
              key={s.id}
              onClick={() => setCurrentSlide(i)}
              className={`h-2 rounded-full transition-all duration-500 ease-in-out ${currentSlide === i ? 'w-8 bg-[#F97316]' : 'w-2 bg-[#CBD5E1] hover:bg-[#94A3B8]'}`}
              aria-label={`Go to slide ${i + 1}`}
            />
          ))}
        </div>

      </main>

      {/* Decorative Bottom Illustration Area */}
      <div className="absolute bottom-0 left-0 w-full h-[35vh] overflow-hidden pointer-events-none z-0">

        {/* Sky gradient */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#FFF7ED]/80 via-[#FFF1F2]/40 to-transparent" />

        {/* Animated Icons (Map pins/badges) floating */}
        <div className={`absolute transition-all duration-1000 ease-in-out ${currentSlide === 0 ? 'bottom-20 left-[15%] opacity-100 scale-100' : 'bottom-10 left-[5%] opacity-0 scale-75'}`}>
          <div className="bg-white p-3 md:p-4 rounded-full shadow-xl animate-[bounce_3s_infinite]">
            <MapPin className="h-6 w-6 text-[#F97316]" />
          </div>
        </div>

        <div className={`absolute transition-all duration-1000 ease-in-out ${currentSlide === 1 ? 'bottom-32 right-[20%] opacity-100 scale-100' : 'bottom-16 right-[10%] opacity-0 scale-75'}`}>
          <div className="bg-white p-3 md:p-4 rounded-full shadow-xl animate-[bounce_4s_infinite]">
            <ShieldCheck className="h-6 w-6 text-[#10B981]" />
          </div>
        </div>

        <div className={`absolute transition-all duration-1000 ease-in-out ${currentSlide === 2 ? 'bottom-24 left-[75%] opacity-100 scale-100' : 'bottom-12 left-[85%] opacity-0 scale-75'}`}>
          <div className="bg-white p-3 md:p-4 rounded-full shadow-xl animate-[bounce_3.5s_infinite]">
            <Award className="h-6 w-6 text-[#F59E0B]" />
          </div>
        </div>

        {/* Mock Cityscape/Road elements matching the airy vector style */}
        <div className="absolute bottom-0 left-[5%] w-[40%] h-[40%] bg-gradient-to-tr from-[#FFEDD5]/80 to-[#FFF7ED]/40 rounded-t-[100px] border-t border-r border-[#FED7AA]/30" />
        <div className="absolute bottom-0 right-[5%] w-[50%] h-[30%] bg-gradient-to-tl from-[#FFE4E6]/80 to-[#FFF1F2]/40 rounded-t-[120px] border-t border-l border-[#FECDD3]/30" />
        <div className="absolute bottom-0 left-[35%] w-[30%] h-[20%] bg-white/60 rounded-t-full shadow-[0_-10px_40px_rgba(0,0,0,0.02)] backdrop-blur-sm border-t border-[#F8FAFC]" />
      </div>
    </div>
  );
}