// Offline additive synthesis. One record per voice, four coupled resonators
// per voice. Oscillator and decay coefficients are computed once per event.
.text
.p2align 2
.globl _music
_music:
    stp x29,x30,[sp,#-128]!
    mov x29,sp
    stp x19,x20,[sp,#16]
    stp x21,x22,[sp,#32]
    stp x23,x24,[sp,#48]
    mov x19,x0
    adrp x20,events@PAGE
    add x20,x20,events@PAGEOFF
next:
    ldp w21,w22,[x20]
    tbnz w21,#31,room
    adrp x23,voices@PAGE
    add x23,x23,voices@PAGEOFF
    add x23,x23,w22,uxtw #4
    add x23,x23,x22,lsl #5
    mov x24,#0
coeff:
    ldr s0,[x23,x24]
    ldr s1,[x20,#8]
    fmul s0,s0,s1
    mov w8,#48000
    scvtf s1,w8
    fdiv s0,s0,s1
    adrp x8,twopi@PAGE
    ldr s1,[x8,twopi@PAGEOFF]
    fmul s0,s0,s1
    str s0,[sp,#112]
    bl _sinf
    add x8,sp,#64
    str s0,[x8,x24]
    ldr s0,[sp,#112]
    bl _cosf
    add x8,sp,#80
    str s0,[x8,x24]
    add x8,x23,#32
    ldr s0,[x8,x24]
    mov w8,#48000
    scvtf s1,w8
    fdiv s0,s0,s1
    fneg s0,s0
    bl _expf
    add x8,sp,#96
    str s0,[x8,x24]
    add x24,x24,#4
    cmp x24,#16
    b.ne coeff
    ldp q0,q1,[sp,#64]
    ldr q2,[sp,#96]
    ldr q3,[x23,#16]
    movi v4.4s,#0
    ldur d5,[x20,#12]
    ldr w9,[x20,#20]
    mov w8,#(2304000 & 65535)
    movk w8,#(2304000 >> 16),lsl #16
    sub w8,w8,w21
    cmp w9,w8
    csel w9,w9,w8,lo
    add x10,x19,w21,uxtw #3
    ldr w11,[x20,#24]
    mov w12,#0
    scvtf s18,w11
    fmov s19,#1.0
    fdiv s18,s19,s18
    fmov s20,#0.0
    mov w13,#960
    scvtf s21,w13
    fdiv s21,s19,s21
sample:
    fmul v6.4s,v4.4s,v1.4s
    fmla v6.4s,v3.4s,v0.4s
    fmul v3.4s,v3.4s,v1.4s
    fmls v3.4s,v4.4s,v0.4s
    fmul v3.4s,v3.4s,v2.4s
    fmul v4.4s,v6.4s,v2.4s
    faddp v6.4s,v4.4s,v4.4s
    faddp s6,v6.2s
    fadd s20,s20,s18
    fmin s20,s20,s19
    scvtf s22,w9
    fmul s22,s22,s21
    fmin s22,s22,s20
    fmul s6,s6,s22
    ldr d7,[x10]
    fmla v7.2s,v5.2s,v6.s[0]
    str d7,[x10],#8
    subs w9,w9,#1
    b.ne sample
    add x20,x20,#28
    b next
room:
    // Two cross-coupled, damped stereo feedback delays.
    mov w8,#(2304000 & 65535)
    movk w8,#(2304000 >> 16),lsl #16
    mov x9,#14224
    mov x10,#7720
    fmov v0.2s,#0.25
    fmov v1.2s,#0.5
    movi v2.2s,#0
    movi v3.2s,#0
    mov x11,#14224
    add x12,x19,x11,lsl #3
reverb:
    sub x13,x12,x9,lsl #3
    sub x14,x12,x10,lsl #3
    ldr d4,[x13]
    ldr d5,[x14]
    rev64 v4.2s,v4.2s
    fadd v2.2s,v2.2s,v4.2s
    fmul v2.2s,v2.2s,v1.2s
    fadd v3.2s,v3.2s,v5.2s
    fmul v3.2s,v3.2s,v1.2s
    ldr d6,[x12]
    // Dry comparison window. Preserve the pulse across both takes.
    mov w15,#48000
    udiv w16,w11,w15
    cmp w16,#36
    b.lo wet
    cmp w16,#40
    b.lo store
wet:
    fmla v6.2s,v2.2s,v0.2s
    fmla v6.2s,v3.2s,v0.2s
store:
    str d6,[x12],#8
    add x11,x11,#1
    cmp w11,w8
    b.lo reverb
    // Stereo soft knee and a final half-second release.
    mov w8,#(2304000 & 65535)
    movk w8,#(2304000 >> 16),lsl #16
    mov w9,#24000
    scvtf s0,w9
    fmov s1,#1.0
    fdiv s0,s1,s0
    fmov v2.2s,#2.25
    fmov v3.2s,#1.0
    fmov v4.2s,#1.5
master:
    ldr d5,[x19]
    fmul v5.2s,v5.2s,v2.2s
    fmul v6.2s,v5.2s,v5.2s
    fmul v6.2s,v6.2s,v4.2s
    fadd v6.2s,v6.2s,v3.2s
    fsqrt v6.2s,v6.2s
    fdiv v5.2s,v5.2s,v6.2s
    scvtf s7,w8
    fmul s7,s7,s0
    fmin s7,s7,s1
    fmul v5.2s,v5.2s,v7.s[0]
    str d5,[x19],#8
    subs w8,w8,#1
    b.ne master
    ldp x19,x20,[sp,#16]
    ldp x21,x22,[sp,#32]
    ldp x23,x24,[sp,#48]
    ldp x29,x30,[sp],#128
    ret
.const
.p2align 4
twopi: .float 6.283185307
voices:
// glass, felt, air, bass, kick, tick, wire
.float 1,2.013,3.917,6.27, 1,.42,.33,.25, 1.45,2.7,5.8,18
.float 1,2,3.005,5, 1,.33,.12,.045, 2.2,4,5,8
.float 1,.997,2.004,3.002, .57,.5,.23,.08, .48,.52,.61,.9
.float 1,2,3,4, 1,.52,.18,.08, 4,6,8,9
.float 1,1.39,2.64,6.12, 1,.42,.48,.24, 11,26,66,180
.float 1,1.45,2.3,2.91, .38,.3,.22,.15, 88,115,160,201
.float 1,1.003,1.498,4.01, .65,.46,.38,.04, .97,1.08,1.26,3
.macro event
.long $0,$1
.float $2,$3,$4
.long $5,$6
.endm
.macro bell
event ($0*6000),0,$1,$2,$3,145000,3
.endm
.macro key
event ($0*6000),1,$1,$2,$3,77000,40
.endm
.macro bed
event ($0*96000),2,$1,.072,.036,268000,38400
event ($0*96000),2,$2,.039,.065,268000,33000
event ($0*96000),6,$3,.033,.038,224000,47000
.endm
.macro groove
event ($0*96000),4,52,.39,.39,18200,44
event ($0*96000+36000),3,$1,.24,.24,17900,250
event ($0*96000+48000),4,52,.34,.34,18300,44
event ($0*96000+66000),3,$2,.194,.194,15800,170
event ($0*96000+84000),3,$1,.154,.154,11400,140
event ($0*96000+12000),5,3296,.067,.044,3200,16
event ($0*96000+24000),5,1811,.074,.082,5800,12
event ($0*96000+42000),5,4186,.032,.045,2400,16
event ($0*96000+60000),5,3296,.049,.037,2800,16
event ($0*96000+72000),5,1811,.081,.074,5800,12
.endm
events:
bed 0,146.83,220,329.63
event 31277,5,2400,.065,.03,3000,10
event 53634,5,3400,.028,.054,3000,10
event 84630,5,2800,.06,.04,3000,10
event STRIKE,0,587.33,.29,.29,169000,1
bed 2,110,220,293.66
key 38,440,.095,.14
key 46,659.25,.123,.084
event 309515,5,2390,.068,.034,3400,10
event 335780,5,3420,.034,.062,3400,10
event 353335,5,2680,.062,.029,3400,10
bed 4,98,196,293.66
key 66,293.66,.113,.082
key 71,440,.082,.136
key 76,659.25,.092,.065
groove 5,73.42,110
bed 5,146.83,220,329.63
bell 80,293.66,.146,.173
groove 6,65.41,98
key 91,440,.11,.08
key 94,659.25,.082,.106
bed 7,130.81,196,293.66
groove 7,49,98
key 114,783.99,.082,.103
key 121,659.25,.097,.062
bed 8,110,164.81,220
key 128,293.66,.14,.055
key 134,440,.044,.128
key 144,329.63,.136,.064
key 150,493.88,.044,.114
bed 10,98,146.83,220
groove 10,49,73.42
groove 11,55,82.41
key 176,293.66,.135,.05
key 179,440,.044,.131
key 182,659.25,.14,.06
key 185,440,.053,.114
groove 12,73.42,110
bed 12,146.83,220,329.63
key 192,293.66,.112,.072
key 194,440,.081,.106
key 196,659.25,.127,.093
key 198,880,.08,.099
bell 202,587.33,.151,.151
bed 13,130.81,196,293.66
groove 13,65.41,98
groove 14,55,110
key 226,440,.14,.076
key 232,659.25,.09,.12
bed 15,110,164.81,293.66
key 242,220,.134,.12
bell 272,587.33,.2,.2
// Original opening is edited from the first take at 36s. Final follows at 38s.
.macro beat
event ($0*24000),4,61,.165,.165,12000,44
.endm
beat 72
beat 73
beat 74
beat 75
beat 76
beat 77
beat 78
beat 79
event (36*48000+48000),0,587.33,.29,.29,48000,1
event (38*48000+STRIKE-96000),0,587.33,.29,.29,38000,1
bed 20,87.31,174.61,261.63
groove 20,43.65,87.31
bell 320,698.46,.181,.16
key 326,659.25,.098,.126
key 332,440,.113,.092
bed 21,98,196,293.66
groove 21,49,98
bed 22,146.83,220,349.23
event 2112000,3,73.42,.26,.26,64000,64
bell 352,587.33,.2,.2
key 356,440,.082,.111
.long -1,0
