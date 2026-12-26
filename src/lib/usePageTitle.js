import { useEffect } from 'react';

const SITE = 'SESG Research, BRAC University';

export default function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | ${SITE}` : 'SESG Research - Sustainable Energy & Smart Grid Research';
  }, [title]);
}
