from pathlib import Path
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor, Color
from reportlab.lib.utils import ImageReader, simpleSplit
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.pagesizes import A4

ROOT = Path(__file__).resolve().parents[1]
OUT = Path(__file__).with_name('La-Porte-concept-actualise.pdf')
pdfmetrics.registerFont(TTFont('ArialLocal', r'C:\Windows\Fonts\arial.ttf'))
pdfmetrics.registerFont(TTFont('ArialBoldLocal', r'C:\Windows\Fonts\arialbd.ttf'))
W,H=A4
INK=HexColor('#211d2a'); MUTED=HexColor('#5b6370'); BLUE=HexColor('#91b6d6'); RED=HexColor('#d60b20'); WHITE=HexColor('#fffdf8'); LINE=HexColor('#dedbd4')
c=canvas.Canvas(str(OUT),pagesize=A4)
c.setTitle('La Porte - Concept actualisé')
c.setAuthor('La Porte')

def block(text,x,y,width,size=11,leading=16,color=INK,font='ArialLocal'):
    c.setFont(font,size);c.setFillColor(color)
    for line in simpleSplit(text,font,size,width):
        c.drawString(x,y,line);y-=leading
    return y

def label(text,x,y,color=RED):
    c.setFillColor(color);c.setFont('ArialBoldLocal',8);c.drawString(x,y,text.upper())

def title(text,x,y,size=28,color=INK):
    c.setFillColor(color);c.setFont('ArialBoldLocal',size);c.drawString(x,y,text)

def header(section,n):
    c.setFillColor(WHITE);c.rect(0,0,W,H,fill=1,stroke=0)
    label('LA PORTE  /  NOTE DE CONCEPT',44,H-44,INK)
    c.setFillColor(LINE);c.rect(44,H-57,W-88,0.6,fill=1,stroke=0)
    c.setFillColor(MUTED);c.setFont('ArialLocal',8);c.drawString(44,30,'DOCUMENT DE TRAVAIL  ·  1 DÉCEMBRE 2026');c.drawRightString(W-44,30,f'{n:02d} / 04')
    label(section,44,H-93)

def card(x,y,w,h,number,heading,body):
    c.setStrokeColor(LINE);c.roundRect(x,y,w,h,8,fill=0,stroke=1)
    label(number,x+15,y+h-22);block(heading,x+15,y+h-43,w-30,11,14,INK,'ArialBoldLocal');block(body,x+15,y+h-65,w-30,9,13,MUTED)

# 1. Cover
c.setFillColor(WHITE);c.rect(0,0,W,H,fill=1,stroke=0)
label('JEU DE SOIRÉE  ·  CONCEPT & PROTOTYPE',44,H-62,INK)
title('LA',44,H-145,66);title('PORTE.',44,H-214,66,RED)
block('Trois portes. Un choix secret. Est-ce que tes proches sauraient retrouver le tien ?',46,H-259,290,15,21,INK,'ArialBoldLocal')
block('Une expérience mobile locale pour transformer les goûts, les souvenirs et les habitudes du groupe en conversation.',46,H-343,275,11,17,INK)
door=ImageReader(str(ROOT/'assets'/'porte-rouge-fermee.png'))
c.drawImage(door,300,82,width=264,height=396,mask='auto',preserveAspectRatio=True)
label('NOTE DE CONCEPT  /  VERSION DE TRAVAIL',46,79,INK)
block('2 À 10 JOUEURS  ·  UN TÉLÉPHONE',46,59,240,9,12,INK,'ArialBoldLocal')
c.showPage()

