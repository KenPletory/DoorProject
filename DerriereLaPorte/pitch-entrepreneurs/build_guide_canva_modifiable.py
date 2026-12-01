from pathlib import Path
from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4
from reportlab.lib.utils import simpleSplit, ImageReader

ROOT=Path(__file__).resolve().parents[1]
OUT=Path(__file__).with_name('La-Porte-guide-canva-modifiable.pdf')
pdfmetrics.registerFont(TTFont('Heavy',r'C:\Windows\Fonts\ariblk.ttf'))
pdfmetrics.registerFont(TTFont('Text',r'C:\Windows\Fonts\arial.ttf'))
pdfmetrics.registerFont(TTFont('TextBold',r'C:\Windows\Fonts\arialbd.ttf'))
W,H=A4
INK=HexColor('#211d2a'); RED=HexColor('#d40018'); BLUE=HexColor('#2455b7'); GREEN=HexColor('#178953'); MUTED=HexColor('#555866'); BG=HexColor('#fbf9f2'); LINE=HexColor('#dedbd3')
c=canvas.Canvas(str(OUT),pagesize=A4)
c.setTitle('LA PORTE - Guide explicatif');c.setAuthor('La Porte')

def text(t,x,y,width=490,size=11,leading=16,color=INK,font='Text'):
    c.setFillColor(color);c.setFont(font,size)
    for line in simpleSplit(t,font,size,width):
        c.drawString(x,y,line);y-=leading
    return y

def label(t,x,y,color=RED):
    c.setFillColor(color);c.setFont('TextBold',8);c.drawString(x,y,t.upper())

def heading(t,x,y,size=25):
    c.setFillColor(INK);c.setFont('Heavy',size);c.drawString(x,y,t.upper())

def page(section,n):
    c.setFillColor(BG);c.rect(0,0,W,H,fill=1,stroke=0)
    label('LA PORTE  /  GUIDE EXPLICATIF',44,H-44,INK)
    c.setStrokeColor(LINE);c.line(44,H-57,W-44,H-57)
    label(section,44,H-90)
    text('DOCUMENT DE TRAVAIL  ·  1 DÉCEMBRE 2026',44,30,360,8,10,MUTED)
    c.setFont('Text',8);c.setFillColor(MUTED);c.drawRightString(W-44,30,f'{n:02d} / 04')

def item(y,n,title,description):
    c.setFillColor(RED);c.setFont('Heavy',15);c.drawString(44,y,n)
    label(title,82,y+1,INK)
    bottom=text(description,82,y-19,465,11,15,INK)
    c.setStrokeColor(LINE);c.line(82,bottom-5,W-44,bottom-5)
    return bottom-27

# Cover - disposition inspirée de l'accueil du jeu
c.setFillColor(HexColor('#91b6d6'));c.rect(0,0,W,H,fill=1,stroke=0)
c.setFont('TextBold',9);c.setFillColor(INK);c.drawCentredString(W/2,H-54,'LA PORTE  /  2 À 10 JOUEURS')
c.setFont('Heavy',30);c.setFillColor(INK);c.drawCentredString(W/2,H-105,'TROIS PORTES')
c.setFont('Heavy',30);c.drawCentredString(W/2,H-158,'TROIS SITUATIONS')
c.setFont('Heavy',30);c.setFillColor(RED);c.drawCentredString(W/2,H-211,'DES AMIS')
c.setFont('TextBold',11);c.setFillColor(INK);c.drawCentredString(W/2,H-233,'Choisis ta porte. Discutez ensemble.')
c.drawCentredString(W/2,H-250,'Tes proches sauront-ils retrouver ton choix ?')
# Les portes latérales, en retrait, encadrent la porte centrale.
c.saveState();c.setFillAlpha(.60)
c.drawImage(ImageReader(str(ROOT/'tmp'/'pdf-door-blue.png')),70,110,width=190,height=350,mask='auto',preserveAspectRatio=True)
c.drawImage(ImageReader(str(ROOT/'tmp'/'pdf-door-green.png')),335,110,width=190,height=350,mask='auto',preserveAspectRatio=True)
c.restoreState()
c.drawImage(ImageReader(str(ROOT/'assets'/'porte-rouge-fermee.png')),170,80,width=255,height=400,mask='auto',preserveAspectRatio=True)
c.setFillColor(INK);c.setFont('TextBold',9);c.drawCentredString(W/2,47,'UN TÉLÉPHONE  ·  DES MANCHES SANS LIMITE')
c.showPage()

