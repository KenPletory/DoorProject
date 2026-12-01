from pathlib import Path
from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT, TA_CENTER
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (SimpleDocTemplate, Paragraph, Spacer, PageBreak,
                                Table, TableStyle, KeepTogether, HRFlowable)
from reportlab.pdfgen.canvas import Canvas

ROOT = Path(__file__).resolve().parent
OUT = ROOT / 'La-Porte-note-de-concept.pdf'
FONT_DIR = Path('C:/Windows/Fonts')
pdfmetrics.registerFont(TTFont('Arial', str(FONT_DIR / 'arial.ttf')))
pdfmetrics.registerFont(TTFont('Arial-Bold', str(FONT_DIR / 'arialbd.ttf')))
pdfmetrics.registerFont(TTFont('Arial-Italic', str(FONT_DIR / 'ariali.ttf')))

INK = colors.HexColor('#17151F')
PLUM = colors.HexColor('#282431')
ROSE = colors.HexColor('#F07498')
LIME = colors.HexColor('#BDE86A')
MUTED = colors.HexColor('#706C79')
PAPER = colors.HexColor('#F7F5F1')
LINE = colors.HexColor('#E4E0E7')
WHITE = colors.white
W, H = A4

styles = getSampleStyleSheet()
styles.add(ParagraphStyle(name='BodyX', fontName='Arial', fontSize=10, leading=15,
                          textColor=INK, spaceAfter=6))
styles.add(ParagraphStyle(name='SmallX', fontName='Arial', fontSize=8.5, leading=12,
                          textColor=MUTED, spaceAfter=3))
styles.add(ParagraphStyle(name='TinyX', fontName='Arial', fontSize=7.2, leading=10,
                          textColor=MUTED))
styles.add(ParagraphStyle(name='TitleX', fontName='Arial-Bold', fontSize=28, leading=31,
                          textColor=INK, spaceAfter=8))
styles.add(ParagraphStyle(name='SubX', fontName='Arial-Bold', fontSize=16, leading=20,
                          textColor=INK, spaceAfter=6))
styles.add(ParagraphStyle(name='CardHead', fontName='Arial-Bold', fontSize=10, leading=13,
                          textColor=INK, spaceAfter=4))
styles.add(ParagraphStyle(name='CardBody', fontName='Arial', fontSize=8.8, leading=12.4,
                          textColor=MUTED))
styles.add(ParagraphStyle(name='Eyebrow', fontName='Arial-Bold', fontSize=8,
                          leading=11, textColor=ROSE, spaceAfter=6))
styles.add(ParagraphStyle(name='BulletX', fontName='Arial', fontSize=9.2, leading=13.5,
                          textColor=INK, leftIndent=12, firstLineIndent=-9, spaceAfter=4))
styles.add(ParagraphStyle(name='TableHead', fontName='Arial-Bold', fontSize=8.5, leading=11,
                          textColor=INK))
styles.add(ParagraphStyle(name='TableBody', fontName='Arial', fontSize=8.4, leading=11.5,
                          textColor=INK))
styles.add(ParagraphStyle(name='CoverSub', fontName='Arial', fontSize=16, leading=23,
                          textColor=colors.HexColor('#E5E0E9')))
styles.add(ParagraphStyle(name='CoverSmall', fontName='Arial', fontSize=9, leading=14,
                          textColor=colors.HexColor('#B8B2C1')))

def P(txt, style='BodyX'):
    return Paragraph(txt, styles[style])

def bullet(txt):
    return P(f'<font color="#F07498">●</font> &nbsp;{txt}', 'BulletX')

