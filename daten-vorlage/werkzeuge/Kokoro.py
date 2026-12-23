"""Lokale Kokoro-Erzeugung. Eingabe und Ausgabe bleiben neben der gewählten Auftragsdatei."""
import json,sys,os,re,base64,unicodedata
from pathlib import Path
root=Path(os.environ.get('MANMAN_MODEL',str(Path.home()/'.codex/visualizations/2026/12/13/01a26f71-ad54-7f93-a36e-299221f0ecbf/Mandarin')))
sys.path.insert(0,str(root/'lib'))
import numpy as np,onnxruntime as rt,lameenc
from pypinyin import Style
from pypinyin.contrib.tone_convert import to_tone3
from pypinyin.style._utils import get_initials,get_finals
mapping=dict(zip("b p m f d t n l g k h j q x zh ch sh r z c s a o e ie ai ei ao ou an en ang eng er i u ü ii iii üe ia ian iang iao in ing iong iou ong ua uai uan uang uei uen ueng uo üan ün".split(),"ㄅㄆㄇㄈㄉㄊㄋㄌㄍㄎㄏㄐㄑㄒㄓㄔㄕㄖㄗㄘㄙㄚㄛㄜㄝㄞㄟㄠㄡㄢㄣㄤㄥㄦㄧㄨㄩㄭ十月压言阳要阴应用又中穵外万王为文瓮我元云"))
mapping['']=''
vocab=json.loads((root/'tokenizer.json').read_text('utf8'))['model']['vocab']
voices=dict(zip('ABCD','zf_001 zm_010 zf_003 zm_009'.split()))
def encode(line):
 # Der Sprechtext bestimmt die zulässigen Silben, die Karte die konkrete Lesart und die Töne.
 from pypinyin import pinyin
 text=unicodedata.normalize('NFC',line['a'])
 letters=''.join(c for c in unicodedata.normalize('NFC',line['p'].lower()) if c.isalpha())
 pieces=[];pos=0;sandhi=set()
 foreign={'bbc':'bˌiː bˌiː sˈiː','lazychinese':'lˈeɪzi tʃaɪnˈiːz'}
 for match in re.finditer(r'Lazy\s*Chinese|BBC|.',text,re.I|re.S):
  token=match.group()
  if token in '，。？！；：,?!;.…、 ':
   pieces.append(token.translate(str.maketrans('，。？！；：、',',.?!;:,')));continue
  name=''.join(token.lower().split())
  if name in foreign and letters.startswith(name,pos):
   pieces.append(foreign[name]);pos+=len(name);continue
  if token=='儿' and letters.startswith('r',pos) and pieces and pieces[-1][-1].isdigit():
   pieces[-1]=pieces[-1][:-1]+'R'+pieces[-1][-1];pos+=1;continue
  # Nasale Gesprächspartikeln werden im Mandarin-Stimmprofil als en / heng gesprochen.
  if token=='嗯' and letters[pos:pos+2] in ('ǹg','ńg','ňg','ng'):
   pieces.append(mapping['en']+{'ǹ':'4','ń':'2','ň':'3','n':'5'}[letters[pos]]);pos+=2;continue
  if token=='哼' and letters.startswith('hng',pos):
   pieces.append(mapping['h']+mapping['eng']+'5');pos+=3;continue
  if not re.fullmatch('[一-鿿]',token):raise ValueError('Unbekanntes Zeichen '+token)
  variants=set(pinyin(token,style=Style.NORMAL,heteronym=True)[0])
  if token=='谁':variants.update(('shui','shei'))
  for bare in sorted((v.replace('v','ü') for v in variants),key=lambda v:(-len(v),v)):
   written=letters[pos:pos+len(bare)]
   spelled=to_tone3(written).replace('v','ü')
   if spelled.rstrip('12345')==bare:break
  else:raise ValueError('Lesart für '+token+' bei '+letters[pos:pos+8])
  tone=spelled[-1] if spelled[-1].isdigit() else '5'
  c=get_initials(bare,True);f=get_finals(bare,True)
  if f=='i' and c in ('zh','ch','sh','r'):f='iii'
  elif f=='i' and c in ('z','c','s'):f='ii'
  # Die Tonwechsel von 一 und 不 gelten nicht für gleich klingende Zeichen wie 医 oder 部.
  if token=='不' or (token=='一' and text[match.start()-1:match.start()]!='第'
                     and text[match.end():match.end()+1] not in ('号','月','年')):
   sandhi.add(len(pieces))
  pieces.append(mapping[c]+mapping[f]+tone);pos+=len(bare)
 if pos!=len(letters) or not letters:raise ValueError('Unvollständige Pinyin-Zuordnung')
 for j in range(len(pieces)-1):
  a,b=pieces[j:j+2]
  if not b[-1].isdigit():continue
  if a.endswith('3') and b.endswith('3'):pieces[j]=a[:-1]+'2'
  if j in sandhi and a=='ㄅㄨ4' and b.endswith('4'):pieces[j]='ㄅㄨ2'
  if j in sandhi and a=='ㄧ1' and b[-1] in '1234':pieces[j]='ㄧ'+('2' if b.endswith('4') else '4')
 seq=''.join(pieces)
 if seq[-1].isdigit():seq+='.'
 if len(seq)>500:raise ValueError('Zu lang, bitte an Satzgrenzen teilen')
 return [vocab[c] for c in seq]
