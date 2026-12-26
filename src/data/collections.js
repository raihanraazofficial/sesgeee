import { GALLERY, HOME_SLIDES, RESEARCH_AREAS, STARTER_NOTES } from './defaults';

const COLLECTIONS = { researchAreas: 'research_areas', photoGallery: 'photo_gallery', homeSlides: 'home_slides' };
export const nameOf = (type) => COLLECTIONS[type] || type;

/** Shown until an admin first edits that part of the site. */
export const BUILT_IN = { notes: STARTER_NOTES, researchAreas: RESEARCH_AREAS, photoGallery: GALLERY, homeSlides: HOME_SLIDES };
