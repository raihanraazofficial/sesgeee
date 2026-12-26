import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { HexBand } from '@/components/Hexagons';
import { useCollection } from '@/contexts/DataContext';
import { CardContainer, CardItem } from '@/components/ui/3d-card';
import { areaUrl, byOrder, cn } from '@/lib/utils';
import { Img, PageHeader, Reveal } from '@/components/common';

const HEX = { clipPath: 'polygon(25% 0, 75% 0, 100% 50%, 75% 100%, 25% 100%, 0 50%)' };

/** A wide photo with a dark panel over its edge. Every second one is mirrored. */
const Area = ({ area, flip, eager }) => (
  <CardContainer strength={3}>
    <Link to={areaUrl(area)} className="group grid items-center lg:grid-cols-12" style={{ transformStyle: 'preserve-3d' }}>
      <div className={cn('aspect-[3/2] overflow-hidden rounded-3xl bg-primary-100 shadow-card transition-shadow duration-300 group-hover:shadow-lift lg:col-span-7 lg:row-start-1', flip ? 'lg:col-start-6' : 'lg:col-start-1')}>
        <Img size={1200} src={area.image} alt="" loading={eager ? 'eager' : 'lazy'} className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
      </div>
      <CardItem translateZ={36} className={cn('relative z-10 mx-3 -mt-14 sm:mx-8 lg:col-span-6 lg:row-start-1 lg:mx-0 lg:mt-0', flip ? 'lg:col-start-1' : 'lg:col-start-7')}>
        <div className="relative isolate overflow-hidden rounded-3xl bg-primary-950 p-6 shadow-lift sm:p-9">
          <span aria-hidden="true" className={cn('absolute -top-16 -z-10 aspect-[1.14] w-52 bg-primary-600/40 transition-transform duration-700 group-hover:scale-125', flip ? '-left-16' : '-right-16')} style={HEX} />
          <h2 className="text-2xl font-bold leading-tight text-white sm:text-3xl">{area.title}</h2>
          <p className="mt-3 leading-relaxed text-primary-100 sm:text-lg">{area.detailed_description || area.description}</p>
          {area.key_applications?.length > 0 && (
            <ul className="mt-5 grid gap-x-6 gap-y-2.5 border-t border-white/15 pt-5 sm:grid-cols-2">
              {area.key_applications.slice(0, 4).map((t) => <li key={t} className="flex gap-2.5 text-sm font-medium leading-snug text-white"><span aria-hidden="true" className="mt-1 h-2.5 w-[0.72rem] shrink-0 bg-sun-400" style={HEX} />{t}</li>)}
            </ul>
          )}
          <span className="mt-7 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-sun-400 px-5 text-sm font-semibold text-primary-950 transition-colors group-hover:bg-sun-300">Learn More<ArrowRight className="h-5 w-5 transition-transform duration-300 group-hover:translate-x-1.5" /></span>
        </div>
      </CardItem>
    </Link>
  </CardContainer>
);

export default function ResearchAreas() {
  const { items: areas } = useCollection('researchAreas');
  return (
    <>
      <PageHeader title="Research Areas" model="research" />
      <HexBand><section className="shell space-y-14 overflow-x-clip py-16 lg:space-y-20 lg:py-20">
        {[...areas].sort(byOrder).map((area, i) => <Reveal key={area.id}><Area area={area} flip={i % 2 === 1} eager={i === 0} /></Reveal>)}
      </section></HexBand>
    </>
  );
}
