// Ilumina os cenários: segue a luz do sol, do céu e das lâmpadas com três rebatidas
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#include <omp.h>
typedef struct{float c[3],s[3],cr,sr,al[3],em[3];int t,nohit;float R;}P; // t 0 caixa, 1 cilindro y, 2 cilindro x, 3 cilindro z
static P*p;static int n,nl,*lt;static float*la,sun[3],sd[3],sky[3],skb[3],LT;
typedef unsigned long long u64;static inline float rf(u64*s){*s^=*s<<13;*s^=*s>>7;*s^=*s<<17;return (float)((*s>>40)*(1.0/16777216.0));}
static inline int hitP(const P*q,const float*o,const float*d,float*tm,float*N){
 float x=o[0]-q->c[0],y=o[1]-q->c[1],z=o[2]-q->c[2],b2=x*x+y*y+z*z,bd=x*d[0]+y*d[1]+z*d[2];if(b2-bd*bd>q->R*q->R)return 0;
 float O[3]={x*q->cr-z*q->sr,y,x*q->sr+z*q->cr},D[3]={d[0]*q->cr-d[2]*q->sr,d[1],d[0]*q->sr+d[2]*q->cr};
 if(!q->t){float t0=-1e9,t1=1e9;int ax=0;for(int i=0;i<3;i++){float iv=1.f/(fabsf(D[i])<1e-9f?1e-9f:D[i]),a=(-q->s[i]-O[i])*iv,b=(q->s[i]-O[i])*iv;if(a>b){float k=a;a=b;b=k;}if(a>t0){t0=a;ax=i;}if(b<t1)t1=b;}
  if(t0>t1||t0<1e-4f||t0>*tm)return 0;*tm=t0;if(N){float L[3]={0,0,0};L[ax]=D[ax]>0?-1:1;N[0]=L[0]*q->cr+L[2]*q->sr;N[1]=L[1];N[2]=-L[0]*q->sr+L[2]*q->cr;}return 1;}
 int A=q->t==1?1:q->t==2?0:2,U=(A+1)%3,V=(A+2)%3;float r=q->s[U],h=q->s[A],a=D[U]*D[U]+D[V]*D[V],b=O[U]*D[U]+O[V]*D[V],c=O[U]*O[U]+O[V]*O[V]-r*r,k=b*b-a*c;float bt=*tm;int f=0;float L[3]={0,0,0};
 if(k>0&&a>1e-9f){float t=(-b-sqrtf(k))/a,yy=O[A]+D[A]*t;if(t>1e-4f&&t<bt&&fabsf(yy)<h){bt=t;f=1;L[U]=(O[U]+D[U]*t)/r;L[V]=(O[V]+D[V]*t)/r;L[A]=0;}}
 if(fabsf(D[A])>1e-9f){float sg=D[A]>0?-1:1,t=(sg*h-O[A])/D[A],u=O[U]+D[U]*t,v=O[V]+D[V]*t;if(t>1e-4f&&t<bt&&u*u+v*v<r*r){bt=t;f=1;L[U]=L[V]=0;L[A]=sg;}}
 if(!f)return 0;*tm=bt;if(N){N[0]=L[0]*q->cr+L[2]*q->sr;N[1]=L[1];N[2]=-L[0]*q->sr+L[2]*q->cr;}return 1;}
typedef struct{float a[3],b[3];int l,r,i,n;}Nd;static Nd*nd;static int nn,*ord;static float(*bb)[6];static int cax;
static int cmp(const void*x,const void*y){float a=p[*(int*)x].c[cax],b=p[*(int*)y].c[cax];return(a>b)-(a<b);}
static int mk(int i,int m){int k=nn++;Nd*q=nd+k;for(int j=0;j<3;j++){q->a[j]=1e9;q->b[j]=-1e9;}float lo[3]={1e9,1e9,1e9},hi[3]={-1e9,-1e9,-1e9};for(int z=i;z<i+m;z++)for(int j=0;j<3;j++){float*b=bb[ord[z]];if(b[j]<q->a[j])q->a[j]=b[j];if(b[j+3]>q->b[j])q->b[j]=b[j+3];float c=p[ord[z]].c[j];if(c<lo[j])lo[j]=c;if(c>hi[j])hi[j]=c;}
 q->i=i;q->n=m;q->l=q->r=-1;if(m>3){cax=0;for(int j=1;j<3;j++)if(hi[j]-lo[j]>hi[cax]-lo[cax])cax=j;qsort(ord+i,m,4,cmp);int L=mk(i,m/2),R=mk(i+m/2,m-m/2);nd[k].l=L;nd[k].r=R;nd[k].n=0;}return k;}
