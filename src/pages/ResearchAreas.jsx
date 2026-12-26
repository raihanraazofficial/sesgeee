import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useCollection } from '@/contexts/DataContext';
import { CardContainer, CardItem } from '@/components/ui/3d-card';
import { areaUrl, byOrder } from '@/lib/utils';
import { Img, PageHeader, Reveal } from '@/components/common';

export default function ResearchAreas() {
  const { items: areas } = useCollection('researchAreas');
  return (
    <>
      <PageHeader title="Research Areas" model="research" />
      <section className="shell space-y-8 py-16">
        {[...areas].sort(byOrder).map((area) => (
          <Reveal key={area.id}>
            <CardContainer strength={3}>
              <Link to={areaUrl(area)} className="card group grid overflow-hidden transition-shadow hover:shadow-lift lg:grid-cols-5">
                <div className="h-60 overflow-hidden bg-primary-100 lg:col-span-2 lg:h-72"><Img src={area.image} alt="" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" /></div>
                <CardItem translateZ={26} className="flex flex-col p-6 lg:col-span-3 lg:p-9">
                  <h2 className="text-2xl font-bold group-hover:text-primary-600 lg:text-3xl">{area.title}</h2>
                  <p className="mt-3 text-lg leading-relaxed text-gray-600">{area.detailed_description || area.description}</p>
                  <span className="mt-auto inline-flex items-center gap-2 pt-6 font-semibold text-primary-600">Learn More<ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" /></span>
                </CardItem>
              </Link>
            </CardContainer>
          </Reveal>
        ))}
      </section>
    </>
  );
}