# Rules
page('01  /  LE DÉROULEMENT',2)
heading('COMMENT JOUER ?',44,H-130,27)
text('Une situation, trois choix proches et une personne à deviner.',44,H-155,490,11,16,MUTED)
y=H-194
for n,t,d in [
 ('01','DÉCOUVREZ LA QUESTION','Lisez ensemble la situation et les trois propositions. Changez de carte ou créez la vôtre si vous préférez.'),
 ('02','CHOISISSEZ EN SECRET','Passez le téléphone : chaque personne ouvre la porte qui correspond le mieux à son choix. Plusieurs joueurs peuvent choisir la même.'),
 ('03','DÉCOUVREZ LA PERSONNE À DEVINER','Le jeu désigne une personne. Son choix reste secret : les autres vont essayer de retrouver sa porte.'),
 ('04','DISCUTEZ ENSEMBLE','Posez vos questions et partagez vos hypothèses. La personne répond sincèrement, sans nommer sa porte. Un souvenir ou une relance peut aider.'),
 ('05','VOTEZ PUIS RÉVÉLEZ','Les autres votent en secret. Découvrez la porte de la personne, écoutez son explication, puis révélez les choix de tout le groupe.'),
 ('06','CONTINUEZ LA PARTIE','La personne à deviner change à chaque manche. Jouez autant de manches que vous le souhaitez.')]: y=item(y,n,t,d)
c.showPage()

# Example
page('02  /  UN EXEMPLE CONCRET',3)
heading('UN WEEK-END ENSEMBLE',44,H-130,24)
text('La question : « Pour un week-end à plusieurs, tu choisis… »',44,H-157,490,11,16,MUTED)
y=H-190
for color,door,option in [(RED,'ROUGE','Une maison au bord d’un lac'),(BLUE,'BLEUE','Un chalet à la montagne'),(GREEN,'VERTE','Une cabane dans la forêt')]:
 c.setFillColor(color);c.circle(50,y+3,4,fill=1,stroke=0);label('PORTE '+door,64,y,INK);text(option,155,y,360,11,15);y-=28
label('ALLAN EST À DEVINER',44,y-12)
y=text('Allan a choisi la porte bleue. Il ne le dit pas. Le groupe discute avec lui ; il évoque un souvenir de randonnée sans révéler sa réponse.',44,y-32,490,11,16)
y=text('Camille vote bleu, Hugo vote vert. La porte d’Allan est révélée : Camille a vu juste, Hugo s’est trompé. Allan explique ensuite son choix, puis tout le monde découvre les portes du groupe.',44,y-9,490,11,16)
label('LES POINTS DE CETTE MANCHE',44,y-23)
y=text('Camille gagne 1 point pour sa bonne prédiction. Allan gagne 1 point parce que Hugo s’est trompé. Hugo ne marque pas sur ce vote.',44,y-43,490,11,16,INK,'TextBold')
label('À RETENIR',44,y-24)
text('La personne à deviner gagne 1 point par erreur des autres joueurs. Chaque joueur qui trouve sa porte gagne 1 point. Avoir choisi la même porte ne rapporte pas de point à lui seul.',44,y-44,490,11,16)
c.showPage()

# Practical
page('03  /  EN PRATIQUE',4)
heading('UNE PARTIE À VOTRE RYTHME',44,H-130,20)
label('JOUEURS ET PERSONNAGES',44,H-169)
y=text('De 2 à 10 joueurs réunis autour d’un seul téléphone. Chacun choisit un prénom et une couleur. Six couleurs sont disponibles et peuvent être partagées.',44,H-190,490,11,16)
label('QUESTIONS ET SOUVENIRS',44,y-22)
y=text('Le jeu propose des situations à trois choix proches. Vous pouvez passer une carte ou créer votre propre question et ses trois propositions. Les souvenirs se partagent à l’oral : rien à écrire avant de commencer.',44,y-42,490,11,16)
label('SCORES ET FIN DE PARTIE',44,y-22)
y=text('Ouvrez « Scores » pendant la partie pour consulter le classement, puis revenez au jeu. Les scores se cumulent à chaque manche ; choisissez « Terminer la partie » quand vous le souhaitez. Un mini-gage facultatif peut être passé.',44,y-42,490,11,16)
label('SAUVEGARDE LOCALE',44,y-22)
y=text('Les scores sont conservés par prénom dans le même navigateur et sur le même appareil. La manche en cours ne reprend pas après actualisation. Le prototype fonctionne localement et ne propose pas de jeu à distance.',44,y-42,490,11,16)
label('STATUT',44,y-22)
text('Prototype de travail : les questions, le rythme et l’équilibre restent à valider avec différents groupes de joueurs.',44,y-42,490,11,16,MUTED)
c.showPage();c.save();print(OUT)
