import React from 'react';

const HEX = { clipPath: 'polygon(25% 0, 75% 0, 100% 50%, 75% 100%, 25% 100%, 0 50%)' };

/** Dark title band at the top of every admin page. */
export default function PageBanner({ Icon, title, detail, children }) {
  return (
    <header className="enter relative isolate mb-6 overflow-hidden rounded-3xl bg-primary-950 p-6 text-white shadow-lift sm:p-8">
      {[['-right-10 -top-24 h-72 w-[20.5rem] bg-primary-600/40'], ['right-52 top-10 h-40 w-[11.4rem] bg-primary-600/25'], ['-right-20 top-24 h-52 w-[14.8rem] bg-sun-400/15']].map(([c]) => <span key={c} aria-hidden="true" className={`absolute -z-10 ${c}`} style={HEX} />)}
      <div className="flex flex-wrap items-center gap-4 sm:gap-5">
        <span className="grid h-16 w-[4.6rem] shrink-0 place-items-center bg-sun-400 text-primary-950" style={HEX}><Icon className="h-7 w-7" /></span>
        <div className="min-w-0 flex-1 sm:min-w-[16rem]"><h1 className="break-words text-[1.6rem] font-bold leading-tight text-white min-[380px]:text-3xl sm:text-4xl">{title}</h1>{detail && <p className="mt-1 text-primary-100">{detail}</p>}</div>
        {children && <div className="grid w-full grid-cols-2 gap-2.5 max-sm:[&>*:only-child]:col-span-2 max-sm:[&>*]:whitespace-normal max-sm:[&>*]:px-2.5 max-sm:[&>*]:leading-tight sm:flex sm:w-auto sm:flex-wrap">{children}</div>}
      </div>
    </header>
  );
}
