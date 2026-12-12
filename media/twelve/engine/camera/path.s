// Integer sample index -> four packed vectors. The first move is relative
// to the strike. All subsequent dolly marks are absolute on the edit clock.
.text
.p2align 2
.globl _scene
_scene:
    mov w2, #48000
    scvtf s0,w0
    scvtf s1,w2
    fdiv s0,s0,s1
    str s0,[x1,#8]
    adrp x3, marks@PAGE
    add x3,x3,marks@PAGEOFF
    mov w4,#800
    sdiv w5,w0,w4
    cmp w5,#300
    b.ge 1f
    mov w6,#(BEVEL & 65535)
    movk w6,#(BEVEL >> 16),lsl #16
    sub w5,w0,w6
    sdiv w5,w5,w4
    add w5,w5,#192
1:  ldr w6,[x3,#68]
    cmp w5,w6
    b.lt 2f
    add x3,x3,#68
    b 1b
2:  ldr w7,[x3],#4
    sub w5,w5,w7
    sub w6,w6,w7
    scvtf s0,w5
    scvtf s1,w6
    fdiv s0,s0,s1
    // cubic Hermite, zero velocity at a locked composition
    fmov s1,#3.0
    fsub s1,s1,s0
    fsub s1,s1,s0
    fmul s0,s0,s0
    fmul s0,s0,s1
    dup v0.4s,v0.s[0]
    add x4,x3,#68
    add x5,x1,#16
    mov w6,#4
3:  ldr q1,[x3],#16
    ldr q2,[x4],#16
    fsub v2.4s,v2.4s,v1.4s
    fmla v1.4s,v2.4s,v0.4s
    str q1,[x5],#16
    subs w6,w6,#1
    b.ne 3b
    adrp x3,assembly@PAGE
    add x3,x3,assembly@PAGEOFF
    ldp q1,q2,[x3]
    ldp q3,q4,[x3,#32]
    // Displace timing alone. Preserve its original socket and incident edges.
    ldr q5,[x3,#64]
    ldr s6,[x1,#48]
    fmla v1.4s,v5.4s,v6.s[0]
    stp q1,q2,[x5]
    stp q3,q4,[x5,#32]
    ret
// Cut list is encoded in sample frames, independent of GPU throughput.
// Each pair stores the inclusive in point and the source plate index.
.globl _edits
_edits:
    adrp x1,cutlist@PAGE
    add x1,x1,cutlist@PAGEOFF
4:  ldr w2,[x1,#8]
    cmp w0,w2
    b.lt 5f
    add x1,x1,#8
    b 4b
5:  ldr w0,[x1,#4]
    ret
.const
cutlist:
    .long 0,1, 72*800,2, 144*800,0, 960*800,2, 1026*800,3, 1140*800,0
    .long 1524*800,4, 1770*800,5, 1812*800,6, 1920*800,0
    .long 2160*800,7, 2280*800,8, 2400*800,6, 2520*800,0
    .long 2616*800,1, 2688*800,9, 0x7fffffff,0
.p2align 4
assembly:
    .float 0,1.55,1.35,0, 2.6,1.8,-0.4,1, -2.1,2.32,-1.8,2, .7,2.65,-4,3
    .float 0,.26,1.65,0
// eye and focal length, look-at and lens radius, pull/turn/flare/body,
// hand, alignment, edge separation and exposure
.macro mark
.long $0
.float $1,$2,$3,$4
.float $5,$6,$7,$8
.float 0,0,0,0
.float 0,0,0,1
.endm
marks:
mark 0,0,3,10,1,0,1.7,0,.01
mark 102,0,3,10,1,0,1.7,0,.01
.long 166
.float -.64,2.07,4.18,1.16, 0,1.88,3,.018, 1,.28,0,0, 1,0,0,1
.long 191
.float -.44,2.04,3.78,1.1, 0,1.88,3,.013, 1,.66,0,0, 1,0,0,1
.long 192
.float -.425,2.04,3.77,1.1, 0,1.88,3,.013, 1,.68,1,0, 1,0,0,1
.long 205
.float -.16,2.03,3.72,1.1, 0,1.88,3,.013, 1,.82,0,0, 1,0,0,1
.long 299
.float .55,2.08,3.39,1.2, 0,1.98,2.93,.018, 1,1.23,0,0, 0,0,0,1
.long 300
.float .5,2.2,3.2,1.15, 0,2.45,-1,.012, 1,1.23,0,0, 0,0,0,1
.long 599
.float 3.8,2.38,.1,1.05, -.2,2.18,-1.3,.009, 1,1.23,0,0, 0,0,0,1
.long 600
.float 2.8,2.18,-6.5,1, 0,1.9,2,.008, 1,1.23,0,1, 1,0,0,1
.long 960
.float -1.35,2.37,-8.2,1.08, -.3,1.85,1.12,.012, 1,1.23,0,1, 1,0,0,1
.long 1080
.float -1.35,2.37,-8.2,1.08, -.3,1.85,1.12,.012, 1,1.23,0,1, 1,0,0,1
.long 1081
.float -3,2.5,4.7,1.12, 0,1.85,2,.012, 1,1.23,0,0, 1,0,0,1
.long 1319
.float 1,2.9,5.8,1.08, 0,2.1,.9,.012, 1,2.46,0,0, 1,0,0,1
.long 1320
.float 5.8,2.35,4.9,1.12, 0,2,0,.01, 1,2.46,0,0, 0,1,0,1
.long 1512
.float 0,2.1,7,1.1, 0,2.1,0,.004, 1,2.46,0,0, 0,1,0,1
.long 1919
.float 0,2.1,7,1.1, 0,2.1,0,.004, 1,2.46,0,0, 0,1,0,1
.long 1920
.float -.64,2.07,4.18,1.16, 0,1.88,3,.018, 1,.28,0,0, 1,0,0,1
.long 2009
.float -.44,2.04,3.78,1.1, 0,1.88,3,.013, 1,.66,0,0, 1,0,0,1
.long 2010
.float -.425,2.04,3.77,1.1, 0,1.88,3,.013, 1,.68,1,0, 1,0,0,1
.long 2024
.float -.425,2.04,3.77,1.1, 0,1.88,3,.013, 1,.68,0,0, 1,0,0,1
.long 2400
.float -.425,2.04,3.77,1.1, 0,1.88,3,.013, 1,.68,0,0, 1,0,0,1
.long 2520
.float .46,2.31,5.5,1.08, 0,1.8,2.7,.016, 1,1.3,0,0, 1,0,0,1
mark 2650,0,4,8,1,0,1.85,0,.008
mark 3000,0,4,8,1,0,1.85,0,.008
