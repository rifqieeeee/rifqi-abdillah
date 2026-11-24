#include <Arduino.h>
struct Sensor {uint8_t type,p1,p2;}; Sensor sensors[5]; uint8_t count=0; char buf[160]; uint8_t pos=0; bool overflow=false; unsigned long last=0; const char* names[]={"ultra","light","sound","pot","button"};
bool allowed(int p,bool analog){
#ifdef ESP32
const int d[]={4,13,14,16,17,18,19,21,22,23,25,26,27,32,33};const int a[]={32,33,34,35,36,39};const int* list=analog?a:d;int n=analog?6:15;for(int i=0;i<n;i++)if(list[i]==p)return true;return false;
#else
return analog?(p>=14&&p<=19):(p>=2&&p<=13);
#endif
}
bool number(const char* s,int &v){if(!s||!*s)return false;v=0;while(*s){if(*s<'0'||*s>'9')return false;v=v*10+*s++-'0';if(v>99)return false;}return true;}
void config(char* line){Sensor next[5];bool used[40]={},kinds[5]={};uint8_t n=0;char *outer,*inner;for(char* item=strtok_r(line,";",&outer);item;item=strtok_r(NULL,";",&outer)){char* k=strtok_r(item,",",&inner);int t=-1,p,q=0;for(int i=0;i<5;i++)if(k&&!strcmp(k,names[i]))t=i;if(t<0||n>=5||kinds[t]||!number(strtok_r(NULL,",",&inner),p)||!allowed(p,t>=1&&t<=3)||used[p]){Serial.println(F("ERR invalid configuration"));return;}used[p]=true;kinds[t]=true;if(t==0){if(!number(strtok_r(NULL,",",&inner),q)||!allowed(q,false)||used[q]){Serial.println(F("ERR invalid echo pin"));return;}used[q]=true;}if(strtok_r(NULL,",",&inner)){Serial.println(F("ERR extra argument"));return;}next[n++]={(uint8_t)t,(uint8_t)p,(uint8_t)q};}if(!n){Serial.println(F("ERR empty config"));return;}for(int i=0;i<count;i++){pinMode(sensors[i].p1,INPUT);if(sensors[i].type==0)pinMode(sensors[i].p2,INPUT);}count=n;for(int i=0;i<n;i++){sensors[i]=next[i];Sensor s=sensors[i];if(s.type==0){digitalWrite(s.p1,LOW);pinMode(s.p1,OUTPUT);pinMode(s.p2,INPUT);}else if(s.type==4)pinMode(s.p1,INPUT_PULLUP);else pinMode(s.p1,INPUT);}Serial.println(F("OK"));}
void setup(){Serial.begin(115200);
#ifdef ESP32
analogReadResolution(10);
#endif
Serial.println(F("JUNKPLAY 1"));}
void loop(){while(Serial.available()){char c=Serial.read();if(c=='\n'){buf[pos]=0;if(!overflow&&strncmp(buf,"CFG ",4)==0)config(buf+4);else Serial.println(F("ERR command"));pos=0;overflow=false;}else if(c!='\r'){if(pos<sizeof(buf)-1)buf[pos++]=c;else overflow=true;}}if(count&&millis()-last>=65){last=millis();Serial.print(F("DATA "));for(int i=0;i<count;i++){Sensor s=sensors[i];long v;if(s.type==0){digitalWrite(s.p1,LOW);delayMicroseconds(2);digitalWrite(s.p1,HIGH);delayMicroseconds(10);digitalWrite(s.p1,LOW);unsigned long us=pulseIn(s.p2,HIGH,25000);v=us?us/58:400;}else if(s.type==4)v=!digitalRead(s.p1);else v=analogRead(s.p1);if(i)Serial.print(';');Serial.print(names[s.type]);Serial.print('=');Serial.print(v);}Serial.println();}}
