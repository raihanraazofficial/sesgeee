import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowRight, ChevronLeft, ChevronRight, GraduationCap, Pause, Play, ShieldCheck, Zap } from 'lucide-react';
import { useCollection } from '@/contexts/DataContext';
import { useScene } from '@/components/three/view';
import Hexagons, { HexBand } from '@/components/Hexagons';
import { OBJECTIVES } from '@/data/defaults';
import HomeNews from '@/components/HomeNews';
import { HeroButton, HeroTitle } from '@/components/HeroTitle';
import PublicationList, { newestPublication } from '@/components/PublicationList';
import { CardContainer, CardItem } from '@/components/ui/3d-card';
import { areaUrl, byOrder, findArea } from '@/lib/utils';
import { Img, Reveal } from '@/components/common';
import usePageTitle from '@/lib/usePageTitle';

const HEX = { clipPath: 'polygon(25% 0, 75% 0, 100% 50%, 75% 100%, 25% 100%, 0 50%)' };
// One objective after another: its line is drawn, then the hexagon and the words arrive. `i` is its place in the list.
const NEXT = 0.32, SMOOTH = [0.2, 0.7, 0.2, 1];
const OBJECTIVE = {
  line: { before: { scaleX: 0 }, shown: (i) => ({ scaleX: 1, transition: { duration: 0.6, ease: SMOOTH, delay: i * NEXT } }) },
  mark: { before: { opacity: 0, scale: 0, rotate: -120 }, shown: (i) => ({ opacity: 1, scale: 1, rotate: 0, transition: { type: 'spring', stiffness: 260, damping: 15, delay: i * NEXT + 0.12 } }) },
  text: { before: { opacity: 0, x: 34 }, shown: (i) => ({ opacity: 1, x: 0, transition: { duration: 0.5, ease: SMOOTH, delay: i * NEXT + 0.16 } }) },
};
const ABOUT = [
  [Zap, 'What we work on', 'Our work spans across renewable energy integration, energy storage solutions, power system optimization, and AI-driven approaches for smart energy management.'],
  [ShieldCheck, 'What we explore', 'We also explore grid resilience, energy policy, and sustainable infrastructure to address the pressing challenges of energy transition and climate change.'],
  [GraduationCap, 'Who we empower', 'By fostering innovation, capacity building, and knowledge sharing, we strive to empower the next generation of researchers, engineers, and policymakers to shape the future of global energy systems.'],
];

/** Photos arranged around a turning drum. */
function Carousel() {
  const { items } = useCollection('homeSlides');
  const slides = [...items].sort(byOrder);
  const still = useReducedMotion();
  const [turn, setTurn] = useState(0);
  const [playing, setPlaying] = useState(true);
  const n = slides.length;
  const step = 360 / Math.max(n, 3);
  const depth = 50 / Math.tan(Math.PI / Math.max(n, 3)); // distance from the drum's axis, in photo widths
  const current = ((turn % n) + n) % n;
  const running = playing && !still;

  useEffect(() => {
    if (!running) return undefined;
    const timer = setInterval(() => setTurn((t) => t + 1), 5000);
    return () => clearInterval(timer);
  }, [running, turn]);

  // Unwrapped turn count keeps the drum moving one way; with 1-2 photos it steps back instead.
  const angle = n >= 3 ? turn * -step : current * -step;
  if (!n) return null;
  return (
    <div role="group" aria-roledescription="carousel" aria-label="Energy systems" className="min-w-0">
      <div className="relative mx-auto aspect-[4/3] w-[82%] [container-type:inline-size]" style={{ perspective: 1400 }}>
        <motion.div className="absolute inset-0" style={{ transformStyle: 'preserve-3d', z: `${-depth}cqw` }} animate={{ rotateY: angle }} transition={{ type: 'spring', stiffness: 55, damping: 15 }}>
          {slides.map((slide, i) => (
            <figure key={slide.id} aria-hidden={i !== current} className="absolute inset-0 overflow-hidden rounded-2xl bg-primary-900 [backface-visibility:hidden]" style={{ transform: `rotateY(${i * step}deg) translateZ(${depth}cqw)` }}>
              <img src={slide.image} alt={slide.title} loading="lazy" decoding="async" className="h-full w-full object-cover" />
              <figcaption className="absolute inset-x-0 bottom-0 bg-primary-950/80 px-5 py-3 text-primary-100">
                <strong className="block font-heading text-lg text-white">{slide.title}</strong>{slide.description}
              </figcaption>
            </figure>
          ))}
        </motion.div>
      </div>
      <div className="mt-5 flex items-center justify-center gap-2">
        <button className="icon-btn" aria-label="Previous photo" onClick={() => setTurn((t) => t - 1)}><ChevronLeft /></button>
        <button className="icon-btn" aria-label={playing ? 'Pause' : 'Play'} onClick={() => setPlaying(!playing)}>{playing ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}</button>
        <button className="icon-btn" aria-label="Next photo" onClick={() => setTurn((t) => t + 1)}><ChevronRight /></button>
      </div>
    </div>
  );
}