# Bei diesen Einzelsilben erzeugt Kokoro gelegentlich zusätzliche Laute.
# Nur die in allen vier Stimmen geprüften Lesarten aus einem Trägerausdruck schneiden.
carrier_readings={('尽','jǐn'),('尽','jìn'),('比','bǐ'),('强','qiáng'),('支','zhī'),('闭','bì'),('抢','qiǎng'),('第','dì')}
def synth(sess,ids,styles,carrier=False):
 lead=encode({'a':'八。 ','p':'bā'}) if carrier else []
 tokens=lead+ids
 result=sess.run(None,{'input_ids':np.array([[0]+tokens+[0]],np.int64),'speed':np.array([.88 if carrier else 1.],np.float32),'style':styles[len(tokens)-1:len(tokens)]})
 x=result[0].flatten()
 if carrier:
  durations=result[1].flatten()
  if len(durations)!=len(tokens)+2 or len(x)!=int(durations.sum())*600:
   raise ValueError('Silbengrenzen des Modells prüfen')
  # Das Modell gibt 25-ms-Schritte aus. Im Übergang das leiseste 15-ms-Fenster suchen.
  i=int(durations[:len(lead)+1].sum())
  lo=(i-6)*600
  if lo<0:raise ValueError('Vorlauf zu kurz')
  window=x[lo:(i-2)*600].reshape(-1,120)
  level=np.mean(window*window,axis=1)
  offset=np.argmin(np.convolve(level,[.2,.6,.2],'valid'))+1
  y=x[lo+120*offset:].copy()
  y[:120]*=np.linspace(0,1,120)
  x=np.concatenate([np.zeros(3000,dtype=np.float32),y])
 if not np.isfinite(x).all() or np.max(np.abs(x))<.02:raise ValueError('Leere Aufnahme')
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
  with dest.open('x',encoding='utf8') as out:json.dump({'type':'manman-audio-2','items':chunks},out,ensure_ascii=False)
  print(dest.name,flush=True)
 for i,row in enumerate(data['items'],1):
  try:
   ids=encode(row)
   for k in row['voices']:
    if k not in styles:raise ValueError('Unbekannte Stimme')
    reading=unicodedata.normalize('NFC',row['p']).strip().lower()
    audio=synth(sess,ids,styles[k],(row['a'],reading) in carrier_readings)
    if len(audio)>500000:raise ValueError('Aufnahme zu lang, Text aufteilen')
    chunks.append([k,row['a'],row['p'],audio]);size+=len(audio)
    if size>1800000:save();chunks=[];size=0;number+=1
  except (KeyError,ValueError,IndexError) as error:skipped.append([i,str(error)])
  print(i,'/',len(data['items']),flush=True)
 if chunks:save()
 if skipped:
  report=path.with_name(path.stem+'-Audio-Fehler.json')
  report.write_text(json.dumps({'type':'manman-audio-errors-1','errors':skipped},ensure_ascii=False),encoding='utf8')
  print('Übersprungene Positionen:',skipped)
if __name__=='__main__':main(Path(sys.argv[1]))