def card(title, body, width=172*mm, dark=False):
    bg = PLUM if dark else PAPER
    head = Paragraph(title, ParagraphStyle('tmphead', parent=styles['CardHead'],
                         textColor=LIME if dark else INK))
    desc = Paragraph(body, ParagraphStyle('tmpbody', parent=styles['CardBody'],
                         textColor=colors.HexColor('#E2DDE8') if dark else MUTED))
    t = Table([[head], [desc]], colWidths=[width], hAlign='LEFT')
    t.setStyle(TableStyle([
        ('BACKGROUND', (0,0),(-1,-1),bg), ('BOX',(0,0),(-1,-1),0.6,
         colors.HexColor('#494452') if dark else LINE),
        ('ROUNDEDCORNERS',[8,8,8,8]), ('LEFTPADDING',(0,0),(-1,-1),12),
        ('RIGHTPADDING',(0,0),(-1,-1),12), ('TOPPADDING',(0,0),(-1,0),10),
        ('BOTTOMPADDING',(0,-1),(-1,-1),10), ('TOPPADDING',(0,1),(-1,1),2),
        ('BOTTOMPADDING',(0,0),(-1,0),0),
    ]))
    return t

def table(rows, widths, header=False):
    out=[]
    for ri,row in enumerate(rows):
        out.append([P(str(x), 'TableHead' if header and ri==0 else 'TableBody') for x in row])
    t=Table(out,colWidths=widths,hAlign='LEFT',repeatRows=1 if header else 0)
    cmds=[('VALIGN',(0,0),(-1,-1),'TOP'),('LEFTPADDING',(0,0),(-1,-1),8),
          ('RIGHTPADDING',(0,0),(-1,-1),8),('TOPPADDING',(0,0),(-1,-1),7),
          ('BOTTOMPADDING',(0,0),(-1,-1),7),('LINEBELOW',(0,0),(-1,-1),0.4,LINE)]
    if header: cmds += [('BACKGROUND',(0,0),(-1,0),PAPER),('LINEBELOW',(0,0),(-1,0),0.8,LINE)]
    t.setStyle(TableStyle(cmds)); return t

def header_footer(c, doc):
    if doc.page == 1: return
    c.saveState()
    c.setStrokeColor(LINE); c.setLineWidth(.5)
    c.line(18*mm,H-13*mm,W-18*mm,H-13*mm)
    c.setFont('Arial-Bold',7.5); c.setFillColor(MUTED)
    c.drawString(18*mm,H-10.4*mm,'LA PORTE')
    c.setFont('Arial',7.2)
    c.drawRightString(W-18*mm,H-10.4*mm,'NOTE DE CONCEPT  ·  DOCUMENT DE TRAVAIL')
    c.line(18*mm,12*mm,W-18*mm,12*mm)
    c.setFont('Arial',7.5); c.setFillColor(MUTED)
    c.drawCentredString(W/2,8*mm,f'{doc.page}  /  6')
    c.restoreState()

class NumberedCanvas(Canvas):
    def __init__(self,*args,**kwargs):
        Canvas.__init__(self,*args,**kwargs); self._saved_page_states=[]
    def showPage(self):
        self._saved_page_states.append(dict(self.__dict__)); self._startPage()
    def save(self):
        n=len(self._saved_page_states)
        for state in self._saved_page_states:
            self.__dict__.update(state)
            if self._pageNumber > 1:
                self.saveState(); self.setFont('Arial',7.5); self.setFillColor(MUTED)
                self.drawCentredString(W/2,8*mm,f'{self._pageNumber}  /  {n}')
                self.restoreState()
            Canvas.showPage(self)
        Canvas.save(self)

