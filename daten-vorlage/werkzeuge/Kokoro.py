"""Lokale Kokoro-Erzeugung. Eingabe und Ausgabe bleiben neben der gewählten Auftragsdatei."""
import json,sys,os,re,base64,unicodedata
from pathlib import Path
root=Path(os.environ.get('MANMAN_MODEL',str(Path.home()/'.codex/visualizations/2026/12/13/01a26f71-ad54-7f93-a36e-299221f0ecbf/Mandarin')))
sys.path.insert(0,str(root/'lib'))
import numpy as np,onnxruntime as rt,lameenc
from pypinyin import lazy_pinyin,Style
from pypinyin.contrib.tone_convert import to_tone3
from pypinyin.style._utils import get_initials,get_finals
mapping=dict(zip("b p m f d t n l g k h j q x zh ch sh r z c s a o e ie ai ei ao ou an en ang eng er i u ü ii iii üe ia ian iang iao in ing iong iou ong ua uai uan uang uei uen ueng uo üan ün".split(),"ㄅㄆㄇㄈㄉㄊㄋㄌㄍㄎㄏㄐㄑㄒㄓㄔㄕㄖㄗㄘㄙㄚㄛㄜㄝㄞㄟㄠㄡㄢㄣㄤㄥㄦㄧㄨㄩㄭ十月压言阳要阴应用又中穵外万王为文瓮我元云"))
mapping['']=''
vocab=json.loads((root/'tokenizer.json').read_text('utf8'))['model']['vocab']
voices=dict(zip('ABCD','zf_001 zm_010 zf_003 zm_009'.split()))
def encode(line):
 text=line['a']
 syllables=lazy_pinyin(text,style=Style.TONE3,neutral_tone_with_five=True,errors=lambda s:list(s))
 letters=''.join(c for c in unicodedata.normalize('NFC',line['p'].lower()) if c.isalpha())
 pieces=[];pos=0
 for token in syllables:
  if token in '，。？！；：,?!;.…、 ':
   pieces.append(token.translate(str.maketrans('，。？！；：、',',.?!;:,')));continue
  if not re.fullmatch('[a-zv]+[1-5]',token):raise ValueError()
  bare=token[:-1].replace('v','ü')
  if bare=='er' and letters[pos:pos+1]=='r' and pieces:
   pieces[-1]=pieces[-1][:-1]+'R'+pieces[-1][-1];pos+=1;continue
  written=letters[pos:pos+len(bare)]
  spelled=to_tone3(written).replace('v','ü')
  if spelled.rstrip('12345')!=bare:raise ValueError()
  tone=spelled[-1] if spelled[-1].isdigit() else '5'
  c=get_initials(bare,True);f=get_finals(bare,True)
  if f=='i' and c in ('zh','ch','sh','r'):f='iii'
  elif f=='i' and c in ('z','c','s'):f='ii'
  pieces.append(mapping[c]+mapping[f]+tone);pos+=len(bare)
 if pos!=len(letters) or not letters:raise ValueError()
 for j in range(len(pieces)-1):
  a,b=pieces[j:j+2]
  if not b[-1].isdigit():continue
  if a.endswith('3') and b.endswith('3'):pieces[j]=a[:-1]+'2'
  if a=='ㄅㄨ4' and b.endswith('4'):pieces[j]='ㄅㄨ2'
  if a=='ㄧ1' and (not j or pieces[j-1]!='ㄉㄧ4'):pieces[j]='ㄧ'+('2' if b.endswith('4') else '4')
 seq=''.join(pieces)
 if seq[-1].isdigit():seq+='.'
 if len(seq)>180:raise ValueError()
 return [vocab[c] for c in seq]
def synth(sess,ids,styles):
 x=sess.run(None,{'input_ids':np.array([[0]+ids+[0]],np.int64),'speed':np.ones(1,np.float32),'style':styles[len(ids)-1:len(ids)]})[0].flatten()
 if not np.isfinite(x).all() or np.max(np.abs(x))<.02:raise ValueError()
 x=x*min(.86/np.max(np.abs(x)),.104/np.sqrt(np.mean(x*x)))
 e=lameenc.Encoder();e.set_in_sample_rate(24000);e.set_channels(1);e.set_bit_rate(48);e.set_quality(2)
 return base64.b64encode(bytes(e.encode((x*32767).astype('<i2').tobytes())+e.flush())).decode()
def main(path):
 data=json.loads(path.read_text('utf-8-sig'))
 if data.get('type')!='manman-request-1':raise ValueError('Bitte einen Audioauftrag aus der App wählen.')
 opt=rt.SessionOptions();opt.intra_op_num_threads=4
 sess=rt.InferenceSession(str(root/'model.onnx'),opt)
 styles={k:np.fromfile(root/(v+'.bin'),np.float32).reshape(-1,256) for k,v in voices.items()}
 chunks=[];size=0;number=1;skipped=[]
 def save():
  dest=path.with_name(path.stem+'-Audio-'+str(number)+'.json')
  with dest.open('x',encoding='utf8') as out:json.dump({'type':'manman-audio-1','items':chunks},out,ensure_ascii=False)
  print(dest.name,flush=True)
 for i,row in enumerate(data['items'],1):
  try:
   ids=encode(row)
   for k in row['voices']:
    if k not in styles:raise ValueError()
    audio=synth(sess,ids,styles[k])
    chunks.append([k,row['a'],audio]);size+=len(audio)
    if size>10000000:save();chunks=[];size=0;number+=1
  except (KeyError,ValueError,IndexError):skipped.append(i)
  print(i,'/',len(data['items']),flush=True)
 if chunks:save()
 if skipped:print('Pinyin oder Länge prüfen, übersprungene Positionen:',skipped)
if __name__=='__main__':main(Path(sys.argv[1]))
