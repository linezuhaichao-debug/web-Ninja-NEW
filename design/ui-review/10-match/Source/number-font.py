"""Build a static OFL game numeral subset, also usable as the Unity fallback font."""
from pathlib import Path
import sys
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

root = Path(__file__).resolve().parents[1]
dest = root / 'Fonts'
dest.mkdir(exist_ok=True)
path = Path(sys.argv[1]) if len(sys.argv)>1 else Path('C:/Windows/Fonts/NotoSansSC-VF.ttf')
font = TTFont(path, recalcTimestamp=False)
assert 'Open Font License' in font['name'].getDebugName(13)
copyright = font['name'].getDebugName(0)
options = subset.Options()
options.name_IDs = ['*']
options.name_languages = ['*']
options.layout_features = []
sub = subset.Subsetter(options=options)
sub.populate(text='0123456789.+-%,/×KMBTLv−')
sub.subset(font)
instantiateVariableFont(font, {'wght':770}, inplace=True)
font['OS/2'].usWeightClass = 700
font['OS/2'].fsSelection = (font['OS/2'].fsSelection & ~0x241) | 32
font['head'].macStyle = 1
names = font['name']
names.names = [n for n in names.names if n.nameID in (0,5,8,9,11,12,13,14)]
for idx,name in [(1,'Moonrise Numerals'),(2,'Bold'),(3,'MoonriseNumerals-Bold-1.0'),
                 (4,'Moonrise Numerals Bold'),(6,'MoonriseNumerals-Bold')]:
    names.setName(name,idx,3,1,1033)
font.save(dest / 'MoonriseNumerals-Bold.ttf')
license_text = (root/'Source/OFL.txt').read_text(encoding='utf-8')
(dest / 'OFL.txt').write_text(copyright+'\nMoonrise Numerals is a modified subset of Noto Sans SC, weight 770.\n'+license_text.split('\n',1)[1],encoding='utf-8')