def cover(c, doc):
    c.saveState()
    c.setFillColor(INK); c.rect(0,0,W,H,fill=1,stroke=0)
    c.setFillColor(PLUM); c.circle(W-12*mm,H-34*mm,69*mm,fill=1,stroke=0)
    c.setStrokeColor(ROSE); c.setLineWidth(2)
    c.arc(W-86*mm,H-123*mm,W-30*mm,H-55*mm,90,180)
    c.setStrokeColor(colors.HexColor('#81778B')); c.setLineWidth(1)
    c.arc(W-76*mm,H-113*mm,W-36*mm,H-61*mm,90,180)
    c.setFillColor(LIME); c.circle(W-51*mm,H-108*mm,2*mm,fill=1,stroke=0)
    c.setFillColor(ROSE); c.circle(W-38*mm,H-57*mm,3*mm,fill=1,stroke=0)
    c.setFillColor(LIME); c.setFont('Arial-Bold',9)
    c.drawString(19*mm,H-24*mm,'NOTE DE CONCEPT')
    c.setFillColor(colors.HexColor('#B8B2C1')); c.setFont('Arial',8)
    c.drawRightString(W-19*mm,H-24*mm,'NOVEMBRE 2026')
    c.setFillColor(WHITE); c.setFont('Arial-Bold',48)
    c.drawString(19*mm,H-80*mm,'LA')
    c.drawString(19*mm,H-101*mm,'PORTE')
    c.setFillColor(colors.HexColor('#E5E0E9')); c.setFont('Arial',16)
    c.drawString(19*mm,H-122*mm,'Un jeu de soirée mobile')
    c.drawString(19*mm,H-131*mm,'qui fait parler la bande.')
    c.setFillColor(colors.HexColor('#C5C0CD')); c.setFont('Arial',11)
    c.drawString(19*mm,H-150*mm,'Trois portes. Un motif caché.')
    c.drawString(19*mm,H-158*mm,'45 secondes pour interroger, déduire et voter.')
    c.drawString(19*mm,H-166*mm,'Qui connaît vraiment la bande ?')
    # Product promise card
    x,y,w,h=19*mm,61*mm,172*mm,39*mm
    c.setFillColor(colors.HexColor('#26232F')); c.setStrokeColor(colors.HexColor('#504958'))
    c.roundRect(x,y,w,h,4*mm,fill=1,stroke=1)
    c.setFillColor(LIME); c.setFont('Arial-Bold',8); c.drawString(x+7*mm,y+h-9*mm,'L’AMBITION')
    c.setFillColor(WHITE); c.setFont('Arial',10)
    c.drawString(x+7*mm,y+h-18*mm,'Un jeu d’intuition sociale : deviner le choix et le motif')
    c.drawString(x+7*mm,y+h-25*mm,'après un débat chronométré, à plusieurs sur un téléphone.')
    c.setFillColor(LIME); c.setFont('Arial-Bold',8)
    c.drawString(19*mm,43*mm,'PROTO WEB JOUABLE  ·  3 À 10 JOUEURS  ·  HORS LIGNE')
    c.setFillColor(colors.HexColor('#B8B2C1')); c.setFont('Arial',7.5)
    c.drawString(19*mm,24*mm,'Document de cadrage pour partenaires, opérateurs et entrepreneurs.')
    c.drawString(19*mm,19*mm,'Nom de travail, identité et modèle économique à valider.')
    c.restoreState()

story=[PageBreak()]
# Page 2
story += [P('01 · L’OPPORTUNITÉ PRODUIT','Eyebrow'), P('La soirée est là.<br/>Le jeu doit démarrer tout de suite.','TitleX'),
          P('Les jeux d’ambiance gagnent quand les règles tiennent en quelques phrases et que les joueurs se regardent, se taquinent et réagissent ensemble. Sur mobile, les expériences de groupe peuvent vite demander plusieurs appareils, une connexion ou une prise en main trop longue.','BodyX'), Spacer(1,3*mm),
          card('L’INSIGHT','Le téléphone n’est pas la scène. C’est le maître du jeu qui fait circuler les secrets.',dark=True), Spacer(1,5*mm),
          P('La proposition','SubX'),
          bullet('<b>Un seul téléphone</b> suffit pour lancer une partie autour d’une table.'),
          bullet('<b>Trois portes et un motif caché</b> donnent deux choses à déduire : le choix et la raison.'),
          bullet('<b>Un débat guidé de 45 secondes</b> laisse le groupe questionner le joueur avant son vote.'),
          bullet('<b>Les anecdotes du groupe</b> deviennent des dossiers attachés à la personne concernée, pour que chacun retrouve ses propres références.'),
          Spacer(1,2*mm), P('Pour qui ?','SubX'),
          table([['Segment','Hypothèse de départ'],['Cœur de cible','Groupes d’amis et familles qui se retrouvent chez eux, en vacances ou avant une sortie.'],['Occasions','Apéritifs, anniversaires, repas, week-ends et trajets où le groupe peut se réunir.'],['Promesse','« Lancez une partie en moins d’une minute. Tout le monde joue avec le même téléphone. »']], [35*mm,137*mm]),
          Spacer(1,4*mm), card('HYPOTHÈSE À VALIDER','La combinaison du téléphone partagé, des choix qui révèlent les personnalités et d’une révélation partageable peut donner envie de rejouer et de recommander le jeu. C’est une thèse produit, pas une étude de marché ni une traction démontrée.'), PageBreak()]
