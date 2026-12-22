import {importBrowserArchive} from './import-browser.mjs';
import {cityLookup} from './import-core.mjs';

const place = cityLookup(__CITY_DATA__);

self.onmessage = async ({data: file}) => {
  try {
    const data = await importBrowserArchive(file, place, progress => self.postMessage({progress}));
    self.postMessage({data});
  } catch (error) {
    self.postMessage({error: error.message});
  }
};
