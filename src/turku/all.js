// Bütün bölgelerin türkü verisi tek yerde. Yeni bölge dosyası eklenince buraya da eklenir.
import { TURKU_DATA } from '../turkuData.js';
import { DOGU_DATA } from './dogu.js';
import { GUNEYDOGU_DATA } from './guneydogu.js';
import { IC_DATA } from './ic.js';
import { KARADENIZ_DATA } from './karadeniz.js';
import { EGE_DATA } from './ege.js';
import { AKDENIZ_DATA } from './akdeniz.js';
import { MARMARA_DATA } from './marmara.js';
import { EKSIK_DATA } from './eksik.js';

export const ALL_TURKU = {
  ...TURKU_DATA,
  ...DOGU_DATA,
  ...GUNEYDOGU_DATA,
  ...IC_DATA,
  ...KARADENIZ_DATA,
  ...EGE_DATA,
  ...AKDENIZ_DATA,
  ...MARMARA_DATA,
  ...EKSIK_DATA,
};
