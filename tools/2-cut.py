import json,re,glob,sherpa_onnx
P=sherpa_onnx.OfflinePunctuation(sherpa_onnx.OfflinePunctuationConfig(model=sherpa_onnx.OfflinePunctuationModelConfig(ct_transformer=glob.glob('model/*punct*/model.int8.onnx')[0])))
FIX={'推及及人':'推己及人','送钟':'送终','连宋宗':'连送终','第一力了':'独立了','所你妈妈':'所以你妈妈','巧巧群':'敲群','a a a':'AA','a a':'AA',' o ':'','道o六':'道六','这种面积':'这种面基'}
out={}
for n,i0,cnt,num in (('d13',308,67,220),('d21',240,76,212)):
    o=json.load(open(n+'.json'))[i0:i0+cnt]; lines=[]
    for q in o:
        toks=[(t,q['start']+s) for t,s in zip(q['tok'],q['ts'])]
        text=''.join(t for t,_ in toks); 
        if not re.search('[\u4e00-\u9fff]',text): continue
        punct=P.add_punctuation(text); k=0; cur='';t0=None
        cs=[(c,s) for t,s in toks for c in t]
        for c in punct:
            if k<len(cs) and c==cs[k][0]:
                if t0 is None: t0=cs[k][1]
                cur+=c;k+=1
            else: cur+=c
            han=len(re.findall('[\u4e00-\u9fff]',cur))
            if t0 is not None and ((c in '。？！' and han>=3) or (c=='，' and han>=9) or han>=26): lines.append([round(t0,1),cur,q['agree']]);cur='';t0=None
        if cur.strip(): 
            if len(re.findall('[\u4e00-\u9fff]',cur))<3 and lines: lines[-1][1]+=cur
            else: lines.append([round(t0 if t0 is not None else q['start'],1),cur,q['agree']])
    for l in lines:
        for a,b in FIX.items(): l[1]=l[1].replace(a,b)
        l[1]=re.sub('^[，。？！ ]+|[，。 ]+$','',l[1])
    lines=[l for l in lines if re.sub('[嗯啊哦呃，。？ ]','',l[1])]
    # clips of about half a minute, cut where a stretch of speech begins
    starts=[round(q['start'],1) for q in o]; end=round(o[-1]['end'],1); clips=[];a=starts[0]
    while a<end:
        if end-a<42: b=end
        else: b=min((s for s in starts if s>a+18),key=lambda s:abs(s-(a+29)))
        clips.append({'from':a,'to':b,'lines':[{'at':l[0],'text':l[1],'sure':l[2]>=.93} for l in lines if a-.05<=l[0]<b-.05]}); a=b
    clips=clips[:10]; out[num]=clips; print(num,len(clips),[round(c['to']-c['from']) for c in clips],'lines',sum(len(c['lines']) for c in clips),'unsure',sum(not l['sure'] for c in clips for l in c['lines']))
json.dump(out,open('clips.json','w'),ensure_ascii=False)
for c in (out[220][0],out[220][3],out[212][7]): print(json.dumps([l['text'] for l in c['lines']],ensure_ascii=False))