/** Photo fills the card; the text panel rises and the arrow lights up on hover. */
const AreaCard = ({ area, wide }) => (
  <CardContainer containerClassName="h-full" strength={wide ? 6 : 11}>
    <Link to={areaUrl(area)} className="group relative isolate flex h-[340px] flex-col justify-end overflow-hidden rounded-3xl bg-primary-950 shadow-card transition-shadow duration-300 hover:shadow-lift lg:h-[380px]">
      <Img src={area.image} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-110" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-primary-950 via-primary-950/70 to-primary-950/0" />
      <CardItem translateZ={48} className="p-6">
        <span className="mb-4 grid h-11 w-12 place-items-center bg-sun-400 text-primary-950 transition-transform duration-500 group-hover:rotate-[60deg]" style={{ clipPath: 'polygon(25% 0, 75% 0, 100% 50%, 75% 100%, 25% 100%, 0 50%)' }}><ArrowRight className="h-5 w-5 transition-transform duration-500 group-hover:-rotate-[60deg]" /></span>
        <h3 className={`font-bold leading-tight text-white ${wide ? 'text-2xl sm:text-3xl' : 'text-xl'}`}>{area.title}</h3>
        <p className={`mt-2 text-primary-100 ${wide ? 'max-w-md text-lg' : 'text-[0.95rem] leading-snug'}`}>{area.description}</p>
      </CardItem>
    </Link>
  </CardContainer>
);

function LatestPublications() {
  const { items } = useCollection('publications');
  if (!items.length) return null;
  return (
    <HexBand as="section" className="bg-primary-100"><div className="shell py-20">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4"><h2 className="text-3xl font-bold sm:text-4xl">Latest Publications</h2><Link to="/publications" className="btn-more group">All publications<ArrowRight className="h-5 w-5 transition-transform duration-300 group-hover:translate-x-1.5" /></Link></div>
      <PublicationList items={[...items].sort(newestPublication).slice(0, 4)} />
    </div></HexBand>
  );
}

