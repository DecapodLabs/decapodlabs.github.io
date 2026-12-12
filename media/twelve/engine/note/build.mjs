import {strike, samplesPerFrame} from '../timing/cue.mjs';
export const note = ['note/score.s', '-DSTRIKE=' + strike * samplesPerFrame];
