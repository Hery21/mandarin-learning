import sherpa_onnx,wave,numpy as np,sys,json,re,glob,difflib,time
name=sys.argv[1]; T0=time.time()
g=lambda p:glob.glob(p)[0]
A=sherpa_onnx.OfflineRecognizer.from_sense_voice(model=g('model/*sense-voice*/model.int8.onnx'),tokens=g('model/*sense-voice*/tokens.txt'),num_threads=1,language='zh',use_itn=False)
B=sherpa_onnx.OfflineRecognizer.from_paraformer(paraformer=g('model/*2025-10-07*/model.int8.onnx'),tokens=g('model/*2025-10-07*/tokens.txt'),num_threads=1)
w=wave.open(name+'.wav');a=np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(np.float32)/32768
c=sherpa_onnx.VadModelConfig();c.silero_vad.model='silero_vad.onnx';c.silero_vad.min_silence_duration=0.35;c.silero_vad.max_speech_duration=14;c.sample_rate=16000
v=sherpa_onnx.VoiceActivityDetector(c,buffer_size_in_seconds=60)
han=lambda t:''.join(re.findall('[\u4e00-\u9fff]',t)); out=[]
def flush():
    while not v.empty():
        s=v.front; x=np.array(s.samples); st=s.start/16000; r=[]
        for R in (A,B):
            q=R.create_stream();q.accept_waveform(16000,x);R.decode_stream(q);r.append(q.result)
        h=[han(z.text) for z in r]; ag=difflib.SequenceMatcher(None,h[0],h[1]).ratio() if h[0] or h[1] else 1
        out.append(dict(start=round(st,2),end=round(st+len(x)/16000,2),a=r[0].text,b=r[1].text,agree=round(ag,3),tok=list(r[0].tokens),ts=[round(t,2) for t in r[0].timestamps])); v.pop()
for i in range(0,len(a),512): 
    if len(a)-i>=512: v.accept_waveform(a[i:i+512]); flush()
v.flush();flush()
json.dump(out,open(name+'.json','w'),ensure_ascii=False); print(name,len(out),'pieces',round(len(a)/60/16000),'min in',round(time.time()-T0),'s, agreement',round(sum(o['agree']*(o['end']-o['start']) for o in out)/sum(o['end']-o['start'] for o in out),3))
