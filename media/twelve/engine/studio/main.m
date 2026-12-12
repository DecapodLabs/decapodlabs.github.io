#import <Foundation/Foundation.h>
#import <Metal/Metal.h>
#include <stdio.h>
#include <stdlib.h>
#include <assert.h>
typedef struct { int width,height; float t, aperture; float eye[4],target[4],actor[4],light[4],nodes[4][4]; } Shot;
extern void scene(int,Shot *);
extern int edits(int);
extern void music(float *);
#define COUNT (48000*48)

int main(int argc,char**argv) { @autoreleasepool {
    if(argc==2 && !strcmp(argv[1],"clock")){
        Shot s={0};
        for(int i=0;i<2880;i++){
            scene(i*800,&s);
            printf("%d,%d,%d,%.6f,%.6f,%.6f,%.6f\n",i,i*800,edits(i*800),s.eye[0],s.eye[1],s.eye[2],s.actor[2]);
        }
        return 0;
    }
    if(argc==2 && !strcmp(argv[1],"music")){
        float *pcm=calloc(COUNT,2*sizeof(float));
        music(pcm);
        return fwrite(pcm,8,COUNT,stdout)!=COUNT;
    }
    if(argc!=6) {fprintf(stderr,"width first-frame count stride samples\n");return 1;}
    Shot s={atoi(argv[1]),atoi(argv[1])*9/16,0,0};
    int first=atoi(argv[2]), count=atoi(argv[3]), step=atoi(argv[4]), n=atoi(argv[5]);
    __auto_type dev=MTLCreateSystemDefaultDevice();assert(dev);
    __auto_type queue=[dev newCommandQueue];
    NSError *err=nil;
    __auto_type source=[NSString stringWithContentsOfFile:@"studio/room.metal" encoding:NSUTF8StringEncoding error:&err];
    __auto_type lib=[dev newLibraryWithSource:source options:nil error:&err];
    if(!lib){NSLog(@"%@",err);return 2;}
    __auto_type trace=[dev newComputePipelineStateWithFunction:[lib newFunctionWithName:@"trace"] error:&err];
    __auto_type finish=[dev newComputePipelineStateWithFunction:[lib newFunctionWithName:@"finish"] error:&err];
    assert(trace && finish);
    size_t pixels=s.width*s.height;
    __auto_type hdr=[dev newBufferWithLength:pixels*16 options:MTLResourceStorageModePrivate];
    __auto_type rgb=[dev newBufferWithLength:pixels*4 options:MTLResourceStorageModeShared];
    for(int i=0;i<count;i++) @autoreleasepool {
        int frame=first+i*step;
        __auto_type cmd=[queue commandBuffer];
        for(int j=0;j<=n;j++){
            scene(frame*800,&s);
            s.aperture=j;
            __auto_type e=[cmd computeCommandEncoder];
            [e setComputePipelineState:j<n?trace:finish];
            [e setBytes:&s length:sizeof(s) atIndex:0];
            [e setBuffer:hdr offset:0 atIndex:1];
            [e setBuffer:rgb offset:0 atIndex:2];
            [e dispatchThreads:MTLSizeMake(s.width,s.height,1) threadsPerThreadgroup:MTLSizeMake(16,8,1)];
            [e endEncoding];
        }
        [cmd commit];[cmd waitUntilCompleted];
        if(cmd.error){NSLog(@"%@",cmd.error);return 3;}
        if(fwrite(rgb.contents,4,pixels,stdout)!=pixels)return 4;
        if(i%48==0)fprintf(stderr,"frame %d\n",frame);
    }
}}