# Page 3
story += [P('02 · L’EXPÉRIENCE DE JEU','Eyebrow'), P('Une boucle courte.<br/>Un tour où chacun compte.','TitleX'), Spacer(1,2*mm)]
steps=[('1 · CACHER','Le joueur choisit secrètement une porte et le motif qui l’a guidé.'),('2 · QUESTIONNER','La situation est révélée au groupe ; on prépare les questions.'),('3 · DÉBATTRE','45 secondes pour interroger le joueur, défendre et contester les intuitions.'),('4 · VOTER','Chacun verrouille une porte et un motif ; les deux secrets sont révélés.')]
step_cells=[]
for i,(a,b) in enumerate(steps):
    head=Paragraph(a,ParagraphStyle(f'stephead{i}',parent=styles['CardHead'],textColor=LIME if i<3 else INK))
    body=Paragraph(b,ParagraphStyle(f'stepbody{i}',parent=styles['CardBody'],textColor=colors.HexColor('#E2DDE8') if i<3 else INK))
    step_cells.append(Table([[head],[body]],colWidths=[40*mm],rowHeights=[8*mm,None],style=TableStyle([('BACKGROUND',(0,0),(-1,-1), PLUM if i<3 else ROSE),('BOX',(0,0),(-1,-1),.6,LINE),('VALIGN',(0,0),(-1,-1),'TOP'),('LEFTPADDING',(0,0),(-1,-1),7),('RIGHTPADDING',(0,0),(-1,-1),7),('TOPPADDING',(0,0),(-1,-1),7),('BOTTOMPADDING',(0,0),(-1,-1),7)])))
story += [Table([step_cells],colWidths=[43*mm]*4,style=TableStyle([('VALIGN',(0,0),(-1,-1),'TOP'),('LEFTPADDING',(0,0),(-1,-1),1),('RIGHTPADDING',(0,0),(-1,-1),1)])), Spacer(1,5*mm),
          P('Règle de score proposée','SubX'),
          bullet('Un point pour chaque bonne serrure : la porte et le motif sont scorés séparément.'),
          bullet('Le joueur cible marque un point par juré qui rate les deux : il faut vraiment brouiller les pistes.'),
          bullet('Un tour de table fait jouer chaque personne comme joueur cible ; une partie longue permet une seconde boucle.'),
          Spacer(1,3*mm), P('Le confort fait partie des règles','SubX'),
          table([['Sujet','Décision produit'],['Vie privée','Écrans « Passe à… », choix et votes masqués pendant leur saisie.'],['Rythme','Une consigne à la fois ; le groupe parle pendant que le téléphone passe.'],['Confort','Remplacer une carte ou passer un défi sans justification.'],['Gages','Activés par le groupe, légers, remplaçables et toujours facultatifs.'],['Accessibilité','Hors ligne, aucun compte requis, commandes lisibles et cibles tactiles larges.']], [35*mm,137*mm]),
          Spacer(1,4*mm), card('EXEMPLE DE MANCHE PERSONNALISÉE','Le groupe ajoute pour Allan : « s’est trompé de gare en allant à l’anniversaire de Camille ». À son tour, le dossier ressort : refaire pareil / vérifier deux fois / transformer ça en aventure encore plus folle. Allan choisit une porte et un motif ; les autres le questionnent, puis prédisent sa réaction.'), PageBreak()]
