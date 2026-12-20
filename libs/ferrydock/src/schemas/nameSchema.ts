import { z } from 'zod';
import { constants } from '../constants';

export const nameSchema = z.string().regex(constants.NAME_PATTERN, 'Use letters, digits, ".", "_" and "-", starting with a letter or digit.');
