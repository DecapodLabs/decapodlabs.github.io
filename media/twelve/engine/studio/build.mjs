import {camera} from '../camera/build.mjs';
import {note} from '../note/build.mjs';
import {execFileSync} from 'node:child_process';
import {join} from 'node:path';
const dir = process.argv[2];
const compile = (...args) => execFileSync('clang',args,{stdio:'inherit'});
for (const [source, define] of [camera,note])
  compile('-arch','arm64','-x','assembler-with-cpp',define,'-c',source,'-o',join(dir,source.split('/')[0]+'.o'));
compile('-arch','arm64','-O3','-fobjc-arc','-framework','Foundation','-framework','Metal','studio/main.m',
  join(dir,'camera.o'), join(dir,'note.o'),'-o',join(dir,'twelve'));
