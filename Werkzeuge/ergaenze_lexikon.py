"""Erzeugt app/lexikon-ergaenzung.txt: zusätzliche Einträge Pinyin|Hanzi||Gewicht für die Aussprachezuordnung.
Quellen: jieba dict.txt (Wortfrequenzen, MIT), pypinyin (Lesungen, MIT), zhconv (nur vereinfachte Schreibung, MIT).
Aufruf: python ergaenze_lexikon.py 100 app/model.txt > app/lexikon-ergaenzung.txt
(jieba-Wörterbuch unter jb/…/dict.txt, Pakete pypinyin und zhconv im Suchpfad)"""
import sys,math,collections
sys.path.insert(0,'/tmp/lexwork/pkgs');sys.path.insert(0,'/tmp/lexwork/zc/zhconv-1.4.3/zhconv')
from pypinyin import pinyin,Style
from zhconv import convert
model=open(sys.argv[2] if len(sys.argv)>2 else 'model.txt',encoding='utf8').read().split('\n#\n')[0].split('\n')
have=set();chars=set();known=set()
for l in model:
    p,w,d,f=l.split('|');have.add((p,w));chars.update(w);known.add(p)
print('model chars',len(chars),'虎' in chars,'咬' in chars,'挑' in chars,file=sys.stderr)
out=[];persyl=collections.defaultdict(list)
for line in open('jb/jieba-0.42.1/jieba/dict.txt',encoding='utf8'):
    w,freq,_=line.split(' ');freq=int(freq)
    if len(w)>4 or freq<int(sys.argv[1]):continue
    if not all('一'<=c<='鿿' for c in w):continue
    if convert(w,'zh-cn')!=w:continue   # nur vereinfachte Schreibung
    try:w.encode('gb2312')              # nur gebräuchliche Zeichen (GB 2312)
    except UnicodeEncodeError:continue
    py=pinyin(w,style=Style.TONE,heteronym=False,neutral_tone_with_five=False)
    p=''.join(x[0] for x in py)
    f=max(7,min(40,round(4*math.log10(freq)+8)))
    if p in known:f=min(f,10)   # bestehende Zuordnungen behalten Vorrang
    if (p,w) not in have:out.append(f'{p}|{w}||{f}')
    if len(w)==2:
        import unicodedata
        last=unicodedata.normalize('NFC',''.join(c for c in unicodedata.normalize('NFD',py[1][0]) if unicodedata.category(c)!='Mn'))
        np=py[0][0]+last
        if np!=p and (np,w) not in have:out.append(f'{np}|{w}||{max(7,f-6)}')
    if len(w)==1:
        # Mehrfachlesungen eines Zeichens ebenfalls aufnehmen
        for alt in pinyin(w,style=Style.TONE,heteronym=True)[0][1:]:
            if (alt,w) not in have:out.append(f'{alt}|{w}||{7 if alt in known else max(7,f-8)}')
        if freq>=500:
            # Verdopplung mit neutralem zweitem Ton: kànkan 看看, tántan 谈谈
            import unicodedata
            bare=unicodedata.normalize('NFC',''.join(c for c in unicodedata.normalize('NFD',p) if unicodedata.category(c)!='Mn'))
            if bare!=p:out.append(f'{p}{bare}|{w}{w}||{max(7,f-4)}')
print('\n'.join(out))
print(len(out),file=sys.stderr)
