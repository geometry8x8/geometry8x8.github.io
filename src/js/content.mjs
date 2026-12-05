// Public editorial data adapter. The data source can later be replaced by a CMS API.
const response=await fetch(new URL('../data/content.json',import.meta.url));
if(!response.ok)throw new Error('Editorial content unavailable: '+response.status);
const {schemaVersion,texts,modes,formats,photos:photoPaths,seo,updates=[]}=await response.json();
const photos=photoPaths.map(p=>new URL('../'+p.replace(/^\.\//,''),import.meta.url).href);
if(schemaVersion!==1||!Array.isArray(texts)||!Array.isArray(formats)||!Array.isArray(photos)||!modes?.a)throw new Error('Unsupported editorial content');
export {texts,modes,formats,photos,seo,updates};