# 2. Core
header('01  /  LE CONCEPT',2)
title('Trois portes. Vos histoires.',44,H-132,27)
y=H-160
y=block('La Porte est un jeu de soirée à partager autour d’un seul téléphone. Une question présente trois choix proches. Chacun choisit secrètement sa porte ; le groupe discute ensuite pour deviner celle d’une personne, avec un indice personnel si nécessaire.',44,y,W-88,11,17)
label('UNE MANCHE EN SIX TEMPS',44,y-24)
cards=[('01','DÉCOUVRIR','Une question et trois portes, révélées à tout le monde.'),('02','CHOISIR','Chacun prend le téléphone et choisit sa porte en secret.'),('03','DÉSIGNER','Une porte s’ouvre sur la personne que le groupe doit deviner.'),('04','DÉBATTRE','Le groupe pose ses questions ; un indice personnel peut aider.'),('05','VOTER','Chaque autre joueur prédit en secret la porte de la personne.'),('06','RÉVÉLER','Sa porte est révélée, elle explique son choix, puis le groupe découvre les autres.')]
top=y-50;gap=10;cw=(W-88-gap)/2;ch=93
for i,(num,head,body) in enumerate(cards):card(44+(i%2)*(cw+gap),top-(i//2)*(ch+gap)-ch,cw,ch,num,head,body)
y=top-3*(ch+gap)-8
label('LA RÈGLE DES CARTES',44,y)
block('Les choix partagent un même contexte et restent suffisamment distincts pour évoquer de vrais goûts ou souvenirs. Les joueurs peuvent changer une carte ou créer leur propre question.',44,y-20,W-88,10,15)
c.showPage()

# 3. Example and score
header('02  /  UNE PARTIE EN SITUATION',3)
title('Un week-end à choisir.',44,H-132,27)
block('Pour un week-end entre amis, chacun choisit en secret :',44,H-157,W-88,11,16,MUTED)
y=H-183
for color,text in [('#d60b20','Une maison au bord d’un lac'),('#1558d7','Un chalet à la montagne'),('#07974f','Une cabane dans la forêt')]:
    c.setFillColor(HexColor(color));c.circle(52,y+3,4,fill=1,stroke=0);block(text,66,y,W-110,11,16,INK,'ArialBoldLocal');y-=26
label('ALLAN EST AU CENTRE',44,y-12)
y=block('Le groupe débat et pose des questions à Allan. Si besoin, il donne un indice : « Ça me rappelle nos vacances de l’été dernier. » Camille pense au lac ; Hugo se souvient d’une randonnée. Chacun vote ensuite pour la porte d’Allan.',44,y-33,W-88,11,17)
y=block('Après la révélation, Allan raconte son choix. Les autres portes s’ouvrent aussi : chacun découvre qui partageait sa préférence et qui a eu une intuition juste.',44,y-9,W-88,11,17)
label('POINTS ET ÉQUITÉ',44,y-24)
y=block('Une bonne prédiction rapporte 1 point. La personne au centre ne vote pas et ne marque pas pendant sa manche. Le rôle change à chaque manche : un tour complet donne à chacun le même nombre d’occasions de marquer. Les scores cumulés restent consultables pendant la partie.',44,y-45,W-88,11,17)
label('PERSONNALISATION LÉGÈRE',44,y-23)
block('Les souvenirs apparaissent spontanément pendant les indices et le débat : aucune saisie préalable n’est nécessaire. Le groupe peut créer sa propre carte. Un mini-gage de fin peut être activé et passé.',44,y-44,W-88,11,17)
c.showPage()

# 4. Product framing
header('03  /  EXPÉRIENCE & SUITE',4)
title('Une base à éprouver.',44,H-132,27)
label('EXPÉRIENCE',44,H-168)
y=block('2 à 10 joueurs réunis physiquement, un téléphone partagé, aucun compte. Les choix et les votes circulent de main en main ; le débat se déroule dans la pièce. Six couleurs de personnages sont disponibles, réutilisables pour les groupes plus nombreux.',44,H-189,W-88,11,17)
label('CE QUE CONTIENT LE PROTOTYPE',44,y-23)
y=block('Un accueil animé, des cartes personnalisées, des choix et votes secrets, une présentation de la personne à deviner et une révélation en deux temps. Les scores cumulés sont sauvegardés localement par prénom, sur le même navigateur et appareil. La manche en cours ne reprend pas après actualisation.',44,y-44,W-88,11,17)
label('QUESTIONS À VALIDER EN GROUPE',44,y-23)
y=block('Les trois choix déclenchent-ils un vrai débat ? Les indices sont-ils assez personnels sans donner la réponse ? La partie reste-t-elle fluide à deux comme à dix ? Les choix du groupe et la révélation donnent-ils envie de rejouer ?',44,y-44,W-88,11,17)
label('ÉTAT DU PROJET',44,y-23)
block('Concept et prototype de travail : durée, contenu des cartes, équilibre et intérêt commercial restent à valider par des parties réelles. Le jeu à distance et la publication mobile ne sont pas inclus dans le prototype actuel.',44,y-44,W-88,11,17)
c.showPage();c.save()
print(OUT)