export default function Home() {
  usePageTitle();
  const navigate = useNavigate();
  const { items: areas } = useCollection('researchAreas');
  useScene({ kind: 'grid', areas, onOpen: (id) => { const area = findArea(areas, id); if (area) navigate(areaUrl(area)); }, height: 'h-[820px] lg:h-[100svh] lg:min-h-[640px]' }, [areas]);
  const lead = [...areas].sort(byOrder);

  return (
    <>
      <section className="pointer-events-none relative h-[820px] lg:h-[100svh] lg:min-h-[640px]">
        <div className="pointer-events-none relative z-10 mx-auto max-w-[100rem] px-4 pt-32 sm:px-6 lg:flex lg:h-full lg:items-center lg:px-10 lg:pt-20 xl:px-16">
          <div className="lg:max-w-[42%]">
            <HeroTitle className="text-[2.5rem] font-extrabold leading-[1.03] text-white sm:text-6xl lg:text-[3.4rem] xl:text-[4.1rem]" />
            <div className="pointer-events-auto mt-8 flex w-fit flex-wrap gap-3 sm:gap-4">
              <HeroButton to="/research" delay={0.55} className="bg-sun-400 text-primary-950">Research Areas</HeroButton>
              <HeroButton to="/publications" delay={0.65} className="border border-white/40 bg-primary-950/40 text-white">Publications</HeroButton>
            </div>
          </div>
        </div>
      </section>

      <HexBand as="section" id="about"><div className="shell py-20 lg:py-24">
        <div className="grid items-center gap-12 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
          <Reveal>
            <h2 className="text-3xl font-bold sm:text-4xl">About Us</h2>
            <p className="mt-6 hyphens-auto font-heading text-xl sm:text-justify font-medium leading-[1.5] text-primary-950 sm:text-[1.65rem]">The <span className="font-bold text-primary-600">Sustainable Energy and Smart Grid (SESG) Research Group</span> is committed to advancing research and innovation in sustainable energy systems and intelligent grid technologies.</p>
            <p className="mt-6 hyphens-auto text-justify border-t border-gray-200 pt-6 text-lg leading-relaxed">Through interdisciplinary collaboration, cutting-edge tools, and real-world applications, SESG aims to develop cleaner, smarter, and more efficient energy systems that contribute to a sustainable future.</p>
            <Link to="/people" className="btn-primary group mt-8">Meet the team<ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" /></Link>
          </Reveal>
          <Carousel />
        </div>
        <ul className="mt-16 grid gap-6 lg:grid-cols-3">
          {ABOUT.map(([Icon, title, text], i) => (
            <li key={title}><Reveal className="h-full" delay={i * 0.09}>
              <CardContainer containerClassName="h-full" strength={7}>
                <div className="group relative isolate h-full overflow-hidden rounded-3xl bg-white p-7 shadow-card transition-shadow duration-300 hover:shadow-lift sm:p-8">
                  <span aria-hidden="true" className="absolute -right-14 -top-14 -z-10 aspect-[1.14] w-44 bg-primary-50 transition-transform duration-700 group-hover:scale-[1.35]" style={HEX} />
                  <CardItem translateZ={30}>
                    <span className="grid h-[3.6rem] w-[4.1rem] place-items-center bg-primary-950 text-sun-400" style={HEX}><Icon className="h-6 w-6" aria-hidden="true" /></span>
                    <h3 className="mt-6 text-xl font-bold">{title}</h3>
                    <p className="mt-2.5 hyphens-auto text-justify leading-relaxed text-gray-600">{text}</p>
                  </CardItem>
                </div>
              </CardContainer>
            </Reveal></li>
          ))}
        </ul>
      </div></HexBand>

      <section className="later relative isolate overflow-hidden bg-primary-950 py-20">
        <Hexagons behind />
        <div className="shell grid gap-10 lg:grid-cols-[1fr_2fr]">
          <h2 className="text-3xl font-bold text-white sm:text-4xl">Objectives</h2>
          <motion.ul className="grid gap-x-10 sm:grid-cols-2" initial="before" whileInView="shown" viewport={{ once: true, amount: 0.25 }}>
            {OBJECTIVES.map((text, i) => (
              <motion.li key={text} className="relative flex items-start gap-4 py-5 text-lg font-medium leading-snug text-white">
                <motion.span aria-hidden="true" custom={i} variants={OBJECTIVE.line} className="absolute inset-x-0 top-0 h-px origin-left bg-white/25" />
                <motion.span aria-hidden="true" custom={i} variants={OBJECTIVE.mark} className="mt-[0.3em] h-3.5 w-4 shrink-0 bg-sun-400" style={HEX} />
                <motion.span custom={i} variants={OBJECTIVE.text}>{text}</motion.span>
              </motion.li>
            ))}
          </motion.ul>
        </div>
      </section>

      <HexBand as="section" flip id="research" className="py-20">
        <div className="shell">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <h2 className="text-3xl font-bold sm:text-4xl">Research Areas</h2>
            <Link to="/research" className="btn-more group">Know More<ArrowRight className="h-5 w-5 transition-transform duration-300 group-hover:translate-x-1.5" /></Link>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {lead.map((area, i) => <Reveal key={area.id} delay={(i % 4) * 0.07} className={i === 0 ? 'sm:col-span-2' : ''}><AreaCard area={area} wide={i === 0} /></Reveal>)}
          </div>
        </div>
      </HexBand>

      <LatestPublications />
      <HomeNews />
    </>
  );
}