static inline int hb(const Nd*q,const float*o,const float*iv,float tm){float t0=0,t1=tm;for(int j=0;j<3;j++){float a=(q->a[j]-o[j])*iv[j],b=(q->b[j]-o[j])*iv[j];if(a>b){float k=a;a=b;b=k;}if(a>t0)t0=a;if(b<t1)t1=b;}return t0<=t1;}
static void bvh(void){nd=malloc(sizeof(Nd)*2*n);ord=malloc(4*n);bb=malloc(24*n);int m=0;for(int i=0;i<n;i++){P*q=p+i;float w=fabsf(q->cr)*q->s[0]+fabsf(q->sr)*q->s[2],d=fabsf(q->sr)*q->s[0]+fabsf(q->cr)*q->s[2],h[3]={w,q->s[1],d};for(int j=0;j<3;j++){bb[i][j]=q->c[j]-h[j]-1e-3f;bb[i][j+3]=q->c[j]+h[j]+1e-3f;}if(!q->nohit)ord[m++]=i;}mk(0,m);}
#define IV float iv[3];for(int j=0;j<3;j++)iv[j]=1.f/(fabsf(d[j])<1e-9f?1e-9f:d[j]);int st[48],sp=0;st[sp++]=0;
static int trace(const float*o,const float*d,float*t,float*N){int h=-1;IV while(sp){Nd*q=nd+st[--sp];if(!hb(q,o,iv,*t))continue;if(q->n){for(int k=q->i;k<q->i+q->n;k++)if(hitP(p+ord[k],o,d,t,N))h=ord[k];}else{st[sp++]=q->l;st[sp++]=q->r;}}return h;}
static int occ(const float*o,const float*d,float tm,int skip){IV while(sp){Nd*q=nd+st[--sp];if(!hb(q,o,iv,tm))continue;if(q->n){for(int k=q->i;k<q->i+q->n;k++){if(ord[k]==skip)continue;float t=tm;if(hitP(p+ord[k],o,d,&t,0))return 1;}}else{st[sp++]=q->l;st[sp++]=q->r;}}return 0;}
static void basis(const float*N,float*T,float*B){float a=fabsf(N[0])>.9f?0:1;float u[3]={a,1-a,0};T[0]=u[1]*N[2]-u[2]*N[1];T[1]=u[2]*N[0]-u[0]*N[2];T[2]=u[0]*N[1]-u[1]*N[0];float l=1/sqrtf(T[0]*T[0]+T[1]*T[1]+T[2]*T[2]);T[0]*=l;T[1]*=l;T[2]*=l;B[0]=N[1]*T[2]-N[2]*T[1];B[1]=N[2]*T[0]-N[0]*T[2];B[2]=N[0]*T[1]-N[1]*T[0];}
static void cosd(const float*N,u64*s,float*d){float T[3],B[3];basis(N,T,B);float u=rf(s),v=6.2831853f*rf(s),r=sqrtf(u),z=sqrtf(1-u),x=r*cosf(v),y=r*sinf(v);for(int i=0;i<3;i++)d[i]=T[i]*x+B[i]*y+N[i]*z;}
static void skyL(const float*d,float*o){float k=d[1]<0?0:d[1];k=powf(k,.6f);for(int i=0;i<3;i++)o[i]=skb[i]*(1-k)+sky[i]*k;}
// Luz direta: sol e uma lâmpada sorteada. dv: direção e peso, para guardar de onde vem a luz
static void direct(const float*x,const float*N,u64*s,float*L,float*dv,const float*W,float WT){L[0]=L[1]=L[2]=0;float o[3]={x[0]+N[0]*2e-3f,x[1]+N[1]*2e-3f,x[2]+N[2]*2e-3f};int pr=N[0]==0&&N[1]==0&&N[2]==0;
 if(sun[0]+sun[1]+sun[2]>0){float d[3]={sd[0]+(rf(s)-.5f)*.03f,sd[1]+(rf(s)-.5f)*.03f,sd[2]+(rf(s)-.5f)*.03f},l=1/sqrtf(d[0]*d[0]+d[1]*d[1]+d[2]*d[2]);d[0]*=l;d[1]*=l;d[2]*=l;float c=pr?.25f:N[0]*d[0]+N[1]*d[1]+N[2]*d[2];if(c>0&&!occ(o,d,1e4,-1)){float w=0;for(int i=0;i<3;i++){L[i]+=sun[i]*c;w+=sun[i]*c;}if(dv)for(int i=0;i<3;i++)dv[i]+=d[i]*w;}}
 if(nl){if(!W){W=la;WT=LT;}float u=rf(s)*WT;int k=0;while(k<nl-1&&u>W[k]){u-=W[k];k++;}const P*q=p+lt[k];float a[3],M[3]={0,0,0},Ar;
  float A0=q->s[1]*q->s[2],A1=q->s[0]*q->s[2],A2=q->s[0]*q->s[1],S=2*(A0+A1+A2),r=rf(s)*S*.5f;int ax=r<A0?0:r<A0+A1?1:2;float sg=rf(s)<.5f?-1:1;for(int i=0;i<3;i++)a[i]=i==ax?sg*q->s[i]:(2*rf(s)-1)*q->s[i];M[ax]=sg;Ar=S*4;
  float w0=a[0]*q->cr+a[2]*q->sr+q->c[0],w1=a[1]+q->c[1],w2=-a[0]*q->sr+a[2]*q->cr+q->c[2],m[3]={M[0]*q->cr+M[2]*q->sr,M[1],-M[0]*q->sr+M[2]*q->cr},d[3]={w0-o[0],w1-o[1],w2-o[2]},l2=d[0]*d[0]+d[1]*d[1]+d[2]*d[2],l=sqrtf(l2);d[0]/=l;d[1]/=l;d[2]/=l;float c=pr?.25f:N[0]*d[0]+N[1]*d[1]+N[2]*d[2],e=-(m[0]*d[0]+m[1]*d[1]+m[2]*d[2]);
  if(c>0&&e>0&&!occ(o,d,l-3e-3f,lt[k])){if(l2<.02f)l2=.02f;float g=c*e*Ar/(l2*3.14159265f)*WT/W[k],w=0;for(int i=0;i<3;i++){L[i]+=q->em[i]*g;w+=q->em[i]*g;}if(dv)for(int i=0;i<3;i++)dv[i]+=d[i]*w;}}
}
int main(int ac,char**av){FILE*f=fopen(av[1],"rb");int spp=atoi(av[4]);if(fread(&n,4,1,f)!=1)return 1;p=calloc(n,sizeof(P));for(int i=0;i<n;i++){float b[16];if(fread(b,4,16,f)!=16)return 1;P*q=p+i;memcpy(q->c,b,12);memcpy(q->s,b+3,12);q->cr=cosf(b[6]);q->sr=sinf(b[6]);memcpy(q->al,b+7,12);memcpy(q->em,b+10,12);q->t=(int)b[13];q->nohit=(int)b[14];q->R=sqrtf(b[3]*b[3]+b[4]*b[4]+b[5]*b[5])+1e-3f;}
 float g[12];if(fread(g,4,12,f)!=12)return 1;memcpy(sun,g,12);memcpy(sd,g+3,12);memcpy(sky,g+6,12);memcpy(skb,g+9,12);fclose(f);
 lt=malloc(4*n);la=malloc(4*n);for(int i=0;i<n;i++){float e=p[i].em[0]+p[i].em[1]+p[i].em[2];if(e>0){float*s=p[i].s;lt[nl]=i;la[nl]=e*(s[1]*s[2]+s[0]*s[2]+s[0]*s[1]);LT+=la[nl];nl++;}}
 bvh();f=fopen(av[2],"rb");fseek(f,0,SEEK_END);long m=ftell(f)/24;rewind(f);float*X=malloc(m*24),*O=calloc(m,24);if(fread(X,24,m,f)!=(size_t)m)return 1;fclose(f);
 #pragma omp parallel for schedule(dynamic,512)
 for(long k=0;k<m;k++){u64 s=88172645463325252ULL^(k*2654435761ULL*7919+1);for(int i=0;i<8;i++)rf(&s);const float*x=X+k*6,*N=x+3;int pr=N[0]==0&&N[1]==0&&N[2]==0;float A[3]={0,0,0},D[3]={0,0,0},W[256],WT=0;for(int i=0;i<nl&&i<256;i++){const float*c=p[lt[i]].c;float a=c[0]-x[0],b=c[1]-x[1],e=c[2]-x[2],d2=a*a+b*b+e*e,cs=pr?1:(a*N[0]+b*N[1]+e*N[2])/sqrtf(d2+1e-6f);W[i]=la[i]/(d2+.3f)*(cs>0?.15f+cs:.03f);WT+=W[i];}
  for(int j=0;j<spp;j++){float L[3],T[3]={1,1,1},o[3],d[3];direct(x,N,&s,L,D,W,WT);float bl[3]={0,0,0};
   if(pr){float z=2*rf(&s)-1,v=6.2831853f*rf(&s),r=sqrtf(1-z*z);d[0]=r*cosf(v);d[1]=z;d[2]=r*sinf(v);}else cosd(N,&s,d);float d0[3]={d[0],d[1],d[2]};for(int i=0;i<3;i++)o[i]=x[i]+N[i]*2e-3f;
   for(int b=0;b<4;b++){float t=1e4,M[3];int h=trace(o,d,&t,M);if(h<0){float S[3];skyL(d,S);for(int i=0;i<3;i++)bl[i]+=T[i]*S[i];break;}const P*q=p+h;if(q->em[0]+q->em[1]+q->em[2]>0)break;float y[3]={o[0]+d[0]*t,o[1]+d[1]*t,o[2]+d[2]*t},E[3];direct(y,M,&s,E,0,0,0);for(int i=0;i<3;i++){T[i]*=q->al[i];bl[i]+=T[i]*fminf(E[i],12);}cosd(M,&s,d);for(int i=0;i<3;i++)o[i]=y[i]+M[i]*2e-3f;}
   float w=0;for(int i=0;i<3;i++){A[i]+=L[i]+bl[i];w+=bl[i];}for(int i=0;i<3;i++)D[i]+=d0[i]*w;}
  for(int i=0;i<3;i++)O[k*6+i]=A[i]/spp;float l=sqrtf(D[0]*D[0]+D[1]*D[1]+D[2]*D[2])+1e-9f;for(int i=0;i<3;i++)O[k*6+3+i]=D[i]/l;}
 f=fopen(av[3],"wb");fwrite(O,24,m,f);fclose(f);return 0;}
