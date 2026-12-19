// Turne ilerlemesinin kalıcı kaydı (localStorage)
import { load, save } from '../storage.js';
import { sanitize } from './progress.js';

const KEY = 'tour:v1';
export const loadProgress = () => sanitize(load(KEY, null));
export const saveProgress = (p) => save(KEY, p);