# Page 4
story += [P('03 · PRODUIT ET PÉRIMÈTRE','Eyebrow'), P('Commencer simple.<br/>Élargir avec les joueurs.','TitleX'), Spacer(1,2*mm),
          P('Prototype actuel','SubX'),
          bullet('Application web mobile, sans compte et sans serveur pour la partie locale.'),
          bullet('Configuration de 3 à 10 joueurs, prénoms et choix de paquet.'),
          bullet('Un avatar illustré par personne et un choix individuel de couleur de tenue.'),
          bullet('Trois paquets : Entre amis, Tout public et Piquant (soft).'),
          bullet('Un ou deux tours de table, trois portes, motif secret, débat de 45 secondes, double vote et résultat partageable.'),
          bullet('Dossiers écrits en une phrase et associés à un joueur ; mini-gage de fin activable par le groupe.'),
          bullet('Manifeste d’application web et cache hors ligne quand le jeu est servi en HTTPS.'),
          Spacer(1,3*mm), P('À construire pour une bêta publique','SubX'),
          table([['Lot','Périmètre'],['Contenu','Éditeur de cartes personnalisées, import/export et paquets modérés par thème.'],['Polish','Tutoriel intégré, gestion des interruptions, sauvegarde de groupe et accessibilité renforcée.'],['Partage','Carte résultat verticale et partage explicite ; aucune publication automatique.'],['Qualité','Tests iOS/Android, petits et grands écrans, lisibilité, rythme et parties répétées.']], [32*mm,140*mm]),
          Spacer(1,4*mm), P('Extensions après validation','SubX'),
          bullet('<b>Qui me connaît ?</b> Prédire les préférences d’une personne.'),
          bullet('<b>Le bluffeur.</b> Un rôle secret reçoit une information différente ; débat et vote.'),
          bullet('<b>Créateur de manches.</b> Questions et surprises écrites par le groupe.'),
          bullet('<b>Partie à distance.</b> À envisager si les tests montrent une demande, avec un téléphone par joueur.'),
          Spacer(1,4*mm), card('CHOIX DE DÉVELOPPEMENT','Le pass-the-phone local est le produit cœur. Les comptes, le jeu en ligne et les mécaniques secondaires ne sont pas nécessaires pour tester la promesse initiale.',dark=True), PageBreak()]
# Page 5
story += [P('04 · MODÈLE ET DISTRIBUTION','Eyebrow'), P('Des pistes à tester,<br/>pas des revenus promis.','TitleX'), Spacer(1,2*mm),
          P('Monétisation potentielle','SubX'),
          table([['Piste','Hypothèse'],['Gratuit + packs','Une expérience de base complète ; packs thématiques payants si les joueurs redemandent du contenu.'],['Version premium','Achat unique pour débloquer des paquets ou des options de personnalisation, si la conversion le justifie.'],['Éditions partenaires','Paquets co-créés avec marques, créateurs ou événements, s’ils restent amusants et clairement identifiés.'],['Création communautaire','Bibliothèque et partage de paquets après définition d’une modération légère et efficace.']], [36*mm,136*mm]),
          Spacer(1,4*mm), P('Canaux de découverte à expérimenter','SubX'),
          bullet('Vidéos courtes de révélations et de réactions, enregistrées et partagées volontairement.'),
          bullet('Recommandation de groupe : une partie se joue ensemble, puis le lien d’installation circule.'),
          bullet('Créateurs de contenu : sessions naturelles et démonstrations de 30 à 60 secondes.'),
          bullet('Référencement autour des usages « jeu de soirée », « jeu entre amis » et « jeu sans matériel ».'),
          Spacer(1,5*mm), card('BOUCLE DE PARTAGE À MESURER','Moment drôle  →  carte résultat  →  recommandation à une autre bande  →  nouvelle partie'),
          Spacer(1,5*mm), card('DISCIPLINE COMMERCIALE','Aucun chiffre de marché, coût d’acquisition, prix ou revenu n’est avancé ici. Ces paramètres doivent venir d’entretiens, de tests de prix et de données de rétention, après validation de l’usage.'),
          Spacer(1,5*mm), P('Conditions de réussite','SubX'),
          bullet('Des cartes assez nombreuses et drôles pour que la deuxième partie ne ressemble pas à la première.'),
          bullet('Un démarrage vraiment sans friction et une révélation qui donne envie de commenter.'),
          bullet('Un partage qui invite une autre bande sans bloquer le plaisir du groupe présent.'), PageBreak()]
# Page 6
story += [P('05 · VALIDATION ET PARTENARIAT','Eyebrow'), P('Le prochain jalon :<br/>prouver l’envie de rejouer.','TitleX'), Spacer(1,2*mm),
          P('Plan de validation proposé','SubX'),
          P('<b>1.</b> Jouer en observation avec 8 à 12 groupes variés ; noter les blocages sans guider les joueurs.','BodyX'),
          P('<b>2.</b> Mesurer la première session : lancement au premier vote, manches terminées, durée et cartes remplacées.','BodyX'),
          P('<b>3.</b> Vérifier le retour : seconde partie spontanée, nouvelle session dans les jours suivants ou recommandation.','BodyX'),
          P('<b>4.</b> Tester contenu et prix : identifier les paquets désirés et l’intérêt à payer.','BodyX'),
          P('<b>5.</b> Décider sur les preuves avant d’investir dans le mode en ligne ou une production native.','BodyX'),
          Spacer(1,2*mm), P('Indicateurs à suivre, avec l’accord des joueurs','SubX'),
          table([['Dimension','Signal'],['Activation','Groupes qui lancent une première manche après avoir créé le groupe.'],['Engagement','Manches par session, tour de table terminé, seconde partie.'],['Contenu','Cartes remplacées, paquets sélectionnés, cartes personnalisées.'],['Partage','Partages volontaires et installations attribuées à un groupe.']], [36*mm,136*mm]),
          Spacer(1,4*mm), card('CE QUE NOUS CHERCHONS','Un partenaire pour mettre le jeu dans les mains de groupes réels, renforcer le contenu et la distribution, puis décider sur des preuves si le projet mérite une bêta plus large.',dark=True),
          Spacer(1,3*mm), P('Le prototype et cette note posent une base de discussion. Le nom, le positionnement, les droits et le modèle restent à valider avant commercialisation.','SmallX'),
          HRFlowable(width='100%',thickness=.6,color=LINE,spaceBefore=2*mm,spaceAfter=2*mm),
          P('<b>Références de conception.</b> Squeezie, « Il y a quoi derrière la porte ? » (2024), <link href="https://www.youtube.com/watch?v=p9sfxpgRATM" color="#F07498">vidéo YouTube</link>. Le passage de téléphone est un mécanisme établi dans le jeu de soirée <link href="https://www.yanstarstudio.com/undercover-how-to-play" color="#F07498">Undercover</link>. Concept indépendant, sans affiliation revendiquée.','TinyX')]

doc=SimpleDocTemplate(str(OUT),pagesize=A4,rightMargin=19*mm,leftMargin=19*mm,topMargin=19*mm,bottomMargin=19*mm,title='La Porte — note de concept pour entrepreneurs',author='La Porte — prototype indépendant')
doc.build(story,onFirstPage=cover,onLaterPages=header_footer)
print(OUT)
